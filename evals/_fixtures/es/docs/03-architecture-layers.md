<!-- ARCHITECTURE_TYPE: MICROSERVICES -->

# Capas de Arquitectura

<!-- EXPLORER_HEADER
key_concepts: canal, borde, servicios, datos, sistemas externos
technologies: React 18, Node.js 22, Spring Boot 3.3, PostgreSQL 16, Go 1.23
scope: Capas de Agenda de Citas y los contenedores de cada una
-->

> Agenda de Citas tiene cuatro capas internas y llama a dos sistemas externos.

## 4. Capas de Arquitectura <!-- SECTION: Architecture Layers -->

### 4.1 Tabla de capas

| Layer | Containers | Inside boundary |
|-------|------------|-----------------|
| **L1 — Canal** | Portal de Citas | Yes |
| **L2 — Borde** | BFF de Citas | Yes |
| **L3 — Servicios** | Servicio de Citas, Programador de Recordatorios | Yes |
| **L4 — Datos** | Base de Citas | Yes |
| **L5 — Externos** | Agenda Médica, Pasarela SMS | No |

### 4.2 Tecnología por contenedor

| Container | Type | Technology | Deploys as |
|-----------|------|------------|------------|
| Portal de Citas | Web Application | React 18 | Archivos estáticos en una CDN |
| BFF de Citas | API Service | Node.js 22 | Contenedor Docker |
| Servicio de Citas | API Service | Spring Boot 3.3 | Contenedor Docker |
| Programador de Recordatorios | Worker/Consumer | Go 1.23 | Contenedor Docker |
| Base de Citas | Database | PostgreSQL 16 | Servicio administrado |

### 4.3 Responsabilidad por contenedor

- `Portal de Citas` muestra los horarios libres al paciente y la agenda del día a la recepcionista.
- `BFF de Citas` autentica a la recepcionista y valida el enlace del paciente.
- `Servicio de Citas` registra, consulta y cancela citas. Lee los horarios de cada médico en `Agenda Médica`.
- `Programador de Recordatorios` busca las citas de las próximas 24 horas y envía el SMS por `Pasarela SMS`.
- `Base de Citas` guarda las citas y la fecha de envío de cada SMS.
