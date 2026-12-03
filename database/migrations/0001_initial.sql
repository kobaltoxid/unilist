CREATE TABLE IF NOT EXISTS universities (
  slug TEXT PRIMARY KEY NOT NULL,
  name_bg TEXT NOT NULL,
  name_en TEXT NOT NULL,
  city TEXT NOT NULL,
  type TEXT NOT NULL,
  last_verified TEXT NOT NULL,
  record_json TEXT NOT NULL CHECK (json_valid(record_json)),
  imported_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_universities_city ON universities(city);

CREATE VIEW IF NOT EXISTS university_program_catalog AS
SELECT
  u.slug AS university_slug,
  u.name_bg AS university_name_bg,
  u.name_en AS university_name_en,
  CAST(program.key AS INTEGER) AS program_index,
  json_extract(program.value, '$.name.bg') AS name_bg,
  json_extract(program.value, '$.name.en') AS name_en,
  json_extract(program.value, '$.degree') AS degree,
  COALESCE(json_extract(program.value, '$.language'), 'bg') AS language,
  json_extract(program.value, '$.faculty.bg') AS faculty_bg,
  json_extract(program.value, '$.faculty.en') AS faculty_en,
  json(program.value) AS program_json
FROM universities AS u
JOIN json_each(u.record_json, '$.programs') AS program;

CREATE VIEW IF NOT EXISTS university_campus_catalog AS
SELECT
  u.slug AS university_slug,
  u.city,
  'main' AS campus_kind,
  u.name_bg,
  u.name_en,
  u.type
FROM universities AS u
UNION ALL
SELECT
  u.slug AS university_slug,
  branch.value AS city,
  'branch' AS campus_kind,
  u.name_bg,
  u.name_en,
  u.type
FROM universities AS u
JOIN json_each(u.record_json, '$.branchCities') AS branch;
