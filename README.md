# Mis boletas

Registro de boletas de compra, depósitos y pagos de servicios, desde el teléfono. React + Hono en un Worker, con D1, R2 (privado) y Workers AI. La especificación está en `openspec/`.

## Desarrollo

```bash
npm install
printf 'PIN=12345\nSESSION_SECRET=solo-para-desarrollo-local\n' > .dev.vars
npx wrangler d1 migrations apply mis-boletas --local
npm run dev      # la lectura con IA no funciona en local: se completa a mano
npm test
```

## Publicar

```bash
npx wrangler d1 migrations apply mis-boletas --remote
npm run build && npm run deploy
# Solo la primera vez (ver "Cambiar el PIN"): sin ellos la app no deja entrar
npx wrangler secret put PIN
openssl rand -hex 32 | npx wrangler secret put SESSION_SECRET
```

## Cambiar el PIN

```bash
npx wrangler secret put PIN              # 5 dígitos; cierra las sesiones abiertas
npx wrangler secret put SESSION_SECRET   # solo la primera vez: texto aleatorio largo
```

Diez intentos fallidos bloquean esa IP por 24 horas. Para desbloquear antes:

```bash
npx wrangler d1 execute mis-boletas --remote --command "DELETE FROM intentos"
```
