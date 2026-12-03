import { getPlatformProxy } from 'wrangler';
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { university } from '../../src/data/schema.ts';

type PreparedStatement = {
  bind(...values: string[]): PreparedStatement;
};

type RawUniversityRecord = {
  name: string;
  nameEn: string;
  city: string;
  type: string;
  lastVerified: string;
};

type LocalDatabase = {
  prepare(sql: string): PreparedStatement;
  batch(statements: PreparedStatement[]): Promise<unknown[]>;
};

const root = resolve(import.meta.dirname, '../..');
const dataDirectory = join(root, 'src', 'data', 'universities');
const configPath = join(root, 'database', 'wrangler.local.jsonc');
const persistPath = join(root, 'database', '.wrangler', 'catalog', 'v3');
const insertUniversity = `
  INSERT INTO universities (slug, name_bg, name_en, city, type, last_verified, record_json)
  VALUES (?, ?, ?, ?, ?, ?, ?)
  ON CONFLICT(slug) DO UPDATE SET
    name_bg = excluded.name_bg,
    name_en = excluded.name_en,
    city = excluded.city,
    type = excluded.type,
    last_verified = excluded.last_verified,
    record_json = excluded.record_json,
    imported_at = CURRENT_TIMESTAMP
`;

function readUniversityFiles(): Array<[string, RawUniversityRecord, string]> {
  return readdirSync(dataDirectory)
    .filter((file) => file.endsWith('.json'))
    .sort()
    .map((file) => {
      const slug = file.slice(0, -5);
      const recordJson = readFileSync(join(dataDirectory, file), 'utf8');
      const rawRecord = JSON.parse(recordJson) as RawUniversityRecord;
      const result = university.safeParse(rawRecord);
      if (!result.success) {
        throw new Error(`Invalid university data in ${file}: ${result.error.issues[0]?.message ?? 'unknown error'}`);
      }
      return [slug, rawRecord, recordJson];
    });
}

async function seedDatabase(database: LocalDatabase): Promise<void> {
  const statements = readUniversityFiles().map(([slug, university, recordJson]) => database
    .prepare(insertUniversity)
    .bind(slug, university.name, university.nameEn, university.city, university.type, university.lastVerified, recordJson));

  for (let offset = 0; offset < statements.length; offset += 10) {
    await database.batch(statements.slice(offset, offset + 10));
  }
}

process.env.WRANGLER_LOG_PATH = join(root, 'database', '.wrangler', 'wrangler.log');
process.env.WRANGLER_REGISTRY_PATH = join(root, 'database', '.wrangler', 'registry');

const platform = await getPlatformProxy<{ UNILIST_DB: LocalDatabase }>({
  configPath,
  persist: { path: persistPath },
  remoteBindings: false,
});

try {
  await seedDatabase(platform.env.UNILIST_DB);
} finally {
  await platform.dispose();
}
