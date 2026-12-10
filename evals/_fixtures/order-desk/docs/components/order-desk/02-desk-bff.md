[Architecture](../../../ARCHITECTURE.md) > [Components](../README.md) > [Order Desk](.) > Desk BFF

# Desk BFF

<!-- EXPLORER_HEADER
key_concepts: validates, rejects traffic above
technologies: Node.js 22
component_self: desk-bff
component_type: api-service
scope: Desk BFF of Order Desk
related_adrs: ADR-103
-->

> Desk BFF authenticates every request and limits traffic to the services.

**Type:** API Service
**Technology:** [Node.js 22]
**C4 Level:** Container (L2)
**Deploys as:** Docker container
**Communicates via:** HTTPS
**Description:** Desk BFF authenticates every request and limits traffic to the services

**Component Version:** 1.0.0
**Architecture Version:** 1.0.0
**Last Updated:** 2026-03-02

## Purpose <!-- LABEL: Purpose -->

Desk BFF authenticates every request and limits traffic to the services.

## Key Responsibilities <!-- LABEL: Key Responsibilities -->

- Validates the access token
- Rejects traffic above the rate limit of 300 rps

## Communication Patterns <!-- LABEL: Communication Patterns -->

**Depends on:** `Order Service` (I-02)
**Consumed by:** `Web App`

## Capacity <!-- LABEL: Capacity -->

| Metric | Value | Unit | Source |
|--------|-------|------|--------|
| capacity_per_replica | 400 | rps | Load test 2026-02 |
| replicas | 2 | count | [Scalability](../../08-scalability-and-performance.md) |
| max_replicas | 4 | count | [Scalability](../../08-scalability-and-performance.md) |
