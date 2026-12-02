ALTER TABLE "whatsapp_accounts" ADD COLUMN "last_checked_at" TIMESTAMP(3);

CREATE UNIQUE INDEX "messages_provider_message_id_key" ON "messages"("provider_message_id");

CREATE TABLE "meta_webhook_receipts" (
    "id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "dedupe_key" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "meta_webhook_receipts_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "meta_webhook_receipts_dedupe_key_key" ON "meta_webhook_receipts"("dedupe_key");

CREATE INDEX "meta_webhook_receipts_organization_id_created_at_idx" ON "meta_webhook_receipts"("organization_id", "created_at");

ALTER TABLE "meta_webhook_receipts" ADD CONSTRAINT "meta_webhook_receipts_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "meta_webhook_receipts" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "meta_webhook_receipts" FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON "meta_webhook_receipts";
CREATE POLICY tenant_isolation ON "meta_webhook_receipts"
  USING (organization_id = public.chatflow_current_org_id())
  WITH CHECK (organization_id = public.chatflow_current_org_id());
