import { Hono } from "hono";
import { entrar, exigirSesion, salir } from "./auth.ts";
import { almacenamientoUsado, boletas, TOPE_ALMACENAMIENTO } from "./boletas.ts";
import { hoy, type Env } from "./env.ts";
import { leer } from "./ocr.ts";

const app = new Hono<{ Bindings: Env }>().basePath("/api");

app.post("/entrar", entrar);
app.post("/salir", salir);

app.use("*", exigirSesion);
app.get("/estado", async (c) =>
	c.json({ usado: await almacenamientoUsado(c.env.DB), tope: TOPE_ALMACENAMIENTO, hoy: hoy() }),
);
app.post("/leer", leer);
app.route("/boletas", boletas);

export default app;
