[Architecture](../../../ARCHITECTURE.md) > [Components](../README.md) > [Order Desk](.) > Order DB

# Order DB

<!-- EXPLORER_HEADER
key_concepts: stores orders and status history, stores pending messages
technologies: PostgreSQL 16
component_self: order-db
component_type: database
scope: Order DB of Order Desk
related_adrs: ADR-101
-->

> Order DB stores orders, their status history and the outbox.

**Type:** Database
**Technology:** [PostgreSQL 16]
**C4 Level:** Container (L2)
**Deploys as:** Managed service
**Communicates via:** SQL/TCP
**Description:** Order DB stores orders, their status history and the outbox

**Component Version:** 1.0.0
**Architecture Version:** 1.0.0
**Last Updated:** 2026-03-02

## Purpose <!-- LABEL: Purpose -->

Order DB stores orders, their status history and the outbox.

## Key Responsibilities <!-- LABEL: Key Responsibilities -->

- Stores orders and status history
- Stores pending messages

## Communication Patterns <!-- LABEL: Communication Patterns -->

**Depends on:** None
**Consumed by:** `Order Service`, `Outbox Relay`

## Capacity <!-- LABEL: Capacity -->

| Metric | Value | Unit | Source |
|--------|-------|------|--------|
| capacity_per_replica | 900 | rps | Load test 2026-02 |
| replicas | 1 | count | [Scalability](../../08-scalability-and-performance.md) |
| max_replicas | 1 | count | [Scalability](../../08-scalability-and-performance.md) |
