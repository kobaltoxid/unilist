import { z } from 'astro/zod';
import { cityKeys } from './cities.ts';

export const text = z.object({ bg: z.string().min(1), en: z.string().min(1) });
export type Text = z.infer<typeof text>;

const isoDate = z.iso.date();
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
  label: text,
  phones: z.array(z.string()).default([]),
  email: z.string().email().optional(),
  room: text.optional(),
  callHours,
});

export const degrees = ['bachelor', 'professional-bachelor', 'master', 'master-after-secondary', 'doctor'] as const;

const program = z.object({
  name: text,
  faculty: text.optional(),
  degree: z.enum(degrees),
  language: z.string().regex(/^[a-z]{2}$/, 'Use an ISO 639-1 code such as bg or en').default('bg'),
  forms: z.array(z.enum(['full-time', 'part-time', 'distance'])).default(['full-time']),
  years: z.number().positive().optional(),
  exams: z.array(text).default([]),
  notes: text.optional(),
  // Official page for this program, or its curriculum or qualification profile when no page exists.
  url: z.string().url().optional(),
});

const deadline = z.object({
  date: isoDate,
  // Official cutoff time in Europe/Sofia, when the university publishes one.
  time: time.optional(),
  label: text.optional(),
  note: text.optional(),
  sourceUrl: z.url().optional(),
  project: z.boolean().optional(),
});

const admissionTrack = z.object({
  campaign: z.string().optional(),
  url: z.string().url().optional(),
  programsUrl: z.string().url().optional(),
  deadline: deadline.optional(),
  additionalDeadlines: z.array(deadline).optional(),
  keyDates: z.array(z.object({ label: text, date: z.union([z.string(), text]) })).default([]),
  documents: z.array(text).default([]),
  exams: z.array(text).default([]),
  scoring: text.optional(),
  fees: z.array(text).default([]),
  enrollmentDocuments: z.array(text).default([]),
  notes: text.optional(),
});

export const university = z.object({
  name: z.string(),
  nameEn: z.string(),
  shortName: z.string().optional(),
  shortNameEn: z.string().optional(),
  type: z.enum(['public', 'private']),
  city: z.enum(cityKeys),
  // Cities named explicitly as university branches or teaching locations.
  branchCities: z.array(z.enum(cityKeys)).default([]),
  branches: z.array(text).default([]),
  address: text.optional(),
  website: z.string().url(),
  admissionsUrl: z.string().url().optional(),
  applyOnlineUrl: z.string().url().optional(),
  contacts: z.array(contact).default([]),
  admission: z
    .object({
      campaign: z.string(), // e.g. "2026/2027"
      bachelor: admissionTrack.optional(),
      master: admissionTrack.optional(),
      doctor: admissionTrack.optional(),
    })
    .optional(),
  programs: z.array(program).default([]),
  // Data quality bookkeeping, shown on the page so students know how fresh it is.
  completeness: z.enum(['complete', 'partial', 'stub']).default('stub'),
  lastVerified: z.coerce.date(),
  sources: z.array(z.string().url()).min(1),
});

export type University = z.infer<typeof university>;
export type AdmissionTrack = z.infer<typeof admissionTrack>;
