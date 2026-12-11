```mermaid

classDiagram
direction LR

class Organization {
  +UUID id
  +String name
  +String slug
  +String timezone
  +String defaultCurrency
  +Boolean allowNegativeStock
  +BigInt nextChangeSequence
}

class User {
  +UUID id
  +String email
  +String passwordHash
  +String firstName
  +String lastName
  +Boolean isActive
}

class OrganizationMember {
  +UUID id
  +UUID organizationId
  +UUID userId
  +MemberStatus status
}

class Role {
  +UUID id
  +String name
  +String description
  +Boolean isSystem
}

class Permission {
  +UUID id
  +String code
  +String description
}

class MemberRole {
  +UUID memberId
  +UUID roleId
}

class RolePermission {
  +UUID roleId
  +UUID permissionId
}

class Invitation {
  +UUID id
  +String email
  +String tokenHash
  +DateTime expiresAt
  +DateTime acceptedAt
}

class RefreshSession {
  +UUID id
  +UUID userId
  +String tokenHash
  +DateTime expiresAt
  +DateTime revokedAt
}

class Category {
  +UUID id
  +String name
  +DateTime deletedAt
}

class Product {
  +UUID id
  +UUID categoryId
  +String sku
  +String name
  +ProductUnit unit
  +Decimal reorderLevel
  +Boolean isActive
  +Int version
}

class ProductBarcode {
  +UUID id
  +UUID productId
  +String barcode
}

class Warehouse {
  +UUID id
  +String code
  +String name
  +DateTime deletedAt
}

class StockBalance {
  +UUID id
  +UUID productId
  +UUID warehouseId
  +Decimal quantity
  +Int version
}

class StockMovement {
  +UUID id
  +UUID createdByMemberId
  +StockMovementType type
  +AdjustmentReason reasonCode
  +String reference
  +String idempotencyKey
  +DateTime occurredAt
  +DateTime createdAt
}

class StockLedgerEntry {
  +UUID id
  +UUID movementId
  +UUID productId
  +UUID warehouseId
  +Decimal delta
  +Decimal balanceAfter
}

class InventorySession {
  +UUID id
  +UUID warehouseId
  +UUID createdByMemberId
  +InventoryStatus status
  +DateTime startedAt
  +DateTime completedAt
}

class InventoryItem {
  +UUID id
  +UUID sessionId
  +UUID productId
  +Decimal snapshotQuantity
}

class InventoryCountAttempt {
  +UUID id
  +UUID inventoryItemId
  +UUID countedByMemberId
  +Int attemptNumber
  +Decimal countedQuantity
  +DateTime countedAt
}

class Device {
  +UUID id
  +UUID memberId
  +String name
  +String platform
  +DateTime lastSyncAt
  +DateTime revokedAt
}

class SyncOperation {
  +UUID id
  +UUID deviceId
  +UUID operationId
  +SyncOperationType operationType
  +SyncEntityType entityType
  +UUID entityId
  +SyncStatus status
  +Int attempts
  +Json payload
}

class SyncChange {
  +UUID id
  +BigInt sequence
  +SyncEntityType entityType
  +UUID entityId
  +ChangeType changeType
  +Json payload
}

class AuditLog {
  +UUID id
  +UUID memberId
  +String action
  +String entityType
  +UUID entityId
  +Json before
  +Json after
  +DateTime createdAt
}

Organization "1" --> "*" OrganizationMember : memberships
User "1" --> "*" OrganizationMember : belongs to
Organization "1" --> "*" Role : defines
Organization "1" --> "*" Category : owns
Organization "1" --> "*" Product : owns
Organization "1" --> "*" Warehouse : owns
Organization "1" --> "*" StockMovement : owns
Organization "1" --> "*" InventorySession : owns
Organization "1" --> "*" Device : owns
Organization "1" --> "*" SyncOperation : owns
Organization "1" --> "*" SyncChange : records

OrganizationMember "1" --> "*" MemberRole
Role "1" --> "*" MemberRole
Role "1" --> "*" RolePermission
Permission "1" --> "*" RolePermission

OrganizationMember "1" --> "*" Invitation : sends
OrganizationMember "1" --> "*" StockMovement : creates
OrganizationMember "1" --> "*" InventorySession : creates
OrganizationMember "1" --> "*" InventoryCountAttempt : counts
OrganizationMember "1" --> "*" Device : registers
OrganizationMember "1" --> "*" AuditLog : generates

User "1" --> "*" RefreshSession : authenticates

Category "1" --> "*" Product : categorizes
Product "1" --> "*" ProductBarcode : has
Product "1" --> "*" StockBalance : has balances
Warehouse "1" --> "*" StockBalance : stores

StockMovement "1" --> "*" StockLedgerEntry : contains
Product "1" --> "*" StockLedgerEntry : tracked by
Warehouse "1" --> "*" StockLedgerEntry : records

Warehouse "1" --> "*" InventorySession : counted in
InventorySession "1" --> "*" InventoryItem : contains
Product "1" --> "*" InventoryItem : counted
InventoryItem "1" --> "*" InventoryCountAttempt : attempts

Device "1" --> "*" SyncOperation : submits
StockMovement "0..1" --> "0..1" StockMovement : reversalOf
InventorySession "0..1" --> "*" StockMovement : generates

note for StockBalance "Unique per organization, product and warehouse. Quantity cannot be negative."
note for StockLedgerEntry "Immutable entries. Transfers create an outgoing and incoming entry."
note for SyncOperation "operationId is unique per organization. Processing must be idempotent."
note for SyncChange "Sequence is monotonic per organization and supports incremental synchronization."

```