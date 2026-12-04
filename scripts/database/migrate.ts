import { applyMigrations } from '../../src/data/catalog-database.ts';

// Usage: node scripts/database/migrate.ts [--local]
// Applies the numbered files in database/migrations/ to production D1 (or the local copy).
process.stdout.write(applyMigrations(process.argv.includes('--local') ? 'local' : 'remote'));
