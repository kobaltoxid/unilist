-- The catalog is a copy of src/data/universities/*.json, so the blob table is dropped and the sync script refills these tables.
DROP VIEW IF EXISTS university_program_catalog;
DROP VIEW IF EXISTS university_campus_catalog;
DROP TABLE IF EXISTS universities;

CREATE TABLE universities (
  slug TEXT PRIMARY KEY NOT NULL,
  name_bg TEXT NOT NULL,
  name_en TEXT NOT NULL,
  short_name_bg TEXT,
  short_name_en TEXT,
  type TEXT NOT NULL CHECK (type IN ('public', 'private')),
  city TEXT NOT NULL,
  address_bg TEXT,
  address_en TEXT,
  website TEXT NOT NULL,
  admissions_url TEXT,
  apply_online_url TEXT,
  admission_campaign TEXT,
  completeness TEXT NOT NULL CHECK (completeness IN ('complete', 'partial', 'stub')),
  last_verified TEXT NOT NULL,
  synced_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_universities_city ON universities(city);

CREATE TABLE university_branch_cities (
  university_slug TEXT NOT NULL REFERENCES universities(slug) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  city TEXT NOT NULL,
  PRIMARY KEY (university_slug, position)
);

CREATE TABLE university_branches (
  university_slug TEXT NOT NULL REFERENCES universities(slug) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  name_bg TEXT NOT NULL,
  name_en TEXT NOT NULL,
  PRIMARY KEY (university_slug, position)
);

CREATE TABLE university_sources (
  university_slug TEXT NOT NULL REFERENCES universities(slug) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  url TEXT NOT NULL,
  PRIMARY KEY (university_slug, position)
);

CREATE TABLE programs (
  id INTEGER PRIMARY KEY,
  university_slug TEXT NOT NULL REFERENCES universities(slug) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  name_bg TEXT NOT NULL,
  name_en TEXT NOT NULL,
  faculty_bg TEXT,
  faculty_en TEXT,
  degree TEXT NOT NULL CHECK (degree IN ('bachelor', 'professional-bachelor', 'master', 'master-after-secondary', 'doctor')),
  language TEXT NOT NULL,
  years REAL,
  notes_bg TEXT,
  notes_en TEXT,
  url TEXT,
  UNIQUE (university_slug, position)
);

CREATE INDEX idx_programs_degree ON programs(degree);
CREATE INDEX idx_programs_name_bg ON programs(name_bg);

CREATE TABLE program_forms (
  program_id INTEGER NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  form TEXT NOT NULL CHECK (form IN ('full-time', 'part-time', 'distance')),
  PRIMARY KEY (program_id, position)
);

CREATE TABLE program_exams (
  program_id INTEGER NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  name_bg TEXT NOT NULL,
  name_en TEXT NOT NULL,
  PRIMARY KEY (program_id, position)
);

CREATE TABLE admission_tracks (
  university_slug TEXT NOT NULL REFERENCES universities(slug) ON DELETE CASCADE,
  level TEXT NOT NULL CHECK (level IN ('bachelor', 'master', 'doctor')),
  campaign TEXT,
  url TEXT,
  programs_url TEXT,
  scoring_bg TEXT,
  scoring_en TEXT,
  notes_bg TEXT,
  notes_en TEXT,
  PRIMARY KEY (university_slug, level)
);

-- Ordered bilingual lists of a track: required documents, exams, fees and enrollment documents.
CREATE TABLE admission_track_items (
  university_slug TEXT NOT NULL,
  level TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('document', 'exam', 'fee', 'enrollment-document')),
  position INTEGER NOT NULL,
  text_bg TEXT NOT NULL,
  text_en TEXT NOT NULL,
  PRIMARY KEY (university_slug, level, kind, position),
  FOREIGN KEY (university_slug, level) REFERENCES admission_tracks(university_slug, level) ON DELETE CASCADE
);

-- A key date is either one plain value or a bilingual text, so exactly one of the two forms is set.
CREATE TABLE admission_key_dates (
  university_slug TEXT NOT NULL,
  level TEXT NOT NULL,
  position INTEGER NOT NULL,
  label_bg TEXT NOT NULL,
  label_en TEXT NOT NULL,
  date_value TEXT,
  date_bg TEXT,
  date_en TEXT,
  PRIMARY KEY (university_slug, level, position),
  FOREIGN KEY (university_slug, level) REFERENCES admission_tracks(university_slug, level) ON DELETE CASCADE,
  CHECK ((date_value IS NOT NULL) <> (date_bg IS NOT NULL AND date_en IS NOT NULL))
);

-- Position 0 with is_main = 1 is the track's main deadline; the other rows are additional deadlines in order.
CREATE TABLE admission_deadlines (
  university_slug TEXT NOT NULL,
  level TEXT NOT NULL,
  position INTEGER NOT NULL,
  is_main INTEGER NOT NULL CHECK (is_main IN (0, 1)),
  date TEXT NOT NULL,
  time TEXT,
  label_bg TEXT,
  label_en TEXT,
  note_bg TEXT,
  note_en TEXT,
  source_url TEXT,
  project INTEGER CHECK (project IN (0, 1)),
  PRIMARY KEY (university_slug, level, position),
  FOREIGN KEY (university_slug, level) REFERENCES admission_tracks(university_slug, level) ON DELETE CASCADE
);

CREATE INDEX idx_admission_deadlines_date ON admission_deadlines(date);

CREATE TABLE contacts (
  id INTEGER PRIMARY KEY,
  university_slug TEXT NOT NULL REFERENCES universities(slug) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  label_bg TEXT NOT NULL,
  label_en TEXT NOT NULL,
  email TEXT,
  room_bg TEXT,
  room_en TEXT,
  call_days TEXT NOT NULL,
  call_from TEXT NOT NULL,
  call_to TEXT NOT NULL,
  call_hours_source TEXT NOT NULL CHECK (call_hours_source IN ('default', 'official', 'observed')),
  UNIQUE (university_slug, position)
);

CREATE TABLE contact_phones (
  contact_id INTEGER NOT NULL REFERENCES contacts(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  phone TEXT NOT NULL,
  PRIMARY KEY (contact_id, position)
);

CREATE VIEW university_program_catalog AS
SELECT
  u.slug AS university_slug,
  u.name_bg AS university_name_bg,
  u.name_en AS university_name_en,
  p.position AS program_index,
  p.name_bg,
  p.name_en,
  p.degree,
  p.language,
  p.faculty_bg,
  p.faculty_en
FROM programs AS p
JOIN universities AS u ON u.slug = p.university_slug;

CREATE VIEW university_campus_catalog AS
SELECT u.slug AS university_slug, u.city, 'main' AS campus_kind, u.name_bg, u.name_en, u.type
FROM universities AS u
UNION ALL
SELECT u.slug, b.city, 'branch', u.name_bg, u.name_en, u.type
FROM university_branch_cities AS b
JOIN universities AS u ON u.slug = b.university_slug;
