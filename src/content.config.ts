import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/**
 * One JSON file per university in src/data/universities/<slug>.json.
 * The file name becomes the URL slug: /universities/<slug>/
 */

const time = z.string().regex(/^\d{2}:\d{2}$/, 'Use HH:MM (24h)');

// When a phone line actually answers. Defaults to 09:00–13:00 on weekdays,
// because in practice most admissions offices stop picking up after ~13:00.
const callHours = z
  .object({
    days: z.array(z.number().int().min(1).max(7)).default([1, 2, 3, 4, 5]), // ISO weekday, 1 = Monday
    from: time.default('09:00'),
    to: time.default('13:00'),
    // "default" = our 09–13 assumption; "official" = published by the university; "observed" = we called and checked
    source: z.enum(['default', 'official', 'observed']).default('default'),
  })
  .default({ days: [1, 2, 3, 4, 5], from: '09:00', to: '13:00', source: 'default' });

const contact = z.object({
  label: z.string(), // e.g. "Учебен отдел", "Приемна комисия"
  phones: z.array(z.string()).default([]),
  email: z.string().email().optional(),
  room: z.string().optional(),
  callHours,
});

const program = z.object({
  name: z.string(),
  faculty: z.string().optional(),
  degree: z.enum(['bachelor', 'master', 'master-after-secondary', 'professional-bachelor', 'doctor']).default('bachelor'),
  language: z.string().default('български'),
  forms: z.array(z.enum(['full-time', 'part-time', 'distance'])).default(['full-time']),
  exams: z.array(z.string()).default([]),
  notes: z.string().optional(),
});

const universities = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/data/universities' }),
  schema: z.object({
    name: z.string(),
    nameEn: z.string().optional(),
    shortName: z.string().optional(),
    type: z.enum(['public', 'private']),
    city: z.string(),
    branches: z.array(z.string()).default([]),
    address: z.string().optional(),
    website: z.string().url(),
    admissionsUrl: z.string().url().optional(),
    applyOnlineUrl: z.string().url().optional(),
    contacts: z.array(contact).default([]),
    admission: z
      .object({
        campaign: z.string(), // e.g. "2026/2027"
        documents: z.array(z.string()).default([]),
        enrollmentDocuments: z.array(z.string()).default([]),
        exams: z.array(z.string()).default([]),
        keyDates: z.array(z.object({ label: z.string(), date: z.string() })).default([]),
        fees: z.array(z.string()).default([]),
        scoring: z.string().optional(),
      })
      .optional(),
    programs: z.array(program).default([]),
    // Data quality bookkeeping, shown on the page so students know how fresh it is.
    completeness: z.enum(['complete', 'partial', 'stub']).default('stub'),
    lastVerified: z.coerce.date(),
    sources: z.array(z.string().url()).min(1),
  }),
});

export const collections = { universities };
