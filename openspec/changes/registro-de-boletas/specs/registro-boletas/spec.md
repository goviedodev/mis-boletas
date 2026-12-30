# Spec Delta

## Purpose

Guarda y permite consultar los datos de las boletas de compra, depósitos y pagos de servicios.

## ADDED Requirements

### Requirement: Datos de una boleta
El sistema SHALL guardar de cada boleta el tipo (compra, depósito o servicio), el monto en pesos chilenos, la fecha de registro, la fecha del documento, un nombre y una nota opcional. El nombre es la persona en un depósito, el servicio en un pago de servicio y, opcionalmente, el comercio en una compra.

#### Scenario: Dos fechas distintas
- **WHEN** se registra hoy una boleta emitida la semana pasada
- **THEN** la fecha de registro es la de hoy y la fecha del documento es la impresa en la boleta

#### Scenario: Registro de noche
- **WHEN** se registra una boleta a las 23:30 hora de Chile
- **THEN** la fecha de registro es la del día en Chile, no la del día siguiente en UTC

#### Scenario: Falta un dato obligatorio
- **WHEN** se intenta guardar sin tipo, monto o fecha del documento
- **THEN** no se guarda y se indica qué falta

### Requirement: Nombre obligatorio según el tipo
El sistema MUST exigir el nombre de la persona en los depósitos y el nombre del servicio en los pagos de servicios.

#### Scenario: Depósito sin persona
- **WHEN** se intenta guardar un depósito sin nombre de persona
- **THEN** no se guarda y se pide el nombre

#### Scenario: Servicio sin nombre
- **WHEN** se intenta guardar un pago de servicio sin nombre del servicio
- **THEN** no se guarda y se pide el nombre

#### Scenario: Compra
- **WHEN** se guarda una compra sin nombre
- **THEN** se guarda correctamente

### Requirement: Consulta y corrección
El sistema SHALL listar las boletas por fecha del documento, filtrar por tipo y mes, mostrar el total del filtro y permitir editarlas.

#### Scenario: Total del mes
- **WHEN** el usuario filtra los pagos de servicios de un mes
- **THEN** ve esas boletas y la suma de sus montos

### Requirement: Borrado con confirmación
El sistema SHALL borrar una boleta junto con su imagen solo después de que el usuario confirme.

#### Scenario: Borrado confirmado
- **WHEN** el usuario confirma el borrado
- **THEN** la boleta y su imagen dejan de existir y se libera su espacio
