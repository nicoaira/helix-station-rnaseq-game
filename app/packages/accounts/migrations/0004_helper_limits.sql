-- K-mer's question limits set from the instructor panel (ADR-0027). A new table only, so this file can be applied
-- again safely. Without a row the deployment's defaults apply (HELPER_MAX_PER_STUDENT_PER_HOUR, HELPER_MAX_PER_DAY).
CREATE TABLE IF NOT EXISTS helper_limits (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  per_hour INTEGER NOT NULL,
  per_day INTEGER NOT NULL
);
