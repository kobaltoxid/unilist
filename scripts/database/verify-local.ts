import { getPlatformProxy } from 'wrangler';
import { join, resolve } from 'node:path';

type QueryResult = { results: Array<Record<string, unknown>> };
type LocalDatabase = {
  prepare(sql: string): { all(): Promise<QueryResult> };
};

const root = resolve(import.meta.dirname, '../..');
const configPath = join(root, 'database', 'wrangler.local.jsonc');
const persistPath = join(root, 'database', '.wrangler', 'catalog', 'v3');

process.env.WRANGLER_LOG_PATH = join(root, 'database', '.wrangler', 'wrangler.log');
process.env.WRANGLER_REGISTRY_PATH = join(root, 'database', '.wrangler', 'registry');

async function printQuery(database: LocalDatabase, sql: string): Promise<void> {
  const result = await database.prepare(sql).all();
  console.log(JSON.stringify(result.results));
}

const platform = await getPlatformProxy<{ UNILIST_DB: LocalDatabase }>({
  configPath,
  persist: { path: persistPath },
  remoteBindings: false,
});

try {
  await printQuery(platform.env.UNILIST_DB, `
    SELECT 'universities' AS check_name, COUNT(*) AS count FROM universities
    UNION ALL SELECT 'programs', COUNT(*) FROM university_program_catalog
    UNION ALL SELECT 'campuses', COUNT(*) FROM university_campus_catalog
  `);
  await printQuery(platform.env.UNILIST_DB, `
    SELECT city, COUNT(DISTINCT university_slug) AS universities
    FROM university_campus_catalog
    GROUP BY city
    ORDER BY city
  `);
  await printQuery(platform.env.UNILIST_DB, `
    SELECT degree, COUNT(*) AS programs
    FROM university_program_catalog
    GROUP BY degree
    ORDER BY degree
  `);
  await printQuery(platform.env.UNILIST_DB, `
    SELECT university_slug, name_bg, degree
    FROM university_program_catalog
    WHERE name_bg LIKE '%Медицина%'
    ORDER BY university_slug, name_bg
    LIMIT 20
  `);
} finally {
  await platform.dispose();
}
