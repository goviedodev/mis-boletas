import type { Context, MiddlewareHandler } from "hono";
import { getCookie, setCookie, deleteCookie } from "hono/cookie";
import type { Env } from "./env.ts";

type C = Context<{ Bindings: Env }>;

const DIA = 24 * 60 * 60 * 1000;
const MAX_FALLOS = 10;
export const DIGITOS_PIN = 5;
const PIN_VALIDO = new RegExp(`^\\d{${DIGITOS_PIN}}$`);
const cookie = { path: "/", httpOnly: true, secure: true, sameSite: "Strict" } as const;

async function firma(clave: string, texto: string): Promise<string> {
	const enc = new TextEncoder();
	const k = await crypto.subtle.importKey("raw", enc.encode(clave), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
	const mac = await crypto.subtle.sign("HMAC", k, enc.encode(texto));
	return Array.from(new Uint8Array(mac), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Compara sin revelar por el tiempo en qué carácter difieren. */
function iguales(a: string, b: string): boolean {
	let dif = a.length ^ b.length;
	for (let i = 0; i < a.length; i++) dif |= a.charCodeAt(i) ^ b.charCodeAt(i % b.length || 0);
	return dif === 0;
}

async function sellar(clave: string, valor: string): Promise<string> {
	return `${valor}.${await firma(clave, valor)}`;
}

async function abrir(clave: string, sellado: string | undefined): Promise<string | null> {
	if (!sellado) return null;
	const corte = sellado.lastIndexOf(".");
	const valor = sellado.slice(0, corte);
	return iguales(sellado.slice(corte + 1), await firma(clave, valor)) ? valor : null;
}

// Cambiar el PIN invalida las sesiones abiertas.
const claveSesion = (env: Env) => `sesion:${env.SESSION_SECRET}:${env.PIN}`;

function configurado(env: Env): boolean {
	return PIN_VALIDO.test(env.PIN ?? "") && (env.SESSION_SECRET ?? "").length >= 16;
}

/** IPv4 completa; en IPv6 el bloque /64, porque cada conexión dispone de todo ese rango. */
export function direccion(ip: string | undefined): string {
	if (!ip) return "local";
	if (!ip.includes(":") || ip.includes(".")) return ip;
	const [inicio, fin = ""] = ip.toLowerCase().split("::");
	const a = inicio ? inicio.split(":") : [];
	const b = fin ? fin.split(":") : [];
	const grupos = [...a, ...Array<string>(Math.max(0, 8 - a.length - b.length)).fill("0"), ...b];
	return grupos.slice(0, 4).map((g) => parseInt(g, 16).toString(16)).join(":") + "::/64";
}

export const exigirSesion: MiddlewareHandler<{ Bindings: Env }> = async (c, next) => {
	const vence = configurado(c.env) ? await abrir(claveSesion(c.env), getCookie(c, "sesion")) : null;
	if (!vence || Number(vence) < Date.now()) return c.json({ error: "Ingresa tu PIN" }, 401);
	await next();
};

export async function entrar(c: C) {
	if (!configurado(c.env)) return c.json({ error: "Falta configurar el PIN en el servidor" }, 500);
	const { pin } = await c.req.json<{ pin?: unknown }>().catch(() => ({ pin: undefined }));
	if (typeof pin !== "string" || !PIN_VALIDO.test(pin)) return c.json({ error: `El PIN son ${DIGITOS_PIN} dígitos` }, 400);

	const db = c.env.DB;
	const ahora = Date.now();
	// Cloudflare fija esta cabecera; el cliente no puede falsificarla.
	const ip = direccion(c.req.header("cf-connecting-ip"));
	const bloqueado = () => c.json({ error: "Demasiados intentos. Esta conexión queda bloqueada por 24 horas." }, 429);

	await db.prepare("INSERT OR IGNORE INTO intentos (ip) VALUES (?)").bind(ip).run();
	// El intento se cuenta ANTES de comparar, y el olvido tras 24 horas va en la misma sentencia:
	// así ninguna ráfaga de peticiones simultáneas supera el límite.
	const turno = await db
		.prepare(
			`UPDATE intentos SET
			   fallos = CASE WHEN ultimo_fallo < ?3 THEN 1 ELSE fallos + 1 END,
			   ultimo_fallo = ?2
			 WHERE ip = ?1 AND bloqueado_hasta <= ?2 AND (fallos < ?4 OR ultimo_fallo < ?3)
			 RETURNING fallos`,
		)
		.bind(ip, ahora, ahora - DIA, MAX_FALLOS)
		.first<{ fallos: number }>();
	if (!turno) return bloqueado();

	if (!iguales(pin, c.env.PIN)) {
		if (turno.fallos < MAX_FALLOS) return c.json({ error: "PIN incorrecto" }, 401);
		await db
			.prepare("UPDATE intentos SET fallos = 0, ultimo_fallo = 0, bloqueado_hasta = ? WHERE ip = ?")
			.bind(ahora + DIA, ip)
			.run();
		return bloqueado();
	}

	await db.prepare("DELETE FROM intentos WHERE ip = ?").bind(ip).run();
	setCookie(c, "sesion", await sellar(claveSesion(c.env), String(ahora + 30 * DIA)), { ...cookie, maxAge: 30 * 86400 });
	return c.json({ ok: true });
}

export function salir(c: C) {
	deleteCookie(c, "sesion", { path: "/", secure: true });
	return c.json({ ok: true });
}
