# Risks and Technical Debt

<!-- EXPLORER_HEADER
key_concepts: risk register, technical debt
technologies: PostgreSQL 16, Go 1.23
components: web-app, desk-bff, order-service, order-db, outbox-relay
scope: Open risks and accepted debt of Order Desk
related_adrs: ADR-101, ADR-102
-->

> Two risks stay open. One debt record tracks the single relay instance.

## 13. Risks and Technical Debt <!-- SECTION: Risks and Technical Debt -->

### 13.1 Risk register

| ID | Risk | Probability | Impact | Mitigation |
|----|------|-------------|--------|------------|
| R-01 | `Order DB` fails | Low | High | [ADR-101](../adr/ADR-101-postgresql-order-store.md) |
| R-02 | `Hub API` is slow | Medium | Medium | Timeout of 800 ms |

### 13.2 Technical debt

| TDR | Title | Status |
|-----|-------|--------|
| [TDR-001](../tdr/TDR-001-single-outbox-relay.md) | The outbox relay runs one instance | Open |
