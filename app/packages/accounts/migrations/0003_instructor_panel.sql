-- Instructor panel (ADR-0025). New tables only, so this file can be applied again safely.
-- Grants only widen access; nothing here changes or deletes existing class data.

-- Rooms unlocked beyond the act grant: account is an accounts.id, or '*' for every student.
CREATE TABLE IF NOT EXISTS room_grants (
  account TEXT NOT NULL,
  room TEXT NOT NULL,
  PRIMARY KEY (account, room)
);

-- The act granted to the whole class, including students who sign in later (one row).
CREATE TABLE IF NOT EXISTS class_access (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  maxAct INTEGER NOT NULL
);

-- When the server last accepted each account's save (Unix seconds).
CREATE TABLE IF NOT EXISTS save_times (
  account TEXT PRIMARY KEY,
  saved INTEGER NOT NULL
);
