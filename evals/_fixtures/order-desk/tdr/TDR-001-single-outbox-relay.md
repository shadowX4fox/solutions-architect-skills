---
status: Open
target-date: ""
date: 2026-03-02
related-adrs: [ADR-102]
affected-components: [outbox-relay]
tags: [availability]
driver: Architecture
---

# TDR-001: The outbox relay runs one instance

## Status

`Open`

**Initiative**: Order Desk (architecture v1.0.0)
**Driver**: Architecture — no lease between relay instances

## Description

`Outbox Relay` runs one instance. It has no lease on the outbox table, so a second instance would send each message twice.

## Impact

Confirmations stop while the instance restarts, up to 10 min. Order capture continues.

## Possible Solutions

- Option A: lock each outbox row during delivery and run 2 instances.
- Option B: keep one instance and alert at 500 pending messages.

## Owner

- **Technical**: Order Desk team
- **Business (P&L)**: Phone sales

---

## History

- 2026-03-02: Created. Status: `Open`.
