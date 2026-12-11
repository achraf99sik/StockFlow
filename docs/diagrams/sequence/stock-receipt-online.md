```mermaid

sequenceDiagram
    autonumber
    actor Operator
    participant UI as React Application
    participant API as NestJS API
    participant Guard as Auth & RBAC
    participant Stock as Stock Module
    participant Prisma as Prisma Service
    participant DB as PostgreSQL

    Operator->>UI: Submit stock receipt
    UI->>UI: Generate operation UUID
    UI->>API: POST /stock/movements
    API->>Guard: Validate token and permission
    Guard->>Guard: Verify organization membership
    Guard-->>API: Authorized

    API->>Stock: Create receipt
    Stock->>Prisma: Begin transaction
    Prisma->>DB: Check idempotency key
    DB-->>Prisma: No existing movement
    Prisma->>DB: Validate product and warehouse
    DB-->>Prisma: Valid records
    Prisma->>DB: Lock or atomically update stock balance
    DB->>DB: Increase quantity
    DB->>DB: Insert movement header
    DB->>DB: Insert ledger entry
    DB->>DB: Insert synchronization change
    Prisma->>DB: Commit transaction
    DB-->>Prisma: Committed

    Prisma-->>Stock: Receipt created
    Stock-->>API: Movement and updated balance
    API-->>UI: 201 Created
    UI->>UI: Update server-state cache
    UI-->>Operator: Display updated stock

```