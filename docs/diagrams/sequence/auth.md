```mermaid

sequenceDiagram
    autonumber
    actor User
    participant UI as React Application
    participant API as NestJS API
    participant Auth as Authentication Module
    participant DB as PostgreSQL

    User->>UI: Enter email and password
    UI->>API: POST /auth/login
    API->>Auth: Validate credentials
    Auth->>DB: Find user by normalized email
    DB-->>Auth: User record
    Auth->>Auth: Verify password hash

    alt Invalid credentials
        Auth-->>API: Authentication failed
        API-->>UI: 401 Unauthorized
        UI-->>User: Display error
    else Valid credentials
        Auth->>DB: Load organization memberships
        DB-->>Auth: Memberships
        Auth->>Auth: Generate access and refresh tokens
        Auth->>DB: Persist refresh session
        DB-->>Auth: Session created
        Auth-->>API: Tokens and memberships
        API-->>UI: 200 OK
        UI->>UI: Store session securely
        UI-->>User: Display workspace
    end

```