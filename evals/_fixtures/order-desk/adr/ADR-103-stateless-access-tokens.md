# ADR-103: Stateless Access Tokens at the Edge

**Status**: Accepted
**Scope**: User
**Date**: 2026-03-02
**Authors**: Order Desk Architecture Team
**Related**: ADR-101

---

## Context

### Problem Statement

Every request needs an authenticated caller. A session store adds a container and a lookup per request.

### Requirements

**Functional Requirements:**
- Authenticate clerks, supervisors and drivers

**Non-Functional Requirements:**
- Add less than 5 ms per request

### Business Drivers

- An unauthorized status change delivers goods without payment

---

## Decision

### Summary

`Desk BFF` validates signed JWT access tokens without a session store.

### Detailed Decision

- `Desk BFF` checks the signature, the expiry and the role.
- [Section 9](../docs/07-security-architecture.md) states the lifetime of each token.

### Scope

**What IS included:**
- Staff access

**What is NOT included:**
- Customer tracking links

---

## Rationale

### Primary Drivers

- **No lookup** — validation needs only the public key.
- **Open standard** — OAuth 2.0 and JWT work with any identity provider.

---

## Consequences

### Positive Consequences

- **Stateless edge** — any replica validates any token.

### Negative Consequences

- **Delayed revocation** — a revoked user keeps access until expiry. **Severity**: Medium. **Mitigation**: short lifetime.

### Trade-offs

- **Speed vs revocation**: the design gives up immediate revocation to avoid a lookup.

---

## Alternatives Considered

| Alternative | Why rejected | When it would have been the better choice |
|---|---|---|
| Server session | Adds a session store | Immediate revocation as a requirement |
| Opaque token | Adds one lookup per request | A central identity service with low latency |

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
