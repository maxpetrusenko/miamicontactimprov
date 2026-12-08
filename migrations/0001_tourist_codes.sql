CREATE TABLE IF NOT EXISTS tourist_codes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,      -- normalised (lowercase, gmail dots and +tags removed)
  email_raw TEXT NOT NULL,         -- as typed, lowercase: where the code is sent
  phone TEXT NOT NULL UNIQUE,      -- digits only, US country code stripped
  phone_raw TEXT NOT NULL,
  first_time INTEGER NOT NULL DEFAULT 1,
  source TEXT NOT NULL DEFAULT 'tourist',
  redeemed INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  email_sent_at TEXT,
  redeemed_at TEXT,
  is_test INTEGER NOT NULL DEFAULT 0
);
