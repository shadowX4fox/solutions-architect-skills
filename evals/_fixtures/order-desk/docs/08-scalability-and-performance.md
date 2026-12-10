# Scalability & Performance

<!-- EXPLORER_HEADER
key_concepts: demand by use case, rate limit, replicas
technologies: Node.js 22, Spring Boot 3.3, PostgreSQL 16
components: web-app, desk-bff, order-service, order-db, outbox-relay
scope: Demand, limits and scaling rules of Order Desk
related_adrs: ADR-101
-->

> Peak demand is 240 rps. `Desk BFF` rejects traffic above 300 rps.

## 10. Scalability & Performance <!-- SECTION: Scalability & Performance -->

### Demand by Use Case <!-- LABEL: Demand by Use Case -->

| Use Case | Value | Unit | Peak factor | Source |
|----------|-------|------|-------------|--------|
| UC-01 | 240 | rps | 1 | [System Overview](01-system-overview.md) |
| UC-03 | 40 | rps | 1 | Branch call records |
| UC-05 | 5 | rps | 1 | Warehouse shift plan |

### Limits

| Control | Value | Container |
|---------|-------|-----------|
| Rate limit | 300 rps | `Desk BFF` |
| Database connections | 200 | `Order DB` |

### Scaling rules

| Container | Minimum | Maximum | Signal |
|-----------|---------|---------|--------|
| `Desk BFF` | 2 | 4 | CPU at 70% |
| `Order Service` | 2 | 6 | CPU at 70% |
| `Outbox Relay` | 1 | 1 | None |
| `Order DB` | 1 | 1 | None |
