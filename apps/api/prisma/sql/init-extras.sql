-- ───────────── Extras Prisma cannot express ─────────────
-- Appended to the init migration. Keep this file in apps/api/prisma/sql/.

CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Quantities and shapes
ALTER TABLE "Organization"
  ADD CONSTRAINT "org_currency_format" CHECK ("defaultCurrency" ~ '^[A-Z]{3}$');

ALTER TABLE "Product"
  ADD CONSTRAINT "product_reorder_level_non_negative"
  CHECK ("reorderLevel" IS NULL OR "reorderLevel" >= 0);

ALTER TABLE "StockLedgerEntry"
  ADD CONSTRAINT "ledger_delta_non_zero" CHECK ("delta" <> 0);

ALTER TABLE "StockMovement"
  ADD CONSTRAINT "movement_not_self_reversal"
    CHECK ("reversalOfId" IS NULL OR "reversalOfId" <> "id"),
  ADD CONSTRAINT "movement_adjustment_needs_reason"
    CHECK ("type" <> 'ADJUSTMENT' OR "reasonCode" IS NOT NULL),
  ADD CONSTRAINT "movement_count_needs_session"
    CHECK ("type" <> 'COUNT_ADJUSTMENT' OR "inventorySessionId" IS NOT NULL);

ALTER TABLE "InventoryItem"
  ADD CONSTRAINT "inventory_item_snapshot_non_negative" CHECK ("snapshotQuantity" >= 0);

ALTER TABLE "InventoryCountAttempt"
  ADD CONSTRAINT "count_attempt_non_negative" CHECK ("countedQuantity" >= 0),
  ADD CONSTRAINT "count_attempt_number_positive" CHECK ("attemptNumber" > 0);

-- Partial / functional unique indexes
CREATE UNIQUE INDEX "InventorySession_one_active_per_warehouse"
  ON "InventorySession"("warehouseId") WHERE "status" IN ('DRAFT', 'IN_PROGRESS');

CREATE UNIQUE INDEX "InventoryCountAttempt_one_accepted_per_item"
  ON "InventoryCountAttempt"("inventoryItemId") WHERE "isAccepted";

CREATE UNIQUE INDEX "Invitation_one_pending_per_email"
  ON "Invitation"("organizationId", lower("email"))
  WHERE "acceptedAt" IS NULL AND "revokedAt" IS NULL;

CREATE UNIQUE INDEX "User_email_lower_key" ON "User"(lower("email"));

-- Worker queue
CREATE INDEX "SyncOperation_runnable_idx"
  ON "SyncOperation"("nextRetryAt") WHERE "status" IN ('PENDING', 'RETRY');

-- Product search
CREATE INDEX "Product_name_trgm_idx" ON "Product" USING GIN ("name" gin_trgm_ops);

-- Append-only tables
CREATE OR REPLACE FUNCTION forbid_mutation() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION '% on % is not allowed (append-only)', TG_OP, TG_TABLE_NAME;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "StockLedgerEntry_append_only" BEFORE UPDATE OR DELETE ON "StockLedgerEntry"
  FOR EACH ROW EXECUTE FUNCTION forbid_mutation();
CREATE TRIGGER "StockMovement_append_only" BEFORE UPDATE OR DELETE ON "StockMovement"
  FOR EACH ROW EXECUTE FUNCTION forbid_mutation();
CREATE TRIGGER "AuditLog_append_only" BEFORE UPDATE OR DELETE ON "AuditLog"
  FOR EACH ROW EXECUTE FUNCTION forbid_mutation();
