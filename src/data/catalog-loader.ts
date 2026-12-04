import type { Loader } from 'astro/loaders';
import { readCatalog, readCatalogDatabaseSetting } from './catalog-database.ts';

export function d1CatalogLoader(): Loader {
  return {
    name: 'd1-catalog',
    load: async ({ store, parseData, logger }) => {
      const database = readCatalogDatabaseSetting();
      const catalog = readCatalog(database);
      store.clear();
      for (const { slug, record } of catalog) {
        store.set({ id: slug, data: await parseData({ id: slug, data: record }) });
      }
      logger.info(`Loaded ${catalog.length} universities from ${database} D1.`);
    },
  };
}
