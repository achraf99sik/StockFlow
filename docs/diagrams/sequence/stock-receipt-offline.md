```mermaid

sequenceDiagram
    autonumber
    actor Operator
    participant UI as React Application
    participant IDB as IndexedDB / Dexie
    participant Queue as Sync Queue
    participant Sync as Sync Engine
    participant API as NestJS API
    participant DB as PostgreSQL

    Operator->>UI: Record stock movement
    UI->>UI: Generate operation UUID
    UI->>IDB: Save operation and local metadata
    IDB-->>UI: Persisted
    UI-->>Operator: Show pending synchronization

    Note over UI,API: Network unavailable

    UI->>Queue: Enqueue operation
    Queue->>IDB: Persist queue status
    IDB-->>Queue: Saved

    Note over UI,API: Connectivity restored

    Sync->>IDB: Load pending operations
    IDB-->>Sync: Ordered operations
    Sync->>API: POST /sync/operations
    API->>DB: Check operation UUID

    alt Already processed
        DB-->>API: Existing operation result
        API-->>Sync: Return stored result
    else New operation
        API->>DB: Validate and process transaction

        alt Valid operation
            DB->>DB: Update stock and ledger
            DB->>DB: Save operation result
            DB->>DB: Record change feed entry
            DB-->>API: Commit
            API-->>Sync: Accepted
        else Conflict or rejection
            DB-->>API: Validation result
            API-->>Sync: Conflict or rejected
        end
    end

    Sync->>IDB: Update operation status
    IDB-->>Sync: Status persisted
    Sync-->>UI: Synchronization result
    UI-->>Operator: Display operation status

```