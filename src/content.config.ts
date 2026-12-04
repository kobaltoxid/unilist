import { defineCollection } from 'astro:content';
import { d1CatalogLoader } from './data/catalog-loader.ts';
import { university } from './data/schema.ts';

const universities = defineCollection({
  loader: d1CatalogLoader(),
  schema: university,
});

export const collections = { universities };
