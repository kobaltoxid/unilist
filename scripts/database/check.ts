import { readCatalog } from '../../src/data/catalog-database.ts';
import { university, type University } from '../../src/data/schema.ts';

// Usage: node scripts/database/check.ts [--local]
// Validates every university in production D1 (or the local copy) against the site schema.
const database = process.argv.includes('--local') ? 'local' : 'remote';

function summarizePrograms(programs: University['programs']): string {
  const countsByDegree = new Map<string, number>();
  for (const { degree } of programs) countsByDegree.set(degree, (countsByDegree.get(degree) ?? 0) + 1);
  return [...countsByDegree].map(([degree, count]) => `${degree} ${count}`).join(', ') || 'no programs';
}

let valid = true;
for (const { slug, record } of readCatalog(database)) {
  const result = university.safeParse(record);
  if (result.success) {
    console.log(`✓ ${slug}: ${summarizePrograms(result.data.programs)}`);
    continue;
  }
  valid = false;
  console.log(`✗ ${slug}`);
  for (const issue of result.error.issues.slice(0, 20)) console.log(`   ${issue.path.join('.')}: ${issue.message}`);
}
process.exitCode = valid ? 0 : 1;
