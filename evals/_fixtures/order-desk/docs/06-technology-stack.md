# Technology Stack

<!-- EXPLORER_HEADER
key_concepts: runtime, platform, standards
technologies: React 18, Node.js 22, Spring Boot 3.3, PostgreSQL 16, Go 1.23, Kubernetes 1.31, Helm 3.16, OpenTelemetry 1.38
components: web-app, desk-bff, order-service, order-db, outbox-relay
scope: Technologies of Order Desk with version and use
related_adrs: ADR-101, ADR-102, ADR-103
-->

> Five runtime technologies and four platform tools support Order Desk.

## 8. Technology Stack <!-- SECTION: Technology Stack -->

### Runtime

| Technology | Version | Used by | Decision |
|------------|---------|---------|----------|
| React | 18 | Web App | — |
| Node.js | 22 | Desk BFF | [ADR-103](../adr/ADR-103-stateless-access-tokens.md) |
| Spring Boot | 3.3 | Order Service | — |
| PostgreSQL | 16 | Order DB | [ADR-101](../adr/ADR-101-postgresql-order-store.md) |
| Go | 1.23 | Outbox Relay | [ADR-102](../adr/ADR-102-transactional-outbox.md) |

### Platform and standards

| Technology | Version | Purpose |
|------------|---------|---------|
| Kubernetes | 1.31 | Container orchestration |
| Helm | 3.16 | Packaging |
| OpenTelemetry | 1.38 | Traces and metrics |
| Flyway | 10.20 | Schema changes |
| OAuth | 2.0 | Authorization |
| OpenAPI | 3.1 | Interface contracts |
| JWT | RFC 7519 | Access tokens |
| TLS | 1.3 | Transport encryption |
