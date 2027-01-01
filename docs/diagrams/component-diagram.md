```mermaid

flowchart TB
    subgraph Client["Client Application - apps/web"]
        direction TB

        subgraph UI["Presentation Layer"]
            React["React Application"]
            Router["React Router"]
            Components["UI Components"]
        end

        subgraph Frontend["Application Layer"]
            AuthUI["Authentication"]
            CatalogUI["Product & Warehouse Management"]
            InventoryUI["Stock Management"]
            CountingUI["Inventory Counting"]
            DashboardUI["Dashboard & Reports"]
            SyncUI["Synchronization Center"]
        end

        subgraph ClientData["Client Data Layer"]
            Query["TanStack Query"]
            Zustand["Zustand Stores"]
            APIClient["API Client"]
        end

        subgraph Offline["Offline Infrastructure"]
            Dexie["Dexie / IndexedDB"]
            Cache["Offline Data Cache"]
            Queue["Operation Queue"]
            SyncEngine["Synchronization Engine"]
            ServiceWorker["Service Worker"]
        end

        React --> Router
        React --> Components
        Router --> Frontend
        Frontend --> Query
        Frontend --> Zustand
        Query --> APIClient
        Frontend --> Dexie
        Dexie --> Cache
        Dexie --> Queue
        Queue --> SyncEngine
        SyncEngine --> APIClient
        ServiceWorker --> Cache
    end

    subgraph Backend["Backend Application - apps/api"]
        direction TB

        subgraph API["API Layer"]
            Controllers["REST Controllers"]
            Guards["Authentication & Authorization Guards"]
            Validation["Request Validation"]
        end

        subgraph Application["Application / Domain Modules"]
            Auth["Identity & Authentication"]
            Organization["Organization Management"]
            RBAC["Roles & Permissions"]
            Products["Product & Category"]
            Warehouses["Warehouse Management"]
            Stock["Stock Management"]
            InventoryCount["Inventory Counting"]
            Synchronization["Offline Synchronization"]
            Reporting["Dashboard & Reporting"]
            Audit["Audit Logging"]
        end

        subgraph Infrastructure["Infrastructure Layer"]
            Prisma["Prisma Service"]
            CacheService["Redis Cache Service"]
            EventPublisher["Domain Event Handling"]
            Observability["Logging & Observability"]
        end

        Controllers --> Guards
        Controllers --> Validation
        Guards --> Auth
        Guards --> RBAC
        Validation --> Application

        Application --> Prisma
        Application --> CacheService
        CacheService -->|"GET / SET / INCR"| Redis[("Redis")]
        Stock --> EventPublisher
        InventoryCount --> EventPublisher
        Synchronization --> EventPublisher
        Application --> Audit
        Controllers --> Observability
    end

    subgraph Database["Persistence Layer"]
        PostgreSQL[("PostgreSQL")]
        Tables["Tenant-scoped relational data"]
        Ledger["Immutable Stock Ledger"]
        SyncData["Sync Operations & Change Feed"]
        AuditData["Audit Records"]

        PostgreSQL --- Tables
        PostgreSQL --- Ledger
        PostgreSQL --- SyncData
        PostgreSQL --- AuditData
    end

    subgraph Contracts["Shared Package - packages/contracts"]
        Schemas["Zod Schemas"]
        DTOs["API Request / Response Types"]
        Enums["Shared Enums"]
    end

    subgraph Deployment["Infrastructure"]
        Docker["Docker Compose"]
        ReverseProxy["Reverse Proxy"]
    end

    APIClient <-->|"HTTPS / REST + JSON"| Controllers
    Prisma -->|"SQL"| PostgreSQL
    Application -.-> Contracts
    APIClient -.-> Contracts
    Docker -.-> Backend
    Docker -.-> Database
    ReverseProxy --> Controllers

```