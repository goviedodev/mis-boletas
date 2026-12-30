export type Tipo = "compra" | "deposito" | "servicio";

export interface Boleta {
	id: string;
	tipo: Tipo;
	monto: number;
	fecha_documento: string;
	fecha_registro: string;
	nombre: string;
	nota: string;
	tiene_imagen: number;
}

export const TIPOS: Record<Tipo, { etiqueta: string; nombre: string }> = {
	compra: { etiqueta: "Compra", nombre: "Comercio (opcional)" },
	deposito: { etiqueta: "Depósito", nombre: "Nombre de la persona" },
	servicio: { etiqueta: "Servicio", nombre: "Nombre del servicio" },
};

export class ErrorApi extends Error {
	estado: number;
	constructor(mensaje: string, estado: number) {
		super(mensaje);
		this.estado = estado;
	}
}

/** Se llama cuando la sesión vence, para volver al teclado del PIN. */
export const sesion = { vencida: () => {} };

export async function api<T>(ruta: string, init?: RequestInit): Promise<T> {
	const r = await fetch(`/api/${ruta}`, init).catch(() => {
		throw new ErrorApi("Sin conexión. Intenta de nuevo.", 0);
	});
	const cuerpo = (await r.json().catch(() => ({}))) as { error?: string };
	if (r.status === 401 && ruta !== "entrar") sesion.vencida();
	if (!r.ok) throw new ErrorApi(cuerpo.error ?? "Algo falló. Intenta de nuevo.", r.status);
	return cuerpo as T;
}

export const json = (method: string, cuerpo: unknown): RequestInit => ({
	method,
	headers: { "content-type": "application/json" },
	body: JSON.stringify(cuerpo),
});

export const pesos = (n: number) => `$${n.toLocaleString("es-CL")}`;
export const fecha = (iso: string) => iso.split("-").reverse().join("/");
