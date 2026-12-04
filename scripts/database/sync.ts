import { applyMigrations, buildCatalogStatements, executeStatements, readCatalog, readTarget } from './catalog.ts';

// Usage: node scripts/database/sync.ts --local | --remote
const target = readTarget();
const catalog = readCatalog();
process.stdout.write(applyMigrations(target));
executeStatements(target, buildCatalogStatements(catalog));
console.log(`Synced ${catalog.length} universities to ${target.slice(2)} D1.`);
