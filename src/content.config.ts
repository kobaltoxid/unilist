import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { university } from './data/schema.ts';

/**
 * One JSON file per university in src/data/universities/<slug>.json.
 * The file name becomes the URL slug: /universities/<slug>/
 */
const universities = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/data/universities' }),
  schema: university,
});

export const collections = { universities };
