[Architecture](../../../ARCHITECTURE.md) > [Components](../README.md) > [Order Desk](.) > Outbox Relay

# Outbox Relay

<!-- EXPLORER_HEADER
key_concepts: reads pending messages, deletes a message after sms api accepts it
technologies: Go 1.23
component_self: outbox-relay
component_type: worker-consumer
scope: Outbox Relay of Order Desk
related_adrs: ADR-102
-->

> Outbox Relay reads pending messages and sends them to the SMS provider.

**Type:** Worker/Consumer
**Technology:** [Go 1.23]
**C4 Level:** Container (L2)
**Deploys as:** Docker container
**Communicates via:** SQL/TCP, HTTPS
**Description:** Outbox Relay reads pending messages and sends them to the SMS provider

**Component Version:** 1.0.0
**Architecture Version:** 1.0.0
**Last Updated:** 2026-03-02

## Purpose <!-- LABEL: Purpose -->

Outbox Relay reads pending messages and sends them to the SMS provider.

## Key Responsibilities <!-- LABEL: Key Responsibilities -->

- Reads pending messages
- Deletes a message after `SMS API` accepts it

## Communication Patterns <!-- LABEL: Communication Patterns -->

**Depends on:** `Order DB` (I-05), `SMS API` (I-06)
**Consumed by:** None

## Capacity <!-- LABEL: Capacity -->

| Metric | Value | Unit | Source |
|--------|-------|------|--------|
| capacity_per_replica | 50 | rps | Load test 2026-02 |
| replicas | 1 | count | [Scalability](../../08-scalability-and-performance.md) |
| max_replicas | 1 | count | [Scalability](../../08-scalability-and-performance.md) |
