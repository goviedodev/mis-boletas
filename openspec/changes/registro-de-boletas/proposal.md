# Proposal

## Why

Las boletas de compra, los comprobantes de depósito y los pagos de servicios se pierden o quedan dispersos. Hace falta registrarlos desde el teléfono, con su foto, sin escribir todo a mano y sin salir de la capa gratuita de Cloudflare.

## What Changes

- Aplicación web nueva, pensada para el teléfono, sobre un template de Cloudflare que entregará el usuario.
- Acceso con un PIN de 5 dígitos en un teclado numérico como el del teléfono; 10 intentos fallidos bloquean la IP por 24 horas.
- Registro de boletas de tres tipos: compra, depósito a una persona y pago de servicio.
- Foto comprimida en el teléfono y guardada en R2 privado; datos en D1.
- Lectura automática de la foto con un modelo de Workers AI; el usuario revisa antes de guardar.
- Topes propios de almacenamiento y de lecturas para no salir de la capa gratuita.

## Capabilities

### New Capabilities
- `acceso-pin`: quién puede entrar y cómo se frenan los intentos de adivinar el PIN.
- `registro-boletas`: datos, validaciones, consulta, edición y borrado de boletas.
- `imagenes-boletas`: compresión, almacenamiento privado y tope de espacio.
- `lectura-ocr`: extracción de datos desde la foto y comportamiento cuando falla.

### Modified Capabilities

## Impact

- Cuenta de Cloudflare del usuario: un Worker, una base D1, un bucket R2 y Workers AI.
- La cuenta ya tiene 7 de 10 bases D1 del plan gratuito y 3 buckets R2 que comparten los 10 GB.
- Pendiente: el repositorio del template.
