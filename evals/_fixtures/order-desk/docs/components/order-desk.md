[Architecture](../../ARCHITECTURE.md) > [Components](README.md) > Order Desk

# Order Desk

<!-- EXPLORER_HEADER
key_concepts: orders and their status
technologies: React 18, Node.js 22, Spring Boot 3.3, PostgreSQL 16, Go 1.23
component_self: order-desk
component_type: internal-system
scope: Order Desk system boundary and containers
-->

> Order Desk captures, validates and tracks phone orders.

**C4 Level:** System (L1)
**Type:** Internal System
**Owner:** Order Desk team
**Containers:** 5 (4 Apps, 1 Store)

## Description

Order Desk captures, validates and tracks phone orders.

## Containers

| Component | Type | Technology | Internal Name |
|-----------|------|------------|---------------|
| [Web App](order-desk/01-web-app.md) | Web Application | [React 18] | |
| [Desk BFF](order-desk/02-desk-bff.md) | API Service | [Node.js 22] | |
| [Order Service](order-desk/03-order-service.md) | API Service | [Spring Boot 3.3] | |
| [Order DB](order-desk/04-order-db.md) | Database | [PostgreSQL 16] | |
| [Outbox Relay](order-desk/05-outbox-relay.md) | Worker/Consumer | [Go 1.23] | |

## System Boundaries

**Owns:** Orders and their status
**Depends on:** Payments Hub, SMS Relay
**Consumed by:** Clerks, customers

## Communication

| From | To | Protocol | Description |
|------|----|----------|-------------|
| Order Desk | Payments Hub | HTTPS/JSON | `Order Service` reads invoices from `Hub API` (I-03) |
| Order Desk | SMS Relay | HTTPS/JSON | `Outbox Relay` sends messages to `SMS API` (I-06) |
