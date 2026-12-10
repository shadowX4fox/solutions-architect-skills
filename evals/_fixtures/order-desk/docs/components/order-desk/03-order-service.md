[Architecture](../../../ARCHITECTURE.md) > [Components](../README.md) > [Order Desk](.) > Order Service

# Order Service

<!-- EXPLORER_HEADER
key_concepts: validates products stock and unpaid invoices, stores
technologies: Spring Boot 3.3
component_self: order-service
component_type: api-service
scope: Order Service of Order Desk
related_adrs: ADR-101, ADR-102
-->

> Order Service validates orders, stores them and changes their status.

**Type:** API Service
**Technology:** [Spring Boot 3.3]
**C4 Level:** Container (L2)
**Deploys as:** Docker container
**Communicates via:** HTTPS, JDBC
**Description:** Order Service validates orders, stores them and changes their status

**Component Version:** 1.0.0
**Architecture Version:** 1.0.0
**Last Updated:** 2026-03-02

## Purpose <!-- LABEL: Purpose -->

Order Service validates orders, stores them and changes their status.

## Key Responsibilities <!-- LABEL: Key Responsibilities -->

- Validates products, stock and unpaid invoices
- Stores the order and its outbox message in one transaction

## Communication Patterns <!-- LABEL: Communication Patterns -->

**Depends on:** `Order DB` (I-04), `Hub API` (I-03)
**Consumed by:** `Desk BFF`

## Capacity <!-- LABEL: Capacity -->

| Metric | Value | Unit | Source |
|--------|-------|------|--------|
| capacity_per_replica | 90 | rps | Load test 2026-02 |
| replicas | 2 | count | [Scalability](../../08-scalability-and-performance.md) |
| max_replicas | 6 | count | [Scalability](../../08-scalability-and-performance.md) |
