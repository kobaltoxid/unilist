import assert from 'node:assert/strict';
import { applyMigrations, readCatalog, replaceLocalCatalog } from '../../src/data/catalog-database.ts';

// Usage: node scripts/database/pull.ts
// Copies production D1 into the local database, so `CATALOG_DATABASE=local` builds work offline.
const production = readCatalog('remote');
applyMigrations('local');
replaceLocalCatalog(production);
assert.deepEqual(readCatalog('local'), production, 'The local copy differs from production D1.');
console.log(`Copied ${production.length} universities from production D1 to the local database.`);
