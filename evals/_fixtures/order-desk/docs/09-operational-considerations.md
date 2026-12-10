# Operational Considerations

<!-- EXPLORER_HEADER
key_concepts: recovery objectives, backup, monitoring, deployment
technologies: Kubernetes 1.31, Helm 3.16, OpenTelemetry 1.38, PostgreSQL 16
components: web-app, desk-bff, order-service, order-db, outbox-relay
scope: Recovery, monitoring and deployment of Order Desk
related_adrs: ADR-101
-->

> One region hosts Order Desk. Recovery depends on the restore of a single database instance.

## 11. Operational Considerations <!-- SECTION: Operational Considerations -->

### Recovery objectives

| Container | RTO | RPO |
|-----------|-----|-----|
| `Order DB` | 60 min | Not documented |
| `Order Service` | 5 min | No state |
| `Desk BFF` | 5 min | No state |
| `Outbox Relay` | 10 min | No state |

### Monitoring

| Signal | Source | Alert |
|--------|--------|-------|
| Request latency p95 | `Desk BFF` | Above 2 s for 5 min |
| Pending messages | `Order DB` | Above 500 |
| Free storage | `Order DB` | Below 20% |

### Deployment

| Environment | Cluster | Release method |
|-------------|---------|----------------|
| Test | Kubernetes 1.31 | Helm upgrade on merge |
| Production | Kubernetes 1.31 | Helm upgrade after approval |
