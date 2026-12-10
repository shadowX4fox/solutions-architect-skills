# ADR-102: Transactional Outbox for Confirmations

**Status**: Accepted
**Scope**: User
**Date**: 2026-03-02
**Authors**: Order Desk Architecture Team
**Related**: ADR-101

---

## Context

### Problem Statement

A confirmation sent during capture fails the order when the SMS provider is down.

### Requirements

**Functional Requirements:**
- Send one confirmation per accepted order

**Non-Functional Requirements:**
- Keep the provider off the critical path

### Business Drivers

- Clerks lose a captured order when the provider fails

---

## Decision

### Summary

`Order Service` writes the message to an outbox table and `Outbox Relay` sends it.

### Detailed Decision

- `Order Service` writes the order and the message in one transaction.
- `Outbox Relay` polls the table every 2 s.

### Scope

**What IS included:**
- Order confirmations

**What is NOT included:**
- Marketing messages

---

## Rationale

### Primary Drivers

- **No lost message** — the message commits with the order.
- **No broker** — a table in `Order DB` replaces a message broker.

---

## Consequences

### Positive Consequences

- **Capture continues** — clerks work while the provider is down.

### Negative Consequences

- **Duplicates** — a customer can receive a message twice. **Severity**: Low. **Mitigation**: message id per order.

### Trade-offs

- **Delay vs loss**: a message can arrive late but is never lost.

---

## Alternatives Considered

| Alternative | Why rejected | When it would have been the better choice |
|---|---|---|
| Direct call | A provider outage fails the order | A provider with a 99.99% objective |
| Message broker | Adds a second data technology | More than one message consumer |

---

## References

- [Product Owner Specification](../PRODUCT_OWNER_SPEC.md)

---

## Review History

| Date | Reviewer | Action | Notes |
|------|----------|--------|-------|
| 2026-03-02 | Order Desk Architecture Team | Approved | Status changed to Accepted |

---

## Notes

**Last Updated**: 2026-03-02
