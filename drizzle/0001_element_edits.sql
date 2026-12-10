CREATE TABLE element_edits (
  page TEXT NOT NULL,
  element_id TEXT NOT NULL,
  baseline TEXT NOT NULL,
  changes_json TEXT NOT NULL,
  revision INTEGER NOT NULL CHECK(revision >= 1),
  updated_at TEXT NOT NULL,
  PRIMARY KEY(page, element_id, baseline)
);
