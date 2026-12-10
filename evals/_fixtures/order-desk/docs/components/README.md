<!-- managed by sa-skills:architecture-component-guardian — do not edit manually -->
[Architecture](../../ARCHITECTURE.md) > Components

# Component Details

Index of the C4 Level 2 containers of Order Desk. External systems are documented as Level 1 descriptors, linked below.

## Order Desk Components

### [Order Desk](order-desk.md)

| # | Component | File | Type | Technology |
|---|-----------|------|------|------------|
| 5.1 | Web App | [01-web-app.md](order-desk/01-web-app.md) | Web Application | [React 18] |
| 5.2 | Desk BFF | [02-desk-bff.md](order-desk/02-desk-bff.md) | API Service | [Node.js 22] |
| 5.3 | Order Service | [03-order-service.md](order-desk/03-order-service.md) | API Service | [Spring Boot 3.3] |
| 5.4 | Order DB | [04-order-db.md](order-desk/04-order-db.md) | Database | [PostgreSQL 16] |
| 5.5 | Outbox Relay | [05-outbox-relay.md](order-desk/05-outbox-relay.md) | Worker/Consumer | [Go 1.23] |

### External Systems

- [Payments Hub](payments-hub.md)
- [SMS Relay](sms-relay.md)

## Key Relationships

- Web App → Desk BFF · HTTPS/JSON
- Desk BFF → Order Service · HTTPS/JSON
- Order Service → Hub API (Payments Hub) · HTTPS/JSON
- Order Service → Order DB · JDBC
- Outbox Relay → Order DB · SQL/TCP
- Outbox Relay → SMS API (SMS Relay) · HTTPS/JSON

## Related Documentation

- [System Overview](../01-system-overview.md)
- [Architecture Layers](../03-architecture-layers.md)
- [Integration Points](../05-integration-points.md)
- [Risks and Technical Debt](../10-risks-and-technical-debt.md)
