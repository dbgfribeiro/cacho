-- The key of a person's iPhone widget. It only reads what the widget shows. One for each person, so a new one replaces the last.
CREATE TABLE widget_keys (
  user_id INTEGER PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
  key_hash TEXT NOT NULL UNIQUE,
  created_at INTEGER NOT NULL
);
