[Architecture](../../ARCHITECTURE.md) > [Components](README.md) > Payments Hub

# Payments Hub

<!-- EXPLORER_HEADER
key_concepts: invoices
technologies: Oracle 19c
component_self: payments-hub
component_type: external-system
scope: Payments Hub system boundary and containers
-->

> Payments Hub holds the invoices of every customer.

**C4 Level:** System (L1)
**Type:** External System
**Owner:** Billing team
**Containers:** 2 (1 App, 1 Store)

## Description

Payments Hub holds the invoices of every customer.

## Containers

| Component | Type | Technology | Internal Name |
|-----------|------|------------|---------------|
| Hub API | API Service | [REST over HTTPS] | |
| Hub Ledger | Database | [Oracle 19c] | |

## System Boundaries

**Owns:** Invoices
**Depends on:** None
**Consumed by:** Order Desk

## Communication

| From | To | Protocol | Description |
|------|----|----------|-------------|
| Order Desk | Payments Hub | HTTPS/JSON | `Order Service` reads invoices from `Hub API` (I-03) |
