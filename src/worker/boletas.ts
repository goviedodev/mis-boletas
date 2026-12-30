import { Hono } from "hono";
import { hoy, type Env } from "./env.ts";

export const MAX_IMAGEN = 300 * 1024;
export const TOPE_ALMACENAMIENTO = 2 * 1024 ** 3;

interface Datos {
	tipo: "compra" | "deposito" | "servicio";
	monto: number;
	fecha_documento: string;
	nombre: string;
	nota: string;
}

function fechaValida(f: unknown): f is string {
	if (typeof f !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(f)) return false;
	const d = new Date(`${f}T00:00:00Z`);
	return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(f);
}

function validar(x: Record<string, unknown>): Datos | string {
	const tipo = x.tipo;
	if (tipo !== "compra" && tipo !== "deposito" && tipo !== "servicio") return "Falta el tipo";
	const monto = Number(x.monto);
	if (!Number.isSafeInteger(monto) || monto <= 0) return "Falta el monto (en pesos, sin decimales)";
	if (!fechaValida(x.fecha_documento)) return "Falta la fecha del documento";
	const nombre = String(x.nombre ?? "").trim().slice(0, 120);
	if (tipo === "deposito" && !nombre) return "Un depósito necesita el nombre de la persona";
	if (tipo === "servicio" && !nombre) return "Un pago de servicio necesita el nombre del servicio";
	const nota = String(x.nota ?? "").trim().slice(0, 500);
	return { tipo, monto, fecha_documento: x.fecha_documento, nombre, nota };
}

const columnas =
	"id, tipo, monto, fecha_documento, fecha_registro, nombre, nota, imagen_key IS NOT NULL AS tiene_imagen";

export async function almacenamientoUsado(db: D1Database): Promise<number> {
	const r = await db.prepare("SELECT COALESCE(SUM(imagen_bytes), 0) AS n FROM boletas").first<{ n: number }>();
	return r?.n ?? 0;
}

export const boletas = new Hono<{ Bindings: Env }>();

boletas.get("/", async (c) => {
	const tipo = c.req.query("tipo") || null;
	const mes = c.req.query("mes") || null;
	const { results } = await c.env.DB.prepare(
		`SELECT ${columnas} FROM boletas
		 WHERE (?1 IS NULL OR tipo = ?1) AND (?2 IS NULL OR substr(fecha_documento, 1, 7) = ?2)
		 ORDER BY fecha_documento DESC, rowid DESC`,
	)
		.bind(tipo, mes)
		.all<{ monto: number }>();
	return c.json({ boletas: results, total: results.reduce((s, b) => s + b.monto, 0) });
});

boletas.post("/", async (c) => {
	if (Number(c.req.header("content-length") ?? 0) > MAX_IMAGEN + 16 * 1024) {
		return c.json({ error: "La imagen es demasiado grande" }, 413);
	}
	const form = await c.req.formData().catch(() => null);
	if (!form) return c.json({ error: "Formulario inválido" }, 400);
	const datos = validar(Object.fromEntries(form));
	if (typeof datos === "string") return c.json({ error: datos }, 400);

	// En los tipos de Workers, `get` declara solo texto; en ejecución los archivos llegan como Blob.
	const archivo = form.get("imagen") as unknown as Blob | string | null;
	let imagen: ArrayBuffer | null = null;
	if (archivo && typeof archivo !== "string") {
		if (archivo.size > MAX_IMAGEN) return c.json({ error: "La imagen es demasiado grande" }, 413);
		imagen = await archivo.arrayBuffer();
		const [a, b, d] = new Uint8Array(imagen.slice(0, 3));
		if (a !== 0xff || b !== 0xd8 || d !== 0xff) return c.json({ error: "Solo se admiten imágenes" }, 415);
	}

	const lleno = () =>
		c.json({ error: "No queda espacio para más fotos. Puedes guardar la boleta sin imagen.", sinEspacio: true }, 507);
	const bytes = imagen?.byteLength ?? 0;
	if (bytes && (await almacenamientoUsado(c.env.DB)) + bytes > TOPE_ALMACENAMIENTO) return lleno();

	const id = crypto.randomUUID();
	const key = imagen ? `boletas/${id}.jpg` : null;
	if (key && imagen) await c.env.IMAGENES.put(key, imagen, { httpMetadata: { contentType: "image/jpeg" } });
	try {
		// La condición repite el tope dentro del INSERT por si dos subidas llegan a la vez.
		const r = await c.env.DB.prepare(
			`INSERT INTO boletas (id, tipo, monto, fecha_documento, fecha_registro, nombre, nota, imagen_key, imagen_bytes)
			 SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?
			 WHERE ? = 0 OR (SELECT COALESCE(SUM(imagen_bytes), 0) FROM boletas) + ? <= ?`,
		)
			.bind(id, datos.tipo, datos.monto, datos.fecha_documento, hoy(), datos.nombre, datos.nota, key, bytes, bytes, bytes, TOPE_ALMACENAMIENTO)
			.run();
		if (!r.meta.changes) {
			if (key) await c.env.IMAGENES.delete(key);
			return lleno();
		}
	} catch (e) {
		if (key) await c.env.IMAGENES.delete(key);
		console.error("No se pudo guardar la boleta", e);
		return c.json({ error: "No se pudo guardar. Intenta de nuevo." }, 500);
	}
	return c.json({ id }, 201);
});

boletas.put("/:id", async (c) => {
	const datos = validar(await c.req.json<Record<string, unknown>>().catch(() => ({})));
	if (typeof datos === "string") return c.json({ error: datos }, 400);
	const r = await c.env.DB.prepare(
		"UPDATE boletas SET tipo = ?, monto = ?, fecha_documento = ?, nombre = ?, nota = ? WHERE id = ?",
	)
		.bind(datos.tipo, datos.monto, datos.fecha_documento, datos.nombre, datos.nota, c.req.param("id"))
		.run();
	return r.meta.changes ? c.json({ ok: true }) : c.json({ error: "No existe" }, 404);
});

const claveImagen = (db: D1Database, id: string) =>
	db.prepare("SELECT imagen_key AS key FROM boletas WHERE id = ?").bind(id).first<{ key: string | null }>();

boletas.delete("/:id", async (c) => {
	const fila = await claveImagen(c.env.DB, c.req.param("id"));
	if (!fila) return c.json({ error: "No existe" }, 404);
	if (fila.key) await c.env.IMAGENES.delete(fila.key);
	await c.env.DB.prepare("DELETE FROM boletas WHERE id = ?").bind(c.req.param("id")).run();
	return c.json({ ok: true });
});

boletas.get("/:id/imagen", async (c) => {
	const fila = await claveImagen(c.env.DB, c.req.param("id"));
	const objeto = fila?.key ? await c.env.IMAGENES.get(fila.key) : null;
	if (!objeto) return c.json({ error: "No existe" }, 404);
	return new Response(objeto.body, {
		headers: {
			"content-type": "image/jpeg",
			"cache-control": "private, max-age=3600",
			"x-content-type-options": "nosniff",
		},
	});
});
