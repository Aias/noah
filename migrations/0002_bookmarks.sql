CREATE TABLE bookmarks (
  user_id TEXT NOT NULL REFERENCES user (id) ON DELETE CASCADE,
  headword TEXT NOT NULL,
  PRIMARY KEY (user_id, headword)
) WITHOUT ROWID;
