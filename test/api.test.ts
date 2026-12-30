import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { beforeEach, mock, test } from "node:test";
import app from "../src/worker/index.ts";
import { TOPE_ALMACENAMIENTO } from "../src/worker/boletas.ts";
import { hoy, type Env } from "../src/worker/env.ts";
import { leerFecha, leerMonto } from "../src/worker/ocr.ts";

// D1 sobre SQLite y R2 en memoria: lo justo de sus interfaces que usa el Worker.
function d1(sqlite: DatabaseSync) {
	const sentencia = (sql: string, args: never[] = []) => ({
		bind: (...a: never[]) => sentencia(sql, a),
		first: async () => sqlite.prepare(sql).get(...args) ?? null,
		all: async () => ({ results: sqlite.prepare(sql).all(...args) }),
		run: async () => ({ meta: { changes: Number(sqlite.prepare(sql).run(...args).changes) } }),
	});
	return { prepare: (sql: string) => sentencia(sql) };
}

let sqlite: DatabaseSync;
let objetos: Map<string, ArrayBuffer>;
let respuestaIA: () => unknown;
let env: Env;

beforeEach(() => {
	sqlite = new DatabaseSync(":memory:");
	sqlite.exec(readFileSync(new URL("../migrations/0001_inicial.sql", import.meta.url), "utf8"));
	objetos = new Map();
	respuestaIA = () => ({ tipo: "compra", monto: "$12.990", fecha: "03/04/2026", nombre: "Ferretería" });
	env = {
		DB: d1(sqlite),
		IMAGENES: {
			put: async (k: string, v: ArrayBuffer) => void objetos.set(k, v),
			get: async (k: string) => (objetos.has(k) ? { body: objetos.get(k) } : null),
			delete: async (k: string) => void objetos.delete(k),
		},
		AI: { run: async () => ({ response: respuestaIA() }) },
		OCR_MODEL: "modelo",
		OCR_DAILY_LIMIT: "2",
		PIN: "48213",
		SESSION_SECRET: "secreto-de-prueba-largo",
	} as unknown as Env;
});

const pedir = (ruta: string, init: RequestInit = {}, cookies = "") =>
	app.request(ruta, { ...init, headers: { ...(init.headers as object), cookie: cookies } }, env);
const json = (metodo: string, cuerpo: unknown) => ({
	method: metodo,
	headers: { "content-type": "application/json" },
	body: JSON.stringify(cuerpo),
});
const entrar = (pin: string, cookies = "") => pedir("/api/entrar", json("POST", { pin }), cookies);
const cookiesDe = (r: Response) => r.headers.getSetCookie().map((c) => c.split(";")[0]);
async function sesion() {
	const r = await entrar("48213");
	assert.equal(r.status, 200);
	return cookiesDe(r).join("; ");
}
function formulario(datos: Record<string, string>, imagen?: Uint8Array<ArrayBuffer>) {
	const f = new FormData();
	for (const [k, v] of Object.entries(datos)) f.set(k, v);
	if (imagen) f.set("imagen", new Blob([imagen], { type: "image/jpeg" }), "b.jpg");
	return { method: "POST", body: f };
}
const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
const compra = { tipo: "compra", monto: "1500", fecha_documento: "2026-03-01" };

test("sin sesión no se entrega nada", async () => {
	for (const ruta of ["/api/boletas", "/api/boletas/x/imagen", "/api/estado"]) {
		assert.equal((await pedir(ruta)).status, 401, ruta);
	}
	assert.equal((await pedir("/api/boletas", {}, "sesion=9999999999999.falsa")).status, 401);
});

test("PIN correcto e incorrecto", async () => {
	assert.equal((await entrar("00000")).status, 401);
	const r = await entrar("48213");
	assert.equal(r.status, 200);
	assert.match(r.headers.getSetCookie()[0], /HttpOnly; Secure; SameSite=Strict/);
});

test("cambiar el PIN cierra las sesiones", async () => {
	const s = await sesion();
	env.PIN = "11111";
	assert.equal((await pedir("/api/boletas", {}, s)).status, 401);
});

const desde = (ip: string, pin: string) =>
	pedir("/api/entrar", { ...json("POST", { pin }), headers: { "content-type": "application/json", "cf-connecting-ip": ip } });
async function fallar(veces: number, ip = "203.0.113.7") {
	let estado = 0;
	for (let i = 0; i < veces; i++) estado = (await desde(ip, "00000")).status;
	return estado;
}

test("el PIN tiene 5 dígitos", async () => {
	assert.equal((await entrar("4821")).status, 400);
	env.PIN = "4821";
	assert.equal((await entrar("48213")).status, 500);
});

test("el décimo fallo bloquea esa IP por 24 horas y no a las demás", async () => {
	mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-06-01T12:00:00Z") });
	try {
		assert.equal(await fallar(9), 401);
		assert.equal(await fallar(1), 429);
		assert.equal((await desde("203.0.113.7", "48213")).status, 429);
		assert.equal((await desde("198.51.100.1", "48213")).status, 200);
		mock.timers.tick(24 * 3600e3 - 1000);
		assert.equal((await desde("203.0.113.7", "48213")).status, 429);
		mock.timers.tick(1001);
		assert.equal(await fallar(9), 401);
		assert.equal((await desde("203.0.113.7", "48213")).status, 200);
	} finally {
		mock.timers.reset();
	}
});

test("acertar o pasar un día sin fallos reinicia la cuenta", async () => {
	mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-06-01T12:00:00Z") });
	try {
		await fallar(9);
		assert.equal((await desde("203.0.113.7", "48213")).status, 200);
		assert.equal(await fallar(9), 401);
		mock.timers.tick(24 * 3600e3 + 1);
		assert.equal(await fallar(9), 401);
	} finally {
		mock.timers.reset();
	}
});

test("en IPv6 se bloquea el bloque /64 completo", async () => {
	assert.equal(await fallar(10, "2001:db8:1:2::a"), 429);
	assert.equal((await desde("2001:0db8:0001:0002:ffff:ffff:ffff:ffff", "48213")).status, 429);
	assert.equal((await desde("2001:db8:1:3::a", "48213")).status, 200);
});

test("ráfaga con latencias desiguales no supera el límite", async () => {
	// Cada consulta tarda distinto: unas peticiones avanzan mientras otras recién empiezan.
	const base = env.DB;
	let n = 0;
	const demorar = () => new Promise((ok) => setTimeout(ok, (n++ * 7) % 23));
	const lenta = (s: ReturnType<typeof base.prepare>): unknown => ({
		bind: (...a: unknown[]) => lenta(s.bind(...a)),
		first: async () => (await demorar(), s.first()),
		run: async () => (await demorar(), s.run()),
	});
	env.DB = { prepare: (sql: string) => lenta(base.prepare(sql)) } as unknown as D1Database;
	const rafaga = async () => {
		const estados = await Promise.all(Array.from({ length: 40 }, async () => (await entrar("00000")).status));
		return estados.filter((e) => e === 401).length;
	};
	assert.equal(await rafaga(), 9);
	sqlite.prepare("UPDATE intentos SET fallos = 3, bloqueado_hasta = 0, ultimo_fallo = ?").run(Date.now() - 2 * 86400e3);
	assert.equal(await rafaga(), 9);
});

test("nombre obligatorio según el tipo", async () => {
	const s = await sesion();
	for (const tipo of ["deposito", "servicio"]) {
		assert.equal((await pedir("/api/boletas", formulario({ ...compra, tipo }), s)).status, 400);
		assert.equal((await pedir("/api/boletas", formulario({ ...compra, tipo, nombre: "Ana" }), s)).status, 201);
	}
	assert.equal((await pedir("/api/boletas", formulario(compra), s)).status, 201);
	for (const malo of [{ monto: "0" }, { monto: "1.5" }, { fecha_documento: "2026-02-30" }, { tipo: "otro" }]) {
		assert.equal((await pedir("/api/boletas", formulario({ ...compra, ...malo }), s)).status, 400);
	}
});

test("guardar, listar, editar y borrar con imagen", async () => {
	const s = await sesion();
	const r = await pedir("/api/boletas", formulario(compra, jpeg), s);
	const { id } = (await r.json()) as { id: string };
	await pedir("/api/boletas", formulario({ ...compra, fecha_documento: "2026-04-01" }), s);
	const marzo = (await (await pedir("/api/boletas?mes=2026-03&tipo=compra", {}, s)).json()) as {
		total: number;
		boletas: { fecha_registro: string; tiene_imagen: number }[];
	};
	assert.equal(marzo.total, 1500);
	assert.equal(marzo.boletas[0].fecha_registro, hoy());
	assert.equal(marzo.boletas[0].tiene_imagen, 1);
	assert.equal((await pedir(`/api/boletas/${id}/imagen`, {}, s)).status, 200);
	assert.equal((await pedir(`/api/boletas/${id}`, json("PUT", { ...compra, monto: 99 }), s)).status, 200);
	assert.equal((await pedir(`/api/boletas/${id}`, { method: "DELETE" }, s)).status, 200);
	assert.equal(objetos.size, 0);
});

test("rechaza archivos que no son imagen o muy grandes", async () => {
	const s = await sesion();
	assert.equal((await pedir("/api/boletas", formulario(compra, new TextEncoder().encode("%PDF-1.7")), s)).status, 415);
	assert.equal((await pedir("/api/boletas", formulario(compra, new Uint8Array(400 * 1024)), s)).status, 413);
});

test("tope de almacenamiento y falla al guardar no dejan imágenes sueltas", async () => {
	const s = await sesion();
	sqlite
		.prepare("INSERT INTO boletas VALUES ('llena','compra',1,'2026-01-01','2026-01-01','','','k',?)")
		.run(TOPE_ALMACENAMIENTO);
	assert.equal((await pedir("/api/boletas", formulario(compra, jpeg), s)).status, 507);
	assert.equal((await pedir("/api/boletas", formulario(compra), s)).status, 201);
	sqlite.exec("DELETE FROM boletas; CREATE TRIGGER falla BEFORE INSERT ON boletas BEGIN SELECT RAISE(ABORT, 'x'); END");
	mock.method(console, "error", () => {});
	assert.equal((await pedir("/api/boletas", formulario(compra, jpeg), s)).status, 500);
	assert.equal(objetos.size, 0);
});

test("lectura, falla de la IA y tope diario", async () => {
	const s = await sesion();
	const leer = () => pedir("/api/leer", json("POST", { imagen: "data:image/jpeg;base64,/9j/" }), s);
	assert.deepEqual(await (await leer()).json(), {
		datos: { tipo: "compra", monto: 12990, fecha_documento: "2026-04-03", nombre: "Ferretería" },
	});
	mock.method(console, "error", () => {});
	respuestaIA = () => "no es json";
	assert.equal((await leer()).status, 502);
	assert.equal((await leer()).status, 429);
	assert.equal(objetos.size, 0);
});

test("formatos chilenos y fecha en Chile", () => {
	assert.equal(leerMonto("$ 1.234.567"), 1234567);
	assert.equal(leerMonto("12.990,00"), 12990);
	assert.equal(leerMonto("ilegible"), null);
	assert.equal(leerFecha("03-04-26"), "2026-04-03");
	assert.equal(leerFecha("31/02/2026"), null);
	// 23:30 en Santiago ya es el día siguiente en UTC.
	assert.equal(hoy(Date.parse("2026-06-02T03:30:00Z")), "2026-06-01");
});
