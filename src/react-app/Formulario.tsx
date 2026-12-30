import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { api, ErrorApi, json, TIPOS, type Boleta, type Tipo } from "./api.ts";
import { comoDataUrl, comprimir } from "./imagen.ts";

interface Lectura {
	tipo: Tipo | null;
	monto: number | null;
	fecha_documento: string | null;
	nombre: string;
}

export function Formulario({ boleta, alCerrar }: { boleta: Boleta | null; alCerrar: () => void }) {
	const [campos, setCampos] = useState({
		tipo: boleta?.tipo ?? ("compra" as Tipo),
		monto: boleta ? String(boleta.monto) : "",
		fecha_documento: boleta?.fecha_documento ?? "",
		nombre: boleta?.nombre ?? "",
		nota: boleta?.nota ?? "",
	});
	const [foto, setFoto] = useState<Blob | null>(null);
	const [vista, setVista] = useState("");
	const [aviso, setAviso] = useState("");
	const [ocupado, setOcupado] = useState("");

	useEffect(() => () => URL.revokeObjectURL(vista), [vista]);

	const cambiar = (campo: keyof typeof campos) => (e: { target: { value: string } }) =>
		setCampos((c) => ({ ...c, [campo]: e.target.value }));

	async function elegir(e: ChangeEvent<HTMLInputElement>) {
		const archivo = e.target.files?.[0];
		e.target.value = "";
		if (!archivo) return;
		setAviso("");
		setOcupado("Leyendo la foto…");
		try {
			const chica = await comprimir(archivo);
			setFoto(chica);
			setVista(URL.createObjectURL(chica));
			const { datos } = await api<{ datos: Lectura }>("leer", json("POST", { imagen: await comoDataUrl(chica) }));
			setCampos((c) => ({
				...c,
				tipo: datos.tipo ?? c.tipo,
				monto: datos.monto ? String(datos.monto) : "",
				fecha_documento: datos.fecha_documento ?? "",
				nombre: datos.nombre,
			}));
			setAviso("Revisa los datos antes de guardar.");
		} catch (err) {
			setAviso((err as Error).message);
		} finally {
			setOcupado("");
		}
	}

	async function enviar(imagen: Blob | null) {
		if (boleta) return api(`boletas/${boleta.id}`, json("PUT", campos));
		const datos = new FormData();
		for (const [k, v] of Object.entries(campos)) datos.set(k, v);
		if (imagen) datos.set("imagen", imagen, "boleta.jpg");
		return api("boletas", { method: "POST", body: datos });
	}

	async function guardar(e: FormEvent) {
		e.preventDefault();
		setOcupado("Guardando…");
		setAviso("");
		try {
			try {
				await enviar(foto);
			} catch (err) {
				const sinEspacio = err instanceof ErrorApi && err.estado === 507;
				if (!sinEspacio || !window.confirm(`${err.message}\n\n¿Guardar sin la foto?`)) throw err;
				await enviar(null);
			}
			alCerrar();
		} catch (err) {
			setAviso((err as Error).message);
			setOcupado("");
		}
	}

	async function borrar() {
		if (!boleta || !window.confirm("¿Borrar esta boleta y su foto?")) return;
		setOcupado("Borrando…");
		try {
			await api(`boletas/${boleta.id}`, { method: "DELETE" });
			alCerrar();
		} catch (err) {
			setAviso((err as Error).message);
			setOcupado("");
		}
	}

	return (
		<main>
			<header>
				<button type="button" className="enlace" onClick={alCerrar}>
					← Volver
				</button>
				<h1>{boleta ? "Editar boleta" : "Nueva boleta"}</h1>
			</header>

			{!boleta && (
				<div className="fotos">
					<label className="boton">
						📷 Tomar foto
						<input type="file" accept="image/*" capture="environment" onChange={elegir} disabled={!!ocupado} />
					</label>
					<label className="boton suave">
						Elegir imagen
						<input type="file" accept="image/*" onChange={elegir} disabled={!!ocupado} />
					</label>
				</div>
			)}
			{vista && <img className="vista" src={vista} alt="Foto de la boleta" />}
			{boleta?.tiene_imagen ? (
				<a href={`/api/boletas/${boleta.id}/imagen`} target="_blank">
					<img className="vista" src={`/api/boletas/${boleta.id}/imagen`} alt="Foto de la boleta" />
				</a>
			) : null}

			<p className="aviso" role="status">
				{ocupado || aviso}
			</p>

			<form onSubmit={guardar}>
				<div className="tipos">
					{(Object.keys(TIPOS) as Tipo[]).map((t) => (
						<label key={t} className={campos.tipo === t ? "activo" : ""}>
							<input type="radio" name="tipo" value={t} checked={campos.tipo === t} onChange={cambiar("tipo")} />
							{TIPOS[t].etiqueta}
						</label>
					))}
				</div>
				<label>
					{TIPOS[campos.tipo].nombre}
					<input value={campos.nombre} onChange={cambiar("nombre")} required={campos.tipo !== "compra"} maxLength={120} />
				</label>
				<label>
					Monto (pesos)
					<input
						inputMode="numeric"
						value={campos.monto}
						onChange={(e) => setCampos((c) => ({ ...c, monto: e.target.value.replace(/\D/g, "") }))}
						required
					/>
				</label>
				<label>
					Fecha de la boleta
					<input type="date" value={campos.fecha_documento} onChange={cambiar("fecha_documento")} required />
				</label>
				<label>
					Nota (opcional)
					<input value={campos.nota} onChange={cambiar("nota")} maxLength={500} />
				</label>
				<button className="boton" disabled={!!ocupado}>
					Guardar
				</button>
				{boleta && (
					<button type="button" className="enlace peligro" onClick={borrar} disabled={!!ocupado}>
						Borrar boleta
					</button>
				)}
			</form>
		</main>
	);
}
