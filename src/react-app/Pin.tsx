import { useCallback, useEffect, useState } from "react";
import { api, json } from "./api.ts";

const DIGITOS = 5;
const LETRAS = ["", "", "ABC", "DEF", "GHI", "JKL", "MNO", "PQRS", "TUV", "WXYZ"];

export function Pin({ alEntrar }: { alEntrar: () => void }) {
	const [pin, setPin] = useState("");
	const [error, setError] = useState("");
	const [enviando, setEnviando] = useState(false);

	const teclear = useCallback(
		async (tecla: string) => {
			if (enviando) return;
			if (tecla === "borrar") return setPin((p) => p.slice(0, -1));
			const nuevo = pin + tecla;
			setPin(nuevo);
			setError("");
			if (nuevo.length < DIGITOS) return;
			setEnviando(true);
			try {
				await api("entrar", json("POST", { pin: nuevo }));
				alEntrar();
			} catch (e) {
				setError((e as Error).message);
				setPin("");
			} finally {
				setEnviando(false);
			}
		},
		[pin, enviando, alEntrar],
	);

	useEffect(() => {
		const tecla = (e: KeyboardEvent) => {
			if (/^\d$/.test(e.key)) void teclear(e.key);
			if (e.key === "Backspace") void teclear("borrar");
		};
		window.addEventListener("keydown", tecla);
		return () => window.removeEventListener("keydown", tecla);
	}, [teclear]);

	const boton = (n: string) => (
		<button key={n} type="button" className="tecla" onClick={() => teclear(n)}>
			{n}
			<small>{LETRAS[Number(n)]}</small>
		</button>
	);

	return (
		<main className="pin">
			<h1>Mis boletas</h1>
			<div className="puntos" aria-label={`${pin.length} de ${DIGITOS} dígitos`}>
				{Array.from({ length: DIGITOS }, (_, i) => (
					<i key={i} className={i < pin.length ? "lleno" : ""} />
				))}
			</div>
			<p className="aviso" role="alert">
				{error}
			</p>
			<div className="teclado">
				{["1", "2", "3", "4", "5", "6", "7", "8", "9"].map(boton)}
				<span />
				{boton("0")}
				<button type="button" className="tecla plana" aria-label="Borrar" onClick={() => teclear("borrar")}>
					⌫
				</button>
			</div>
		</main>
	);
}
