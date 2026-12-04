import assert from 'node:assert/strict';
import { queryRows, readCatalog, readTarget, rebuildCatalog, type CatalogTables } from './catalog.ts';

// Usage: node scripts/database/verify.ts --local | --remote
// Rebuilds every university from D1 and fails when any record differs from its JSON file.
const target = readTarget();
const tableNames: Array<keyof CatalogTables> = [
  'universities', 'university_branch_cities', 'university_branches', 'university_sources', 'programs', 'program_forms',
  'program_exams', 'admission_tracks', 'admission_track_items', 'admission_key_dates', 'admission_deadlines', 'contacts', 'contact_phones',
];
const tables = Object.fromEntries(tableNames.map((name) => [name, queryRows(target, `SELECT * FROM ${name}`)])) as CatalogTables;

const expected = readCatalog();
const actual = new Map(rebuildCatalog(tables).map(({ slug, record }) => [slug, record]));
assert.deepEqual([...actual.keys()].sort(), expected.map(({ slug }) => slug), 'The D1 universities differ from the JSON files.');
for (const { slug, record } of expected) assert.deepEqual(actual.get(slug), record, `${slug} differs between D1 and its JSON file.`);

console.log(Object.entries(tables).map(([name, rows]) => `${name}: ${rows.length}`).join('\n'));
console.log(`All ${expected.length} universities in ${target.slice(2)} D1 match their JSON files.`);
