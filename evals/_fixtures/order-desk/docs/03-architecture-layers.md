<!-- ARCHITECTURE_TYPE: MICROSERVICES -->

# Architecture Layers

<!-- EXPLORER_HEADER
key_concepts: four layers, logical view, container view
technologies: React 18, Node.js 22, Spring Boot 3.3, PostgreSQL 16, Go 1.23
components: web-app, desk-bff, order-service, order-db, outbox-relay
scope: Layers of Order Desk and its standard diagrams
related_adrs: ADR-101, ADR-102
-->

> Order Desk has four internal layers and calls two external systems.

## 4. Architecture Layers <!-- SECTION: Architecture Layers -->

### 4.1 Layer table

| Layer | Containers | Inside boundary |
|-------|------------|-----------------|
| **L1 — Channel** | Web App | Yes |
| **L2 — Edge** | Desk BFF | Yes |
| **L3 — Services** | Order Service, Outbox Relay | Yes |
| **L4 — Data** | Order DB | Yes |
| **L5 — Partners** | Hub API, Hub Ledger, SMS API | No |

## Architecture Diagrams

#### Diagram: Logical View (Layers)

```mermaid
flowchart TB
    subgraph CH["Channel"]
        WEB["Web App"]
    end
    subgraph ED["Edge"]
        GW["Desk BFF"]
    end
    subgraph SV["Services"]
        ORD["Order Service"]
        REL["Outbox Relay"]
    end
    subgraph DA["Data"]
        DB[("Order DB")]
    end
    subgraph PA["Partners"]
        HUB["Payments Hub"]
        SMS["SMS Relay"]
    end
    CH --> ED
    ED --> SV
    SV --> DA
    SV --> PA
    classDef zone fill:none,stroke:#64748b,stroke-width:1px
    classDef unit fill:#dbeafe,stroke:#1d4ed8,color:#0f172a
    classDef store fill:#fef3c7,stroke:#b45309,color:#0f172a
    classDef ext fill:#e5e7eb,stroke:#6b7280,color:#0f172a
    class CH,ED,SV,DA,PA zone
    class WEB,GW,ORD,REL unit
    class DB store
    class HUB,SMS ext
```

#### Diagram: C4 Level 1 — System Context

```mermaid
C4Context
    title Order Desk - System Context
    Person(clerk, "Clerk", "Captures phone orders")
    Person(customer, "Customer", "Follows an order")
    System(desk, "Order Desk", "Order capture and tracking")
    System_Ext(hub, "Payments Hub", "Customer invoices")
    System_Ext(sms, "SMS Relay", "Message delivery")
    Rel(clerk, desk, "Captures orders", "HTTPS")
    Rel(customer, desk, "Tracks an order", "HTTPS")
    Rel(desk, hub, "Reads invoices", "HTTPS/JSON")
    Rel(desk, sms, "Sends confirmations", "HTTPS/JSON")
```

#### Diagram: C4 Level 2 — Container

```mermaid
C4Container
    title Order Desk - Containers
    Person(clerk, "Clerk", "Captures phone orders")
    System_Boundary(desk, "Order Desk") {
        Container(web, "Web App", "React 18", "Capture and tracking pages")
        Container(gw, "Desk BFF", "Node.js 22", "Authentication and rate limit")
        Container(ord, "Order Service", "Spring Boot 3.3", "Order rules")
        Container(rel, "Outbox Relay", "Go 1.23", "Message delivery")
        ContainerDb(db, "Order DB", "PostgreSQL 16", "Orders and outbox")
    }
    System_Ext(hub, "Payments Hub", "Customer invoices")
    System_Ext(sms, "SMS Relay", "Message delivery")
    Rel(clerk, web, "Uses", "HTTPS")
    Rel(web, gw, "Calls", "HTTPS/JSON")
    Rel(gw, ord, "Routes", "HTTPS/JSON")
    Rel(ord, db, "Reads and writes", "JDBC")
    Rel(ord, hub, "Reads invoices", "HTTPS/JSON")
    Rel(rel, db, "Reads the outbox", "SQL/TCP")
    Rel(rel, sms, "Sends messages", "HTTPS/JSON")
```

#### Diagram: Detailed View

```mermaid
graph TB
    subgraph CH2["Channel"]
        WEB2["Web App<br/>React 18"]
    end
    subgraph ED2["Edge"]
        GW2["Desk BFF<br/>Node.js 22"]
    end
    subgraph SV2["Services"]
        ORD2["Order Service<br/>Spring Boot 3.3"]
        REL2["Outbox Relay<br/>Go 1.23"]
    end
    subgraph DA2["Data"]
        DB2[("Order DB<br/>PostgreSQL 16")]
    end
    subgraph PA2["Partners"]
        HUB2["Payments Hub"]
        SMS2["SMS Relay"]
    end
    WEB2 -->|HTTPS/JSON| GW2
    GW2 -->|HTTPS/JSON| ORD2
    ORD2 -->|JDBC| DB2
    ORD2 -->|HTTPS/JSON| HUB2
    REL2 -->|SQL/TCP| DB2
    REL2 -->|HTTPS/JSON| SMS2
    classDef zone fill:none,stroke:#64748b,stroke-width:1px
    classDef unit fill:#dbeafe,stroke:#1d4ed8,color:#0f172a
    classDef store fill:#fef3c7,stroke:#b45309,color:#0f172a
    classDef ext fill:#e5e7eb,stroke:#6b7280,color:#0f172a
    class CH2,ED2,SV2,DA2,PA2 zone
    class WEB2,GW2,ORD2,REL2 unit
    class DB2 store
    class HUB2,SMS2 ext
```
