# ADR-101: PostgreSQL as the Order Store

**Status**: Accepted
**Scope**: User
**Date**: 2026-03-02
**Authors**: Order Desk Architecture Team
**Related**: ADR-102

---

## Context

### Problem Statement

Orders, status history and pending messages need one transaction. The team operates one database technology.

### Requirements

**Functional Requirements:**
- Store an order and its outbox message in one transaction

**Non-Functional Requirements:**
- Serve 240 rps at peak

### Business Drivers

- Order capture stops when the store is unavailable

---

## Decision

### Summary

Order Desk stores every order in one PostgreSQL 16 instance.

### Detailed Decision

- `Order DB` runs one managed PostgreSQL 16 instance in one zone.
- `Order Service` is the only writer of orders.

### Scope

**What IS included:**
- Orders, status history, outbox

**What is NOT included:**
- Reporting copies

---

## Rationale

### Primary Drivers

- **One transaction** — an order and its message commit together.
- **Team skill** — the team already operates PostgreSQL.

---

## Consequences

### Positive Consequences

- **One technology** — the team maintains a single store.

### Negative Consequences

- **Single instance** — order capture stops until a restore ends. **Severity**: High. **Mitigation**: daily backup.

### Trade-offs

- **Cost vs availability**: the design gives up automatic recovery to halve the store cost.

---

## Alternatives Considered

| Alternative | Why rejected | When it would have been the better choice |
|---|---|---|
| Document store | No transaction with the outbox table | Orders without relations |
| Two-zone cluster | Doubles the store cost | A recovery objective below 60 min |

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
