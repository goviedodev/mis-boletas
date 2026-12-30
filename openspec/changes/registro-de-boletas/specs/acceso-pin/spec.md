# Spec Delta

## Purpose

Permite que solo quien conoce el PIN de 5 dígitos vea y registre boletas desde una dirección pública de internet.

## ADDED Requirements

### Requirement: Ingreso con PIN numérico
El sistema SHALL pedir un PIN de exactamente 5 dígitos mediante un teclado con la disposición de un teléfono.

#### Scenario: PIN correcto
- **WHEN** el usuario digita el PIN correcto
- **THEN** entra a la aplicación y la sesión se mantiene en ese dispositivo por 30 días

#### Scenario: PIN incorrecto
- **WHEN** el usuario digita un PIN incorrecto
- **THEN** ve un aviso de error y no accede a ningún dato

### Requirement: Todo dato exige sesión
El sistema MUST rechazar cualquier consulta, registro o imagen sin una sesión válida.

#### Scenario: Acceso directo a una imagen
- **WHEN** alguien sin sesión abre la dirección de una imagen
- **THEN** recibe un rechazo y no la imagen

### Requirement: Bloqueo de la IP
El sistema MUST bloquear por 24 horas la dirección IP que acumule 10 intentos fallidos. En IPv6 la dirección es su bloque /64.

#### Scenario: Décimo intento fallido
- **WHEN** una IP falla por décima vez
- **THEN** queda bloqueada 24 horas, incluso con el PIN correcto

#### Scenario: Otra IP
- **WHEN** una IP está bloqueada y el dueño entra desde otra
- **THEN** puede entrar

#### Scenario: Ráfaga simultánea
- **WHEN** una IP envía muchos intentos a la vez
- **THEN** se comparan como máximo 10

### Requirement: Reinicio de la cuenta
El sistema SHALL olvidar los fallos de una IP cuando ingresa correctamente o tras 24 horas sin intentos.

#### Scenario: Acierto antes del límite
- **WHEN** una IP falla 9 veces y luego acierta
- **THEN** su cuenta vuelve a cero
