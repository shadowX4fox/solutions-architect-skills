# Architecture Principles

<!-- EXPLORER_HEADER
key_concepts: nine core principles, trade-offs, service boundary
technologies: Kubernetes 1.31, PostgreSQL 16, OpenTelemetry 1.38, OAuth 2.0, OpenAPI 3.1
components: web-app, desk-bff, order-service, order-db, outbox-relay
scope: The nine principles of Order Desk with their implementation and cost
related_adrs: ADR-101, ADR-102, ADR-103
-->

> Nine principles shape Order Desk. Each one names its implementation and the cost the design accepts.

## Architecture Principles (9 Core Principles) <!-- SECTION: Architecture Principles -->

### 1. Separation of Concerns <!-- PRINCIPLE: Separation of Concerns -->

**Description:** <!-- LABEL: Description -->
Each container owns one capability and the edge rejects direct access to the service network.

**Implementation:** <!-- LABEL: Implementation -->
- `Web App` holds presentation only and calls `Desk BFF`.
- `Order Service` owns the order bounded context and is the only writer of orders in `Order DB`.
- `Outbox Relay` owns message delivery, per [ADR-102](../adr/ADR-102-transactional-outbox.md).

**Trade-offs:** <!-- LABEL: Trade-offs -->
- Five deployables need five pipelines, a maintenance burden for one team.
- A change that crosses the service boundary takes 2 releases.
- The extra hop adds 15 ms to every request.

### 2. High Availability <!-- PRINCIPLE: High Availability -->

**Description:** <!-- LABEL: Description -->
Stateless containers run in pairs and the design accepts a single database instance.

**Implementation:** <!-- LABEL: Implementation -->
- `Desk BFF` and `Order Service` run 2 replicas each.
- `Order DB` runs one PostgreSQL 16 instance, per [ADR-101](../adr/ADR-101-postgresql-order-store.md).

**Trade-offs:** <!-- LABEL: Trade-offs -->
- A failure of the single instance stops order capture for the 60 min RTO.
- The second replica of each stateless container doubles its compute cost.
- Restores need an engineer on call.

### 3. Scalability First <!-- PRINCIPLE: Scalability First -->

**Description:** <!-- LABEL: Description -->
Containers that take user load keep no state, and scale by service replicas before any redesign.

**Implementation:** <!-- LABEL: Implementation -->
- `Order Service` is a stateless service that scales from 2 to 6 pods.
- `Desk BFF` rejects traffic above its rate limit, per [ADR-103](../adr/ADR-103-stateless-access-tokens.md) for the identity it limits by.

**Trade-offs:** <!-- LABEL: Trade-offs -->
- Six pods at peak triple the compute cost of the service.
- Database connections cap the service at 6 pods before a migration cost appears.
- Rejected requests cost clerks a retry of 2 s.

### 4. Security by Design <!-- PRINCIPLE: Security by Design -->

**Description:** <!-- LABEL: Description -->
Every interface requires an authenticated caller and denies access by default.

**Implementation:** <!-- LABEL: Implementation -->
- `Desk BFF` validates a signed JWT on every request, per [ADR-103](../adr/ADR-103-stateless-access-tokens.md).
- TLS 1.3 protects every hop.

**Trade-offs:** <!-- LABEL: Trade-offs -->
- A revoked user keeps access for the remaining token lifetime, an on-call concern.
- Key rotation adds an operational burden every 90 days.
- Token validation adds 3 ms per request.

### 5. Observability <!-- PRINCIPLE: Observability -->

**Description:** <!-- LABEL: Description -->
Every request carries a correlation id from the browser to the database.

**Implementation:** <!-- LABEL: Implementation -->
- OpenTelemetry 1.38 exports a distributed trace per order, per [ADR-102](../adr/ADR-102-transactional-outbox.md) for the relay hop.
- `Order Service` logs JSON with the correlation id.

**Trade-offs:** <!-- LABEL: Trade-offs -->
- Trace storage cost grows with each order kept for 30 days.
- Instrumentation adds 2 ms per request.
- Alert rules are a maintenance burden for the on-call engineer.

### 6. Resilience <!-- PRINCIPLE: Resilience -->

**Description:** <!-- LABEL: Description -->
Order capture prefers a delayed confirmation over a lost order.

**Implementation:** <!-- LABEL: Implementation -->
- `Order Service` calls `Hub API` with a timeout of 800 ms and 1 retry with backoff.
- `Outbox Relay` retries each message every 2 s, per [ADR-102](../adr/ADR-102-transactional-outbox.md).

**Trade-offs:** <!-- LABEL: Trade-offs -->
- A confirmation can arrive up to 5 min late.
- Retries raise outbound data transfer during an outage.
- Duplicate messages reach the customer when an acknowledgement is lost, at the licensing price of one SMS each.

### 7. Simplicity <!-- PRINCIPLE: Simplicity -->

**Description:** <!-- LABEL: Description -->
One relational store serves every use case and the team refuses a second data technology.

**Implementation:** <!-- LABEL: Implementation -->
- `Order DB` holds orders, status history and the outbox table, per [ADR-101](../adr/ADR-101-postgresql-order-store.md).
- Flyway 10.20 applies every schema change from one repository.

**Trade-offs:** <!-- LABEL: Trade-offs -->
- Tracking queries compete with capture for the same 8 cores.
- Moving the outbox to a broker later carries a migration cost.
- Reports wait for a nightly copy, up to 24 h old.

### 8. Cloud-Native <!-- PRINCIPLE: Cloud-Native -->

**Description:** <!-- LABEL: Description -->
Workloads run as containers that the platform restarts without human action.

**Implementation:** <!-- LABEL: Implementation -->
- Kubernetes 1.31 runs `Desk BFF`, `Order Service` and `Outbox Relay`, per [ADR-102](../adr/ADR-102-transactional-outbox.md) for the relay workload.
- Helm 3.16 packages each container.

**Trade-offs:** <!-- LABEL: Trade-offs -->
- The cluster adds a fixed infrastructure cost each month.
- The team needs training in Kubernetes, 2 weeks per engineer.
- Cluster upgrades take 1 day every 4 months.

### 9. Open Standards <!-- PRINCIPLE: Open Standards -->

**Description:** <!-- LABEL: Description -->
Interfaces use published standards and the design rejects proprietary client libraries.

**Implementation:** <!-- LABEL: Implementation -->
- OpenAPI 3.1 describes every HTTP interface.
- OAuth 2.0 governs authorization, per [ADR-103](../adr/ADR-103-stateless-access-tokens.md).

**Trade-offs:** <!-- LABEL: Trade-offs -->
- Contract files add a maintenance burden to each change.
- The hub has no standard event format, so polling costs 1 call per order.
- Generated clients add 5 min to each build.

<!-- PRINCIPLE_REVIEW: PASS 2026-03-02 sha256:24931dacbf2a -->
