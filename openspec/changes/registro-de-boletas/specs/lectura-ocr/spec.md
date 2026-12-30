# Spec Delta

## Purpose

Propone los datos de una boleta a partir de su foto para evitar escribirlos a mano.

## ADDED Requirements

### Requirement: Propuesta de datos desde la foto
El sistema SHALL proponer tipo, monto, fecha del documento y nombre de persona, servicio o comercio a partir de la imagen.

#### Scenario: Formato chileno
- **WHEN** la boleta dice "$12.990" y "03/04/2026"
- **THEN** se propone el monto 12990 y la fecha 3 de abril de 2026

#### Scenario: Dato ilegible
- **WHEN** un dato no se puede leer con claridad
- **THEN** ese campo queda vacío en vez de inventado

### Requirement: Confirmación humana
El sistema MUST NOT guardar una boleta leída por la IA sin que el usuario la revise y confirme.

#### Scenario: Corrección
- **WHEN** el usuario cambia un monto mal leído y confirma
- **THEN** se guarda el valor corregido

### Requirement: Funciona sin la IA
El sistema SHALL permitir el ingreso manual cuando la lectura falle o se alcance el tope diario configurable de lecturas, inicialmente 50.

#### Scenario: Cuota agotada
- **WHEN** no quedan lecturas disponibles en el día
- **THEN** se abre el formulario vacío con la foto adjunta y un aviso
