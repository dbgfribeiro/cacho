-- One row per phone with reminders on. Signing out deletes the session, and the phone goes with it.
CREATE TABLE phones (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  session_hash TEXT NOT NULL REFERENCES sessions (token_hash) ON DELETE CASCADE,
  -- The address and keys that the phone gave for sending it notifications.
  endpoint TEXT NOT NULL UNIQUE,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  -- The address of the app, which tells the push services who is sending.
  origin TEXT NOT NULL,
  time_zone TEXT NOT NULL,
  language TEXT NOT NULL,
  -- In milliseconds. Reminders due before this are not sent.
  created_at INTEGER NOT NULL
);

-- What was sent, to never send the same reminder twice and to check that they arrive on time.
CREATE TABLE reminders (
  id TEXT PRIMARY KEY,
  phone_id INTEGER NOT NULL REFERENCES phones (id) ON DELETE CASCADE,
  snack TEXT NOT NULL,
  -- The moment it was due, in milliseconds.
  due_at INTEGER NOT NULL,
  -- What the push service answered. Empty while sending, and 0 when it could not be reached.
  status INTEGER,
  received_at INTEGER,
  UNIQUE (phone_id, snack, due_at)
);
CREATE INDEX reminders_by_due ON reminders (due_at);
