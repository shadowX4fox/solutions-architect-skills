[Architecture](../../ARCHITECTURE.md) > [Components](README.md) > SMS Relay

# SMS Relay

<!-- EXPLORER_HEADER
key_concepts: message delivery
technologies: REST
component_self: sms-relay
component_type: external-system
scope: SMS Relay system boundary and containers
-->

> SMS Relay delivers text messages to mobile phones.

**C4 Level:** System (L1)
**Type:** External System
**Owner:** Messaging provider
**Containers:** 1 (1 App)

## Description

SMS Relay delivers text messages to mobile phones.

## Containers

| Component | Type | Technology | Internal Name |
|-----------|------|------------|---------------|
| SMS API | API Service | [REST over HTTPS] | |

## System Boundaries

**Owns:** Message delivery
**Depends on:** None
**Consumed by:** Order Desk

## Communication

| From | To | Protocol | Description |
|------|----|----------|-------------|
| Order Desk | SMS Relay | HTTPS/JSON | `Outbox Relay` sends messages to `SMS API` (I-06) |
