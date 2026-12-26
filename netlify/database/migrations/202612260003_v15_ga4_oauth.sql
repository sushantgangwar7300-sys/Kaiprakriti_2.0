CREATE TABLE IF NOT EXISTS ga4_oauth_states (
  state text PRIMARY KEY,
  session_digest text NOT NULL,
  account_id text NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  kid text NOT NULL,
  sealed_verifier text NOT NULL,
  expires bigint NOT NULL
);
CREATE TABLE IF NOT EXISTS ga4_connections (
  property_id text PRIMARY KEY,
  kid text NOT NULL,
  sealed text NOT NULL,
  updated bigint NOT NULL
);
INSERT INTO migrations VALUES (3) ON CONFLICT DO NOTHING;
