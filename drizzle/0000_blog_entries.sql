CREATE TABLE blog_entries (
  id TEXT PRIMARY KEY NOT NULL,
  target TEXT NOT NULL,
  kind TEXT NOT NULL CHECK(kind IN ('post','comment','note')),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL,
  reply_to TEXT,
  revision INTEGER NOT NULL CHECK(revision >= 1),
  updated_at TEXT NOT NULL
);
