[Architecture](../../../ARCHITECTURE.md) > [Components](../README.md) > [Order Desk](.) > Web App

# Web App

<!-- EXPLORER_HEADER
key_concepts: shows, shows
technologies: React 18
component_self: web-app
component_type: web-application
scope: Web App of Order Desk
related_adrs: ADR-103
-->

> Web App shows the capture screen to clerks and the tracking page to customers.

**Type:** Web Application
**Technology:** [React 18]
**C4 Level:** Container (L2)
**Deploys as:** Static files on a CDN
**Communicates via:** HTTPS
**Description:** Web App shows the capture screen to clerks and the tracking page to customers

**Component Version:** 1.0.0
**Architecture Version:** 1.0.0
**Last Updated:** 2026-03-02

## Purpose <!-- LABEL: Purpose -->

Web App shows the capture screen to clerks and the tracking page to customers.

## Key Responsibilities <!-- LABEL: Key Responsibilities -->

- Shows the capture screen
- Shows the tracking page

## Communication Patterns <!-- LABEL: Communication Patterns -->

**Depends on:** `Desk BFF` (I-01)
**Consumed by:** Clerks and customers

## Capacity <!-- LABEL: Capacity -->

| Metric | Value | Unit | Source |
|--------|-------|------|--------|
| capacity_per_replica | 120 | rps | Load test 2026-02 |
| replicas | 2 | count | [Scalability](../../08-scalability-and-performance.md) |
| max_replicas | 2 | count | [Scalability](../../08-scalability-and-performance.md) |
