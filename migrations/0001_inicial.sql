CREATE TABLE boletas (
	id TEXT PRIMARY KEY,
	tipo TEXT NOT NULL CHECK (tipo IN ('compra', 'deposito', 'servicio')),
	monto INTEGER NOT NULL CHECK (monto > 0),
	fecha_documento TEXT NOT NULL,
	fecha_registro TEXT NOT NULL,
	nombre TEXT NOT NULL DEFAULT '',
	nota TEXT NOT NULL DEFAULT '',
	imagen_key TEXT,
	imagen_bytes INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX boletas_fecha ON boletas (fecha_documento);

-- Intentos de ingreso fallidos por dirección IP (prefijo /64 en IPv6).
CREATE TABLE intentos (
	ip TEXT PRIMARY KEY,
	fallos INTEGER NOT NULL DEFAULT 0,
	bloqueado_hasta INTEGER NOT NULL DEFAULT 0,
	ultimo_fallo INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE ocr_uso (
	dia TEXT PRIMARY KEY,
	n INTEGER NOT NULL
);
