# Security Architecture

<!-- EXPLORER_HEADER
key_concepts: trust boundaries, access tokens, data classification, audit
technologies: OAuth 2.0, JWT, TLS 1.3, Node.js 22, PostgreSQL 16
components: web-app, desk-bff, order-service, order-db, outbox-relay
scope: Security controls of Order Desk per boundary, role, interface and data class
related_adrs: ADR-103
-->

> Order Desk authenticates every caller at the edge and denies access by default.

## 9. Security Architecture <!-- SECTION: Security Architecture -->

### Trust Boundaries

| Boundary | From | To | Control |
|---|---|---|---|
| B1 | Public network | Desk BFF | Token validation and rate limit |
| B2 | Desk BFF | Order Service | Network policy and mutual TLS |
| B3 | Order Service | Payments Hub | Client credentials |
| B4 | Outbox Relay | SMS Relay | Client credentials |
| B5 | Order Service | Order DB | Database role per container |

### Identity and Access

| Operation | Role | Access |
|---|---|---|
| Create an order | Clerk | Allowed |
| Create an order | Supervisor | Allowed |
| Create an order | Warehouse clerk | Denied |
| Create an order | Driver | Denied |
| Create an order | Auditor | Denied |
| Add an order line | Clerk | Allowed |
| Add an order line | Supervisor | Allowed |
| Add an order line | Warehouse clerk | Denied |
| Add an order line | Driver | Denied |
| Add an order line | Customer | Denied |
| Remove an order line | Clerk | Allowed |
| Remove an order line | Supervisor | Allowed |
| Remove an order line | Warehouse clerk | Denied |
| Remove an order line | Driver | Denied |
| Remove an order line | Auditor | Denied |
| Confirm an order | Clerk | Allowed |
| Confirm an order | Supervisor | Allowed |
| Confirm an order | Warehouse clerk | Denied |
| Confirm an order | Driver | Denied |
| Confirm an order | Customer | Denied |
| Read an order | Clerk | Allowed |
| Read an order | Supervisor | Allowed |
| Read an order | Warehouse clerk | Allowed |
| Read an order | Driver | Allowed |
| Read an order | Auditor | Allowed |
| Read the order history | Clerk | Denied |
| Read the order history | Supervisor | Allowed |
| Read the order history | Warehouse clerk | Denied |
| Read the order history | Driver | Denied |
| Read the order history | Customer | Denied |
| Cancel an order | Clerk | Denied |
| Cancel an order | Supervisor | Allowed |
| Cancel an order | Warehouse clerk | Denied |
| Cancel an order | Driver | Denied |
| Cancel an order | Auditor | Denied |
| Dispatch an order | Clerk | Denied |
| Dispatch an order | Supervisor | Denied |
| Dispatch an order | Warehouse clerk | Allowed |
| Dispatch an order | Driver | Denied |
| Dispatch an order | Customer | Denied |
| Deliver an order | Clerk | Denied |
| Deliver an order | Supervisor | Denied |
| Deliver an order | Warehouse clerk | Denied |
| Deliver an order | Driver | Allowed |
| Deliver an order | Auditor | Denied |
| Search a customer | Clerk | Allowed |
| Search a customer | Supervisor | Allowed |
| Search a customer | Warehouse clerk | Denied |
| Search a customer | Driver | Denied |
| Search a customer | Customer | Denied |
| Read a customer | Clerk | Allowed |
| Read a customer | Supervisor | Allowed |
| Read a customer | Warehouse clerk | Denied |
| Read a customer | Driver | Denied |
| Read a customer | Auditor | Denied |
| Read the catalog | Clerk | Allowed |
| Read the catalog | Supervisor | Allowed |
| Read the catalog | Warehouse clerk | Allowed |
| Read the catalog | Driver | Denied |
| Read the catalog | Customer | Denied |
| Read stock | Clerk | Allowed |
| Read stock | Supervisor | Allowed |
| Read stock | Warehouse clerk | Allowed |
| Read stock | Driver | Denied |
| Read stock | Auditor | Denied |
| Read the audit trail | Clerk | Denied |
| Read the audit trail | Supervisor | Denied |
| Read the audit trail | Warehouse clerk | Denied |
| Read the audit trail | Driver | Denied |
| Read the audit trail | Customer | Denied |
| Export the audit trail | Clerk | Denied |
| Export the audit trail | Supervisor | Denied |
| Export the audit trail | Warehouse clerk | Denied |
| Export the audit trail | Driver | Denied |
| Export the audit trail | Auditor | Allowed |
| Change a role | Clerk | Denied |
| Change a role | Supervisor | Allowed |
| Change a role | Warehouse clerk | Denied |
| Change a role | Driver | Denied |
| Change a role | Customer | Denied |

### Session and Token Policy

[ADR-103](../adr/ADR-103-stateless-access-tokens.md) sets the lifetime of each token.

| Token | Lifetime | Storage | Renewal |
|---|---|---|---|
| Access token | 15 minutes | Browser memory | With the refresh token |
| Refresh token | 8 hours | Secure cookie | New sign-in |
| Tracking link | 30 days | SMS message | None |

- `Desk BFF` rejects an expired token with status 401.
- A sign-out removes the refresh token.
- A role change takes effect at the next renewal.

### Transport Protection

| Interface | Protocol | Certificate owner | Rotation |
|---|---|---|---|
| I-01 | TLS 1.3 | Platform team | 90 days |
| I-02 | TLS 1.3 | Platform team | 90 days |
| I-03 | TLS 1.3 | Payments Hub | 90 days |
| I-04 | TLS 1.3 | Database team | 90 days |
| I-05 | TLS 1.3 | Database team | 90 days |
| I-06 | TLS 1.3 | SMS Relay | 90 days |

### Data Classification and Protection

| Field | Class | At rest | In logs |
|---|---|---|---|
| Customer name | Personal | AES-256 | Masked |
| Customer phone number | Personal | AES-256 | Masked |
| Delivery address | Personal | AES-256 | Masked |
| Order number | Internal | Disk encryption | Plain |
| Order line | Internal | Disk encryption | Plain |
| Order total | Internal | Disk encryption | Plain |
| Order status | Internal | Disk encryption | Plain |
| Cancellation reason | Internal | Disk encryption | Plain |
| Dispatch time | Internal | Disk encryption | Plain |
| Delivery time | Internal | Disk encryption | Plain |
| Invoice status | Confidential | AES-256 | Masked |
| Clerk identifier | Internal | Disk encryption | Plain |
| Driver identifier | Internal | Disk encryption | Plain |
| Tracking link | Confidential | AES-256 | Masked |
| Message text | Personal | AES-256 | Masked |
| Correlation id | Internal | Disk encryption | Plain |

#### Retention per field

| Field | Retention | Deletion |
|---|---|---|
| Customer name | 24 months | Erased on request |
| Customer phone number | 24 months | Erased on request |
| Delivery address | 24 months | Erased on request |
| Order number | 60 months | Scheduled purge |
| Order line | 60 months | Scheduled purge |
| Order total | 60 months | Scheduled purge |
| Order status | 60 months | Scheduled purge |
| Cancellation reason | 60 months | Scheduled purge |
| Dispatch time | 60 months | Scheduled purge |
| Delivery time | 60 months | Scheduled purge |
| Invoice status | 24 months | Scheduled purge |
| Clerk identifier | 60 months | Scheduled purge |
| Driver identifier | 60 months | Scheduled purge |
| Tracking link | 24 months | Scheduled purge |
| Message text | 24 months | Erased on request |
| Correlation id | 60 months | Scheduled purge |

### Secrets Management

| Secret | Used by | Store | Rotation |
|---|---|---|---|
| Token signing key | Desk BFF | Kubernetes secret | 90 days |
| Database password, service | Order Service | Kubernetes secret | 90 days |
| Database password, relay | Outbox Relay | Kubernetes secret | 90 days |
| Hub client credentials | Order Service | Kubernetes secret | 180 days |
| SMS client credentials | Outbox Relay | Kubernetes secret | 180 days |
| Tracking link key | Order Service | Kubernetes secret | 180 days |

### Audit and Detection

| Event | Recorded by | Alert |
|---|---|---|
| Order created | Order Service | None |
| Order line added | Order Service | None |
| Order line removed | Order Service | None |
| Order confirmed | Order Service | None |
| Order cancelled | Order Service | None |
| Order dispatched | Order Service | None |
| Order delivered | Order Service | None |
| Validation rejected | Order Service | None |
| Sign-in accepted | Desk BFF | None |
| Sign-in rejected | Desk BFF | None |
| Token renewed | Desk BFF | None |
| Role changed | Order Service | None |
| Audit trail exported | Order Service | None |
| Rate limit reached | Desk BFF | On-call engineer |
| Hub call failed | Order Service | On-call engineer |
| SMS call failed | Outbox Relay | On-call engineer |

#### Detection rules

| Rule | Threshold | Response |
|---|---|---|
| Rejected sign-ins per user | 5 in 10 minutes | Lock the user |
| Rejected tokens per address | 50 in 10 minutes | Block the address |
| Audit exports per auditor | 3 per day | Notify the supervisor |
| Role changes per day | 10 | Notify the supervisor |
| Hub call failures | 20 in 5 minutes | Page the on-call engineer |
| SMS call failures | 20 in 5 minutes | Page the on-call engineer |

### Interface Controls

| Operation | Role | Input control | Output control |
|---|---|---|---|
| Create an order | Clerk | Schema validation | Field filter by role |
| Add an order line | Clerk | Schema validation | Field filter by role |
| Remove an order line | Clerk | Schema validation | Field filter by role |
| Confirm an order | Clerk | Schema validation | Field filter by role |
| Read an order | Clerk | Schema validation | Field filter by role |
| Read the order history | Supervisor | Schema validation | Field filter by role |
| Cancel an order | Supervisor | Schema validation | Field filter by role |
| Dispatch an order | Warehouse clerk | Schema validation | Field filter by role |
| Deliver an order | Driver | Schema validation | Field filter by role |
| Search a customer | Clerk | Schema validation | Field filter by role |
| Read a customer | Clerk | Schema validation | Field filter by role |
| Read the catalog | Clerk | Schema validation | Field filter by role |
| Read stock | Clerk | Schema validation | Field filter by role |
| Read the audit trail | Auditor | Schema validation | Masked phone number |
| Export the audit trail | Auditor | Schema validation | Masked phone number |
| Change a role | Supervisor | Schema validation | Field filter by role |

#### Threats and mitigations

| Threat | Interface | Mitigation |
|---|---|---|
| Forged token | I-01 | Signature validation in `Desk BFF` |
| Replayed request | I-01 | Idempotency key per order |
| Direct service call | I-02 | Network policy denies other sources |
| Invoice data exposure | I-03 | Field allowlist on the response |
| Injected query | I-04 | Parameterized statements |
| Outbox tampering | I-05 | Read and delete rights only |
| Message spoofing | I-06 | Client credentials and sender id |
| Guessed tracking link | I-01 | Signed link with 128 bits of entropy |

#### Incident responses

| Incident | Step | Action | Owner |
|---|---|---|---|
| Leaked signing key | 1 | Rotate the key | On-call engineer |
| Leaked signing key | 2 | Reject tokens of the old key | On-call engineer |
| Leaked signing key | 3 | Ask every user to sign in | Security lead |
| Leaked signing key | 4 | Record the incident | Security lead |
| Leaked hub credentials | 1 | Revoke the client | On-call engineer |
| Leaked hub credentials | 2 | Issue a new client | On-call engineer |
| Leaked hub credentials | 3 | Restart the service | Security lead |
| Leaked hub credentials | 4 | Review the hub calls of the day | Security lead |
| Stolen workstation | 1 | Remove the refresh token | On-call engineer |
| Stolen workstation | 2 | Lock the user | On-call engineer |
| Stolen workstation | 3 | Review the audit trail | Security lead |
| Stolen workstation | 4 | Restore access after a new password | Security lead |
| Exposed tracking links | 1 | Rotate the link key | On-call engineer |
| Exposed tracking links | 2 | Send a new link | On-call engineer |
| Exposed tracking links | 3 | Notify the customers | Security lead |
| Exposed tracking links | 4 | Record the incident | Security lead |
| Suspicious export | 1 | Suspend the auditor role | On-call engineer |
| Suspicious export | 2 | Review the export | On-call engineer |
| Suspicious export | 3 | Restore or remove the role | Security lead |
| Suspicious export | 4 | Record the incident | Security lead |

#### Security tests

| Test | Interface | Frequency |
|---|---|---|
| Expired token rejected | I-01 | Each build |
| Unknown role rejected | I-01 | Each build |
| Direct service call rejected | I-02 | Each build |
| Hub response field filter | I-03 | Each build |
| Parameterized statements | I-04 | Each build |
| Outbox rights | I-05 | Each release |
| Provider credentials | I-06 | Each release |
| Tracking link signature | I-01 | Each build |
| Rate limit response | I-01 | Each release |
| Audit record per change | I-04 | Each build |
| Dependency scan | All | Each build |
| Penetration test | I-01 | Yearly |
