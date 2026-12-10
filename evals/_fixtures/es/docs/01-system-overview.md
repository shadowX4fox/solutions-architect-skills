# Descripción del Sistema

<!-- EXPLORER_HEADER
key_concepts: reserva de citas, recordatorio por SMS, cancelación en autoservicio, agenda del día, métricas clave
technologies: React 18, Node.js 22, Spring Boot 3.3, PostgreSQL 16, Go 1.23
scope: Problema, solución y métricas clave de Agenda de Citas
-->

> Agenda de Citas reemplaza la reserva telefónica por un portal web y envía un recordatorio por SMS.

<!-- DOC_LANGUAGE_GATE: PASSED (es, 2026-03-02) -->
<!-- PO_SPEC_GATE: PASSED (8.4, 2026-03-02) -->
<!-- HLD_GATE: PASSED (2026-03-02) -->
<!-- HLD_SOURCE: hld.mmd -->
<!-- HLD_FORMAT: mermaid -->

## 1. Resumen Ejecutivo <!-- SECTION: Executive Summary -->

Agenda de Citas permite a los pacientes reservar y cancelar citas desde la web, y recuerda cada cita 24 horas antes.

**Métricas Clave:** <!-- LABEL: Key Metrics -->

| Metric | Value | Source |
|--------|-------|--------|
| Tiempo de reserva | 3 minutos por cita | [PO Spec](../PRODUCT_OWNER_SPEC.md) UC-01 |
| Publicación de un horario cancelado | 1 minuto | [PO Spec](../PRODUCT_OWNER_SPEC.md) UC-03 |
| Inasistencias | 8% | [PO Spec](../PRODUCT_OWNER_SPEC.md) Sección 8 |

**Valor de Negocio:** <!-- LABEL: Business Value -->

- Las inasistencias bajan del 20% al 8%.
- Las llamadas diarias a recepción bajan de 300 a 120.

## 2. Descripción del Sistema <!-- SECTION: System Overview -->

### Declaración del Problema <!-- LABEL: Problem Statement -->

Los pacientes reservan citas solo por teléfono. El 20% no asiste y la recepción atiende 300 llamadas diarias.

### Solución <!-- LABEL: Solution -->

`Portal de Citas` muestra los horarios libres y la agenda del día. `Servicio de Citas` registra cada cita en `Base de Citas`. `Programador de Recordatorios` envía el SMS.

### Casos de Uso <!-- LABEL: Use Cases -->

| Use Case | Actor |
|----------|-------|
| UC-01 Reservar una cita | Paciente |
| UC-02 Recordar la cita | Paciente |
| UC-03 Cancelar una cita | Paciente |
| UC-04 Consultar la agenda del día | Recepcionista |
