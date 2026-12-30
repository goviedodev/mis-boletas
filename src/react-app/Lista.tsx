import { useEffect, useState } from "react";
import { api, fecha, json, pesos, TIPOS, type Boleta, type Tipo } from "./api.ts";

interface Props {
	filtro: { mes: string; tipo: string };
	alFiltrar: (f: { mes: string; tipo: string }) => void;
	alAbrir: (b: Boleta | null) => void;
	alSalir: () => void;
}

export function Lista({ filtro, alFiltrar, alAbrir, alSalir }: Props) {
	const [datos, setDatos] = useState<{ boletas: Boleta[]; total: number } | null>(null);
	const [estado, setEstado] = useState<{ usado: number; tope: number } | null>(null);
	const [error, setError] = useState("");

	useEffect(() => {
		let vigente = true;
		api<{ boletas: Boleta[]; total: number }>(`boletas?${new URLSearchParams(filtro)}`)
			.then((d) => vigente && (setDatos(d), setError("")))
			.catch((e: Error) => vigente && setError(e.message));
		return () => {
			vigente = false;
		};
	}, [filtro]);

	useEffect(() => {
		api<{ usado: number; tope: number }>("estado")
			.then(setEstado)
			.catch(() => {});
	}, []);

	const salir = () => api("salir", json("POST", {})).finally(alSalir);

	return (
		<main>
			<header>
				<h1>Mis boletas</h1>
				<button type="button" className="enlace" onClick={salir}>
					Salir
				</button>
			</header>

			<button type="button" className="boton" onClick={() => alAbrir(null)}>
				+ Nueva boleta
			</button>

			<div className="filtros">
				<input type="month" aria-label="Mes" value={filtro.mes} onChange={(e) => alFiltrar({ ...filtro, mes: e.target.value })} />
				<select aria-label="Tipo" value={filtro.tipo} onChange={(e) => alFiltrar({ ...filtro, tipo: e.target.value })}>
					<option value="">Todos los tipos</option>
					{(Object.keys(TIPOS) as Tipo[]).map((t) => (
						<option key={t} value={t}>
							{TIPOS[t].etiqueta}
						</option>
					))}
				</select>
			</div>

			<p className="aviso" role="alert">
				{error}
			</p>

			{datos && (
				<>
					<p className="total">
						<span>{datos.boletas.length === 1 ? "1 boleta" : `${datos.boletas.length} boletas`}</span>
						<strong>{pesos(datos.total)}</strong>
					</p>
					<ul>
						{datos.boletas.map((b) => (
							<li key={b.id}>
								<button type="button" onClick={() => alAbrir(b)}>
									<span>
										<strong>{b.nombre || TIPOS[b.tipo].etiqueta}</strong>
										<small>
											{TIPOS[b.tipo].etiqueta} · {fecha(b.fecha_documento)} · anotada {fecha(b.fecha_registro)}
											{b.tiene_imagen ? " · 📎" : ""}
										</small>
									</span>
									<b>{pesos(b.monto)}</b>
								</button>
							</li>
						))}
					</ul>
				</>
			)}

			{estado && (
				<footer>
					Fotos: {(estado.usado / 1024 ** 2).toFixed(1)} MB de {(estado.tope / 1024 ** 3).toFixed(0)} GB
				</footer>
			)}
		</main>
	);
}
