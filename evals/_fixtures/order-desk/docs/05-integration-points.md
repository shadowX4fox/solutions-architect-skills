# Integration Points

<!-- EXPLORER_HEADER
key_concepts: integration inventory, partner interfaces
technologies: HTTPS, JDBC, SQL
components: web-app, desk-bff, order-service, order-db, outbox-relay
scope: Every connection of Order Desk with its protocol and boundary
related_adrs: ADR-102
-->

> Six connections join the containers. Two cross the boundary to a partner.

## 7. Integration Points <!-- SECTION: Integration Points -->

| # | From | To | Protocol | Pattern | Boundary |
|---|------|----|----------|---------|----------|
| I-01 | `Web App` | `Desk BFF` | HTTPS/JSON | Request-response | Internal |
| I-02 | `Desk BFF` | `Order Service` | HTTPS/JSON | Request-response | Internal |
| I-03 | `Order Service` | `Hub API` (Payments Hub) | HTTPS/JSON | Request-response | Partner |
| I-04 | `Order Service` | `Order DB` | JDBC | Query | Internal |
| I-05 | `Outbox Relay` | `Order DB` | SQL/TCP | Polling | Internal |
| I-06 | `Outbox Relay` | `SMS API` (SMS Relay) | HTTPS/JSON | Request-response | Partner |
