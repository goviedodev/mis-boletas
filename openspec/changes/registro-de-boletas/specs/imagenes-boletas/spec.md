# Spec Delta

## Purpose

Conserva una copia liviana y privada de la foto de cada boleta sin exceder la capa gratuita de almacenamiento.

## ADDED Requirements

### Requirement: Compresión antes de subir
El sistema SHALL reducir cada foto en el dispositivo a un máximo de 300 KB, con el texto legible y la orientación correcta, y guardar solo esa copia.

#### Scenario: Foto grande
- **WHEN** el usuario toma una foto de 5 MB
- **THEN** se almacena una imagen de 300 KB o menos, derecha y legible

#### Scenario: Archivo no admitido
- **WHEN** el usuario elige un archivo que no es una imagen, como un PDF
- **THEN** se le avisa que no se admite

### Requirement: Se guarda solo al confirmar
El sistema MUST almacenar la imagen únicamente cuando el usuario confirma la boleta, y MUST NOT dejar imágenes sin boleta asociada.

#### Scenario: Abandona la revisión
- **WHEN** el usuario toma la foto, ve la lectura y sale sin confirmar
- **THEN** no queda ninguna imagen guardada

#### Scenario: Falla el guardado
- **WHEN** la imagen se sube pero los datos no se pueden guardar
- **THEN** la imagen se elimina y se avisa al usuario

### Requirement: Imagen privada
El sistema MUST entregar las imágenes solo a través de la aplicación y con sesión válida.

#### Scenario: Ver la foto de una boleta
- **WHEN** el usuario con sesión abre una boleta
- **THEN** ve su imagen

### Requirement: Tope de almacenamiento
El sistema MUST rechazar imágenes nuevas cuando el total guardado por la aplicación llegaría a superar 2 GB, y MUST permitir registrar la boleta sin imagen.

#### Scenario: Espacio agotado
- **WHEN** una imagen haría superar los 2 GB
- **THEN** no se sube, se avisa al usuario y puede guardar los datos

#### Scenario: Uso visible
- **WHEN** el usuario consulta el estado
- **THEN** ve el espacio usado frente al tope
