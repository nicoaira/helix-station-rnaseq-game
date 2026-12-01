-- At most one outstanding Director instruction per student. No player coordinates or jump history.
CREATE TABLE IF NOT EXISTS checkpoint_jumps (
  account TEXT PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
  id TEXT NOT NULL,
  checkpoint TEXT NOT NULL
);
