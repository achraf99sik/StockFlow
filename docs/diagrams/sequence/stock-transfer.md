```mermaid

sequenceDiagram
    autonumber
    actor Manager
    actor Operator
    participant UI as React Application
    participant API as NestJS API
    participant Inventory as Inventory Module
    participant DB as PostgreSQL

    Manager->>UI: Start warehouse count
    UI->>API: POST /inventory-sessions
    API->>Inventory: Create inventory session
    Inventory->>DB: Begin transaction
    Inventory->>DB: Read current stock balances
    Inventory->>DB: Create session and snapshot items
    Inventory->>DB: Commit transaction
    DB-->>Inventory: Session created
    Inventory-->>API: Session details
    API-->>UI: 201 Created

    Operator->>UI: Enter physical quantities
    UI->>API: POST /inventory-items/{id}/attempts
    API->>Inventory: Record count attempt
    Inventory->>DB: Save count attempt
    DB-->>Inventory: Saved
    Inventory-->>API: Count recorded
    API-->>UI: 201 Created

    Manager->>UI: Review count differences
    UI->>API: GET /inventory-sessions/{id}/differences
    API->>Inventory: Calculate differences
    Inventory->>DB: Read snapshots and accepted counts
    DB-->>Inventory: Count data
    Inventory-->>API: Differences
    API-->>UI: Difference report

    Manager->>UI: Approve adjustments
    UI->>API: POST /inventory-sessions/{id}/approve
    API->>Inventory: Approve count
    Inventory->>DB: Begin transaction
    Inventory->>DB: Validate session and approval permission
    Inventory->>DB: Create adjustment movements
    Inventory->>DB: Update stock balances and ledger
    Inventory->>DB: Mark session completed
    Inventory->>DB: Commit transaction
    DB-->>Inventory: Committed
    Inventory-->>API: Count approved
    API-->>UI: 200 OK
    UI-->>Manager: Display completed count

```