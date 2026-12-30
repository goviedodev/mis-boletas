export interface Env {
	DB: D1Database;
	IMAGENES: R2Bucket;
	AI: Ai;
	OCR_MODEL: string;
	OCR_DAILY_LIMIT: string;
	/** Secretos */
	PIN: string;
	SESSION_SECRET: string;
}

/** Fecha de hoy en Chile, como YYYY-MM-DD. */
export function hoy(ahora = Date.now()): string {
	return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santiago" }).format(ahora);
}
