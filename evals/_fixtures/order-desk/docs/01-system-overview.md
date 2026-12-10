# System Overview

<!-- EXPLORER_HEADER
key_concepts: order capture, order validation, order tracking, key metrics
technologies: React 18, Spring Boot 3.3, PostgreSQL 16
components: web-app, desk-bff, order-service, order-db, outbox-relay
scope: Problem, solution and key metrics of Order Desk
related_adrs: ADR-101, ADR-102
-->

> Order Desk replaces paper order capture with a validated screen and a tracking page. The metrics below size every other section.

<!-- DOC_LANGUAGE_GATE: PASSED (en, 2026-03-02) -->
<!-- PO_SPEC_GATE: PASSED (8.6, 2026-03-02) -->

## 1. Executive Summary <!-- SECTION: Executive Summary -->

Order Desk captures phone orders, validates them against the catalog and the customer's invoices, and shows customers the order status.

**Key Metrics:** <!-- LABEL: Key Metrics -->

| Metric | Value | Source |
|--------|-------|--------|
| Order capture time | 4 minutes per order | [PO Spec](../PRODUCT_OWNER_SPEC.md) UC-01 |
| Peak demand, UC-01 Capture an order | 240 rps | [Scalability](08-scalability-and-performance.md) |
| Status propagation to the tracking page | 5 s | [PO Spec](../PRODUCT_OWNER_SPEC.md) UC-03 |
| Orders with errors | 1% | [PO Spec](../PRODUCT_OWNER_SPEC.md) Section 8 |

**Business Value:** <!-- LABEL: Business Value -->

- Order capture falls from 12 minutes to 4 minutes.
- Status calls fall from 400 to 200 per week.

## 2. System Overview <!-- SECTION: System Overview -->

### Problem Statement <!-- LABEL: Problem Statement -->

Clerks write phone orders on paper and retype them. Each order takes 12 minutes and 6% carry errors. Customers call the branch to learn the order status.

### Solution <!-- LABEL: Solution -->

`Web App` gives clerks a capture screen and customers a tracking page. `Order Service` validates each order and stores it in `Order DB`. `Outbox Relay` sends the confirmation message.

### Use Cases <!-- LABEL: Use Cases -->

| Use Case | Actor | Flow |
|----------|-------|------|
| UC-01 Capture an order | Clerk | Flow 1 |
| UC-02 Validate an order | Clerk | Flow 1 |
| UC-03 Track an order | Customer | Flow 2 |
| UC-04 Cancel an order | Supervisor | Flow 3 |
| UC-05 Dispatch and deliver an order | Warehouse clerk | Flow 3 |
