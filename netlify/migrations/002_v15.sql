ALTER TABLE outbox ADD COLUMN IF NOT EXISTS recipient_slot text NOT NULL DEFAULT '';
ALTER TABLE outbox ADD COLUMN IF NOT EXISTS idempotency_key text;
ALTER TABLE outbox ADD COLUMN IF NOT EXISTS locked_until bigint NOT NULL DEFAULT 0;
ALTER TABLE outbox ADD COLUMN IF NOT EXISTS last_error text NOT NULL DEFAULT '';
ALTER TABLE outbox ADD COLUMN IF NOT EXISTS created bigint NOT NULL DEFAULT 0;
ALTER TABLE outbox ADD COLUMN IF NOT EXISTS sent_at bigint;
UPDATE outbox SET idempotency_key = kind || ':' || subject || ':' || id WHERE idempotency_key IS NULL;
ALTER TABLE outbox ALTER COLUMN idempotency_key SET NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS outbox_idempotency_idx ON outbox(idempotency_key);
CREATE INDEX IF NOT EXISTS outbox_claim_idx ON outbox(state, kind, due, locked_until);
CREATE TABLE IF NOT EXISTS mail_dispatches (
  idempotency_key text PRIMARY KEY,
  subject text NOT NULL,
  recipient_slot text NOT NULL,
  sent_at bigint NOT NULL
);
INSERT INTO migrations VALUES (2) ON CONFLICT DO NOTHING;
