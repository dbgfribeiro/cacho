-- How many times a person asked for snack ideas on a day, to stay inside the free allowance.
CREATE TABLE idea_requests (
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  day TEXT NOT NULL,
  count INTEGER NOT NULL,
  PRIMARY KEY (user_id, day)
);
