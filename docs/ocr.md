# Lectura automática: comparación de modelos

2026-12-29, con 3 boletas **generadas** (texto limpio sobre fondo plano), no reales.

| Modelo | Aciertos | Tokens (entrada/salida) | Neuronas por lectura |
|---|---|---|---|
| llama-4-scout-17b-16e-instruct | 3 de 3 | 1198 / ~45 | ~33 |
| mistral-small-3.1-24b-instruct | 3 de 3 | 854 / ~54 | ~30 |

Se usa Llama 4 Scout. Con el tope de 50 lecturas al día se gastan unas 1.700 de las 10.000 neuronas gratuitas de la cuenta.

Pendiente: repetir con al menos 10 boletas reales (arrugadas, térmicas, con sombra).
Para cambiar de modelo o de tope: `OCR_MODEL` y `OCR_DAILY_LIMIT` en `wrangler.json`.
