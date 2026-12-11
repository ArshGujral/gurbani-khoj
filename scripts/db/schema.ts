/** SQLite schema of the bundled, read-only content database (assets/db/gurbani.db). */
export const SCHEMA = `
CREATE TABLE sources (
  id TEXT PRIMARY KEY,
  name_en TEXT NOT NULL,
  name_pa TEXT NOT NULL,
  sort INTEGER NOT NULL
);

CREATE TABLE labels (
  id INTEGER PRIMARY KEY,
  kind TEXT NOT NULL,
  text TEXT NOT NULL,
  UNIQUE (kind, text)
);

CREATE TABLE lines (
  id INTEGER PRIMARY KEY,
  source TEXT NOT NULL REFERENCES sources(id),
  line_id INTEGER NOT NULL,
  shabad_id TEXT NOT NULL,
  shabad_index INTEGER NOT NULL,
  prev_shabad_id TEXT,
  next_shabad_id TEXT,
  ang INTEGER NOT NULL,
  line_no INTEGER NOT NULL,
  gurmukhi TEXT NOT NULL,
  first_letters TEXT NOT NULL,
  translit TEXT,
  author_id INTEGER REFERENCES labels(id),
  raag_id INTEGER REFERENCES labels(id),
  section_id INTEGER REFERENCES labels(id),
  bani_id INTEGER REFERENCES labels(id),
  sub_topic_id INTEGER REFERENCES labels(id),
  vaar_no INTEGER,
  pauri_no INTEGER,
  kabit_no INTEGER,
  prose_type TEXT,
  en TEXT,
  pa TEXT,        -- ASCII font form, convert with asciiToUnicode
  pa_arth TEXT,   -- ASCII font form
  pa_bhav TEXT,   -- ASCII font form
  faridkot TEXT,  -- ASCII font form
  hi TEXT,
  hi_arth TEXT,
  hi_bhav TEXT
);
CREATE INDEX lines_first_letters ON lines (source, first_letters);
CREATE INDEX lines_shabad ON lines (source, shabad_id, line_id);
CREATE INDEX lines_ang ON lines (source, ang, line_id);
CREATE INDEX lines_raag ON lines (source, raag_id);
CREATE INDEX lines_author ON lines (source, author_id);
CREATE INDEX lines_bani ON lines (source, bani_id);

-- Per-granth summary of raags / writers / banis, so browsing never scans every line.
CREATE TABLE label_counts (
  source TEXT NOT NULL,
  kind TEXT NOT NULL,
  label_id INTEGER NOT NULL REFERENCES labels(id),
  lines INTEGER NOT NULL,
  first_id INTEGER NOT NULL,
  PRIMARY KEY (source, kind, label_id)
) WITHOUT ROWID;

CREATE VIRTUAL TABLE lines_fts USING fts5(
  words, skeleton,
  content = '',
  tokenize = "unicode61 categories 'L* N* M*'"
);

CREATE TABLE kosh (
  word_id INTEGER PRIMARY KEY,
  word TEXT NOT NULL,
  skeleton TEXT NOT NULL,
  roman TEXT,
  data TEXT NOT NULL -- JSON of index fields; Gurmukhi values in ASCII font form
);
CREATE INDEX kosh_word ON kosh (word);
CREATE INDEX kosh_skeleton ON kosh (skeleton);

CREATE TABLE gutka_banis (
  id INTEGER PRIMARY KEY,
  file TEXT NOT NULL,
  name_en TEXT NOT NULL,
  name_pa TEXT NOT NULL,
  nitnem INTEGER NOT NULL,
  sort INTEGER NOT NULL
);

CREATE TABLE gutka_lines (
  bani_id INTEGER NOT NULL REFERENCES gutka_banis(id),
  line_order INTEGER NOT NULL,
  heading INTEGER NOT NULL,
  gurmukhi TEXT NOT NULL,
  PRIMARY KEY (bani_id, line_order)
) WITHOUT ROWID;

CREATE TABLE calendar_events (
  id INTEGER PRIMARY KEY,
  calendar TEXT NOT NULL,
  date TEXT NOT NULL,
  yearly INTEGER NOT NULL,
  summary TEXT NOT NULL,
  description TEXT NOT NULL,
  UNIQUE (calendar, date, summary)
);
CREATE INDEX calendar_date ON calendar_events (date);

CREATE TABLE radio_channels (
  id INTEGER PRIMARY KEY,
  uid INTEGER NOT NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  streams TEXT NOT NULL
);
`;
