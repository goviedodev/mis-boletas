# Design

## Context

Plan gratuito de Workers: 10 ms de CPU por petición, 100.000 peticiones al día. D1: 5 GB, 100.000 filas escritas al día. R2: 10 GB-mes, 1 millón de operaciones A y 10 millones B; sobre eso **cobra**, no se detiene. Workers AI: 10.000 neuronas al día. Valores revisados en la documentación el 2026-12-29. El template aún no se ha recibido.

## Goals / Non-Goals

**Goals:**
- Un solo usuario, desde el teléfono.
- Costo cero.

**Non-Goals:**
- Varios usuarios o roles.
- PDF, exportación a planillas y uso sin conexión.
- Cambiar el PIN desde la aplicación.

## Decisions

- **Un Worker** que sirve la interfaz y la API, con D1, R2 y AI como bindings. Si el template trae configuración de Wrangler se usa Wrangler; si no, `cf`.
- **PIN como secreto del Worker**, nunca en el repositorio. La sesión es una cookie firmada, HttpOnly, Secure y SameSite=Strict.
- **Intentos en D1 por IP** (`CF-Connecting-IP`, /64 en IPv6): 10 fallos bloquean 24 horas. Elegido por el usuario en lugar de un bloqueo global escalonado.
- **Compresión en el navegador** (canvas, JPEG, lado mayor 1600 px, bajando calidad hasta 300 KB). En el Worker no alcanza la CPU; WebP desde canvas no es confiable en Safari. El Worker rechaza lo que supere el tamaño o no sea JPEG.
- **Dos pasos**: la lectura recibe la imagen comprimida y no la guarda; al confirmar se vuelve a enviar, se escribe en R2 y luego en D1. Si D1 falla, se borra el objeto. El base64 para el modelo se genera en el navegador, por el límite de CPU.
- **Tope de 2 GB** sumando los tamaños registrados en D1 (unas 6.700 imágenes como mínimo). Deja margen a los otros 3 buckets de la cuenta.
- **Modelo configurable**. Candidatos: `@cf/meta/llama-4-scout-17b-16e-instruct` y `@cf/mistralai/mistral-small-3.1-24b-instruct`, ambos con salida JSON documentada. Se elige probando con boletas reales y midiendo neuronas por lectura. El tope diario es configurable; las 10.000 neuronas son de toda la cuenta. El Worker valida lo que devuelva.
- **Montos como enteros** (CLP) y fechas como `YYYY-MM-DD`; la fecha de registro se calcula en `America/Santiago`.

## Risks / Trade-offs

- [Atacante que rota de IP] → el bloqueo es por IP, así que cada IP nueva tiene 10 intentos. Con 100.000 combinaciones, unas 10.000 IP las recorren todas. Si preocupa, añadir un tope global o Cloudflare Access.
- [La IA lee mal] → revisión obligatoria antes de guardar.
- [El tope de la app no ve el uso de otros proyectos] → 2 GB deja 8 GB libres; hoy la cuenta usa menos de 1 MB.
- [Se comprime y no queda el original] → verificar legibilidad con boletas reales.

## Migration Plan

Aplicación nueva: crear D1 y R2, aplicar migraciones, cargar secretos y desplegar. Para revertir, desplegar la versión anterior.

## Open Questions

- Nombre del subdominio final.
