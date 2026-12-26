CREATE TABLE IF NOT EXISTS accounts (
  id text PRIMARY KEY,
  login text UNIQUE NOT NULL,
  passhash text NOT NULL,
  role text NOT NULL CHECK(role IN ('admin','adviser','editor','student')),
  enabled boolean NOT NULL DEFAULT true
);
CREATE TABLE IF NOT EXISTS sessions (
  token text PRIMARY KEY,
  account text REFERENCES accounts ON DELETE CASCADE,
  expires bigint NOT NULL
);
CREATE TABLE IF NOT EXISTS throttle (
  bucket text PRIMARY KEY,
  hits integer NOT NULL,
  expires bigint NOT NULL
);
CREATE TABLE IF NOT EXISTS leads (
  id text PRIMARY KEY,
  created bigint NOT NULL,
  category text NOT NULL,
  topic text NOT NULL,
  source text NOT NULL,
  consent text NOT NULL,
  stage text NOT NULL DEFAULT 'new',
  kid text NOT NULL,
  sealed text NOT NULL,
  dedup text UNIQUE NOT NULL
);
CREATE INDEX IF NOT EXISTS lead_sort ON leads(created DESC);
CREATE TABLE IF NOT EXISTS history (
  id text PRIMARY KEY,
  happened bigint NOT NULL,
  actor text NOT NULL,
  action text NOT NULL,
  subject text NOT NULL
);
CREATE TABLE IF NOT EXISTS events (
  day text,
  event text,
  total integer NOT NULL DEFAULT 1,
  PRIMARY KEY(day,event)
);
CREATE TABLE IF NOT EXISTS outbox (
  id text PRIMARY KEY,
  kind text NOT NULL,
  subject text NOT NULL,
  state text NOT NULL DEFAULT 'pending',
  attempts integer DEFAULT 0,
  due bigint NOT NULL
);
CREATE INDEX IF NOT EXISTS jobs_due ON outbox(state,due);
CREATE TABLE IF NOT EXISTS courses (
  id text PRIMARY KEY,
  title text NOT NULL,
  state text NOT NULL CHECK(state IN ('draft','review','published')),
  revision int NOT NULL,
  modules jsonb NOT NULL
);
CREATE TABLE IF NOT EXISTS orders (
  id text PRIMARY KEY,
  account text NOT NULL REFERENCES accounts,
  course text NOT NULL REFERENCES courses,
  revision integer NOT NULL,
  state text NOT NULL,
  created bigint NOT NULL,
  UNIQUE(account,course,revision)
);
CREATE TABLE IF NOT EXISTS attempts (
  id text PRIMARY KEY,
  order_id text REFERENCES orders,
  state text NOT NULL,
  request text UNIQUE NOT NULL
);
CREATE TABLE IF NOT EXISTS receipts (
  event text PRIMARY KEY,
  fingerprint text NOT NULL,
  created bigint NOT NULL
);
CREATE TABLE IF NOT EXISTS progress (
  order_id text REFERENCES orders,
  lesson text,
  PRIMARY KEY(order_id,lesson)
);
CREATE TABLE IF NOT EXISTS certificates (
  id text PRIMARY KEY,
  order_id text UNIQUE REFERENCES orders,
  issued bigint NOT NULL
);
CREATE TABLE IF NOT EXISTS migrations (
  version integer PRIMARY KEY
);
INSERT INTO migrations VALUES (1) ON CONFLICT DO NOTHING;
