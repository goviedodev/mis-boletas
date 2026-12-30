const MAXIMO = 300 * 1024;

/** Endereza, achica y recomprime la foto como JPEG de 300 KB o menos. */
export async function comprimir(archivo: File): Promise<Blob> {
	if (!archivo.type.startsWith("image/")) throw new Error("Solo se admiten fotos o capturas, no PDF.");
	const foto = await createImageBitmap(archivo, { imageOrientation: "from-image" }).catch(() => {
		throw new Error("No se pudo abrir la imagen.");
	});
	const lienzo = document.createElement("canvas");
	for (let lado = 1600; lado >= 600; lado = Math.round(lado * 0.8)) {
		const escala = Math.min(1, lado / Math.max(foto.width, foto.height));
		lienzo.width = Math.round(foto.width * escala);
		lienzo.height = Math.round(foto.height * escala);
		const ctx = lienzo.getContext("2d")!;
		ctx.fillStyle = "#fff";
		ctx.fillRect(0, 0, lienzo.width, lienzo.height);
		ctx.drawImage(foto, 0, 0, lienzo.width, lienzo.height);
		for (const calidad of [0.82, 0.7, 0.58]) {
			const blob = await new Promise<Blob | null>((ok) => lienzo.toBlob(ok, "image/jpeg", calidad));
			if (blob && blob.size <= MAXIMO) return blob;
		}
	}
	throw new Error("No se pudo reducir la imagen lo suficiente.");
}

export function comoDataUrl(blob: Blob): Promise<string> {
	return new Promise((ok, mal) => {
		const lector = new FileReader();
		lector.onload = () => ok(lector.result as string);
		lector.onerror = () => mal(lector.error);
		lector.readAsDataURL(blob);
	});
}
