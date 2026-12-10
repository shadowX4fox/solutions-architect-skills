# Data Flow Patterns

<!-- EXPLORER_HEADER
key_concepts: phase catalog, capture flow, tracking flow, dispatch flow
technologies: HTTPS, JDBC, PostgreSQL 16
components: web-app, desk-bff, order-service, order-db, outbox-relay
scope: Three flows composed from five phases with their latency budgets
related_adrs: ADR-102
-->

> Five phases compose three flows. The confirmation message leaves the critical path.

## 6. Data Flow Patterns <!-- SECTION: Data Flow Patterns -->

## Flow Inventory

| Flow | Trigger | Use Case | Latency Target |
|------|---------|----------|----------------|
| 1. Capture an order | The clerk confirms the order | UC-01, UC-02 | ≤ 2 s end to end |
| 2. Track an order | The customer opens the tracking link | UC-03 | ≤ 1 s end to end |
| 3. Change an order | A supervisor or warehouse clerk acts on the order | UC-04, UC-05 | ≤ 1 s end to end |

## Phase Catalog

| # | Phase | On critical path? | Owner | Failure mode |
|---|-------|-------------------|-------|--------------|
| 1 | Submit order | yes | Web App → Desk BFF → Order Service | Session expired |
| 2 | Validate order | yes | Order Service → Hub API → Order Service → Order DB | Invoice check unavailable |
| 3 | Send confirmation | no | Outbox Relay → Order DB → Outbox Relay → SMS API | Message delayed |
| 4 | Read status | yes | Web App → Desk BFF → Order Service → Order DB | Stale status |
| 5 | Change status | yes | Web App → Desk BFF → Order Service → Order DB | Transition rejected |

#### Phase 1 — Submit order

**Purpose**: Carries the captured order to the service that owns it.
**Hops**: Web App → Desk BFF → Order Service
**Latency budget (p95)**: ≤ 300 ms

```mermaid
sequenceDiagram
    participant WEB as Web App
    participant GW as Desk BFF
    participant ORD as Order Service
    WEB->>GW: 1. Submit the order
    GW->>ORD: 2. Pass the authenticated order
```

#### Phase 2 — Validate order

**Purpose**: Checks products, stock and unpaid invoices before acceptance.
**Hops**: Order Service → Hub API → Order Service → Order DB
**Latency budget (p95)**: ≤ 1200 ms

```mermaid
sequenceDiagram
    participant ORD as Order Service
    participant HUB as Hub API
    participant DB as Order DB
    ORD->>HUB: 1. Ask for unpaid invoices
    HUB-->>ORD: 2. Return the invoices
    ORD->>DB: 3. Store the accepted order
```

#### Phase 3 — Send confirmation

**Purpose**: Delivers the order number and the tracking link.
**Hops**: Outbox Relay → Order DB → Outbox Relay → SMS API
**Latency budget (p95)**: ≤ 5 s

```mermaid
sequenceDiagram
    participant REL as Outbox Relay
    participant DB as Order DB
    participant SMS as SMS API
    REL->>DB: 1. Read the pending messages
    DB-->>REL: 2. Return the pending messages
    REL->>SMS: 3. Send the confirmation
```

#### Phase 4 — Read status

**Purpose**: Returns the current status of one order.
**Hops**: Web App → Desk BFF → Order Service → Order DB
**Latency budget (p95)**: ≤ 400 ms

```mermaid
sequenceDiagram
    participant WEB as Web App
    participant GW as Desk BFF
    participant ORD as Order Service
    participant DB as Order DB
    WEB->>GW: 1. Ask for the order status
    GW->>ORD: 2. Pass the request
    ORD->>DB: 3. Read the order status
```

#### Phase 5 — Change status

**Purpose**: Records a dispatch, a delivery or a cancellation.
**Hops**: Web App → Desk BFF → Order Service → Order DB
**Latency budget (p95)**: ≤ 500 ms

```mermaid
sequenceDiagram
    participant WEB as Web App
    participant GW as Desk BFF
    participant ORD as Order Service
    participant DB as Order DB
    WEB->>GW: 1. Request the status change
    GW->>ORD: 2. Pass the request
    ORD->>DB: 3. Record the new status
```

## Use Case Resolutions

#### Flow 1 — Capture an order

**Phases**: 1 → 2 → 3
**Governed by**: [ADR-102](../adr/ADR-102-transactional-outbox.md)
**Delta**: The confirmation leaves after the clerk sees the order number.

#### Flow 2 — Track an order

**Phases**: 4
**Delta**: The tracking page repeats the read every 5 s.

#### Flow 3 — Change an order

**Phases**: 5
**Delta**: A dispatched order rejects a cancellation.

## End-to-End Wire Sequences <!-- SECTION: End-to-End Wire Sequences -->

<!-- DERIVED: flow-compose.js — each sequence below is the concatenation of the Phase Catalog panels its flow declares, steps relabelled N.M (phase N, step M). Do not hand-edit: change the panel or the flow's Phases line and re-run. -->

### Flow 1 — Capture an order (full wire sequence)

*Derived from phases 1 → 2 → 3 of the Phase Catalog.*

```mermaid
sequenceDiagram
  participant WEB as Web App
  participant GW as Desk BFF
  participant ORD as Order Service
  participant HUB as Hub API
  participant DB as Order DB
  participant REL as Outbox Relay
  participant SMS as SMS API
  WEB->>GW: 1.1 Submit the order
  GW->>ORD: 1.2 Pass the authenticated order
  ORD->>HUB: 2.1 Ask for unpaid invoices
  HUB-->>ORD: 2.2 Return the invoices
  ORD->>DB: 2.3 Store the accepted order
  REL->>DB: 3.1 Read the pending messages
  DB-->>REL: 3.2 Return the pending messages
  REL->>SMS: 3.3 Send the confirmation
```

### Flow 2 — Track an order (full wire sequence)

*Derived from phases 4 of the Phase Catalog.*

```mermaid
sequenceDiagram
  participant WEB as Web App
  participant GW as Desk BFF
  participant ORD as Order Service
  participant DB as Order DB
  WEB->>GW: 4.1 Ask for the order status
  GW->>ORD: 4.2 Pass the request
  ORD->>DB: 4.3 Read the order status
```

### Flow 3 — Change an order (full wire sequence)

*Derived from phases 5 of the Phase Catalog.*

```mermaid
sequenceDiagram
  participant WEB as Web App
  participant GW as Desk BFF
  participant ORD as Order Service
  participant DB as Order DB
  WEB->>GW: 5.1 Request the status change
  GW->>ORD: 5.2 Pass the request
  ORD->>DB: 5.3 Record the new status
```
