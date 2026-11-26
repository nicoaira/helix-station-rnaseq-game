CREATE TABLE IF NOT EXISTS helper_quota (
  account TEXT NOT NULL,
  asked_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS helper_quota_time ON helper_quota(asked_at);
CREATE INDEX IF NOT EXISTS helper_quota_account_time ON helper_quota(account, asked_at);
