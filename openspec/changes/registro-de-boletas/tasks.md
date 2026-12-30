# Tasks

## 1. Base

- [x] 1.1 Incorporar el template del usuario y verificar que corre en local
- [x] 1.2 Crear D1 y bucket R2 `mis-boletas` y declarar los bindings D1, R2 y AI; verificar que el Worker los ve en local
- [x] 1.3 Crear la migración de boletas e intentos de ingreso y verificar que aplica en una base limpia

## 2. Acceso

- [x] 2.1 Teclado numérico, sesión y protección de rutas; verificar con pruebas de PIN correcto, incorrecto y sin sesión
- [x] 2.2 Bloqueo de la IP por 24 horas al décimo fallo; verificar con pruebas de los escenarios de `acceso-pin`

## 3. Boletas

- [x] 3.1 API de crear, listar, editar y borrar con validaciones; verificar con pruebas de `registro-boletas`
- [x] 3.2 Formulario, lista con filtros y total; verificar en un navegador con pantalla de teléfono

## 4. Imágenes

- [ ] 4.1 Compresión en el navegador; verificar tamaño, orientación y legibilidad con fotos reales
- [x] 4.2 Subida, entrega privada, borrado y tope de 2 GB; verificar con pruebas de `imagenes-boletas`

## 5. Lectura automática

- [ ] 5.1 Comparar los dos modelos con al menos 10 boletas reales y anotar aciertos y neuronas en `docs/ocr.md`, y fijar con eso el tope diario
- [x] 5.2 Integrar el modelo elegido con validación, tope diario e ingreso manual; verificar con pruebas de `lectura-ocr`

## 6. Publicación

- [ ] 6.1 Documentar en `README.md` el despliegue y el cambio de PIN, y verificar que los comandos funcionan
- [ ] 6.2 Cargar los secretos, desplegar y verificar desde el teléfono el recorrido completo: PIN, foto, revisión, guardado y consulta
