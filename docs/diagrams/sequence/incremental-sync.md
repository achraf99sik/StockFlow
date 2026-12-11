```mermaid

sequenceDiagram
    autonumber
    participant Sync as Sync Engine
    participant IDB as IndexedDB
    participant API as NestJS API
    participant Module as Synchronization Module
    participant DB as PostgreSQL

    Sync->>IDB: Read last acknowledged sequence
    IDB-->>Sync: Last sequence = N
    Sync->>API: GET /sync/changes?after=N
    API->>Module: Fetch changes
    Module->>DB: Query organization changes after N
    DB-->>Module: Ordered change records
    Module-->>API: Change batch
    API-->>Sync: Changes and next cursor

    Sync->>IDB: Apply changes transactionally
    IDB-->>Sync: Changes persisted
    Sync->>IDB: Update acknowledged cursor
    IDB-->>Sync: Cursor persisted

```