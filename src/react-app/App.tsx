import { useCallback, useEffect, useState } from "react";
import { api, sesion, type Boleta } from "./api.ts";
import { Formulario } from "./Formulario.tsx";
import { Lista } from "./Lista.tsx";
import { Pin } from "./Pin.tsx";

export default function App() {
	const [dentro, setDentro] = useState<boolean | null>(null);
	// `undefined`: lista; `null`: boleta nueva.
	const [abierta, setAbierta] = useState<Boleta | null | undefined>(undefined);
	const [filtro, setFiltro] = useState({ mes: "", tipo: "" });

	useEffect(() => {
		sesion.vencida = () => setDentro(false);
		api("estado")
			.then(() => setDentro(true))
			.catch(() => setDentro(false));
	}, []);

	const entrar = useCallback(() => setDentro(true), []);

	if (dentro === null) return null;
	if (!dentro) return <Pin alEntrar={entrar} />;
	if (abierta !== undefined) return <Formulario boleta={abierta} alCerrar={() => setAbierta(undefined)} />;
	return <Lista filtro={filtro} alFiltrar={setFiltro} alAbrir={setAbierta} alSalir={() => setDentro(false)} />;
}
