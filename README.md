# unilist.bg

A directory of Bulgarian universities: programs, admission documents, exams, key dates, and admissions phone numbers with the best hours to call. Information only; no applications are submitted through the site.

## Stack

- **Astro** static site: every page is pre-rendered HTML.
- **Pagefind** builds a client-side search index at build time.
- **Cloudflare D1** stores the catalog. The build reads it, so pages stay static.
- **Cloudflare Workers Static Assets** for hosting. Static requests are free and unlimited, and there's no Worker script, so the free plan's 100k/day request cap doesn't apply.

## Develop

```sh
npm install
npm run dev        # http://localhost:4321 (search needs a build first)
npm run build      # astro build + pagefind index -> dist/
npm run preview    # serve dist/ via wrangler, like production
npm run deploy     # build + wrangler deploy (needs `npx wrangler login` once)
```

`dev` and `build` read the catalog from production D1 and need a signed-in `cf` CLI. See [Catalog database](#catalog-database-d1)
for building from a local copy instead.

## Languages

Bulgarian is the default and lives at the site root (`/`, `/universities/<slug>/`). English mirrors every page under `/en/`.
The header link switches between the two. UI text and formatting live in `src/i18n/`.
The route files choose the language, `src/views/` composes pages, and `src/browser/` handles client-side behavior.

## Catalog database (D1)

The production Cloudflare D1 database `unilist-catalog` is the source of truth for every university, program, deadline and contact.
The Astro build reads it through the content loader in `src/data/catalog-loader.ts`, validates each record against
`src/data/schema.ts` and still outputs static pages. The site Worker does not bind the database, so visitors never query D1.
The database id is in `database/wrangler.jsonc`. Production commands use `cf`, the Cloudflare CLI, which must be signed in.

```sh
npm run db:check             # validate every university in production D1 against the schema
npm run db:pull              # copy production D1 into the local database
CATALOG_DATABASE=local npm run build   # build from the local copy, for example offline
npm run db:migrate           # apply new files in database/migrations/ to production D1
```

The local copy lives in the ignored `database/.wrangler/catalog/` directory. `npm run db:pull` replaces it completely and confirms
that it matches production. Nothing in the repository writes catalog rows to production.

### Changing data

Change rows with SQL, for example `cf d1 query <database-id> --sql "UPDATE admission_deadlines SET ..."`, then run
`npm run db:check` and `npm run build` before deploying. D1 Time Travel can restore the database to any minute of the last 30 days.
Change tables only through a new numbered file in `database/migrations/`, and update `src/data/catalog-database.ts`, which turns
rows into records, in the same change.

A university's `slug` becomes its URL (`/universities/<slug>/`). Conventions for the data:

- Every visible text has a Bulgarian and an English column (`*_bg`, `*_en`).
- `universities.city` is the main location. Add verified branch or teaching-location cities to `university_branch_cities` and their
  bilingual names to `university_branches`. The university filter includes both.
- `programs` holds bachelor, professional bachelor, master, integrated master and doctoral programs. `url` links the program page,
  curriculum, qualification profile or official catalog entry. Leave `program_forms` empty when the study mode is unverified.
- `admission_tracks` holds rules by entry level (`bachelor`, `master`, `doctor`). The bachelor track also covers professional
  bachelor and integrated master admissions after secondary school. Set a track `campaign` when its academic year differs from
  `universities.admission_campaign`. Documents, exams, fees and enrollment documents are rows in `admission_track_items`.
- In `admission_deadlines`, the row with `is_main = 1` is the main application cutoff and is used in the university list. Other rows
  are early rounds, extensions and other cutoffs shown on the university page. Add a bilingual note to identify the intake or
  applicant group and set `source_url` when the cutoff is published on a separate page. The main cutoff projects annually by
  default. Set `project = 0` for one-off calls, or `project = 1` to extrapolate an additional round. The site labels estimates and
  displays the original deadline used to calculate them. Confirmed dates lead in the university list and summary, and the calendar
  export leaves estimates out unless the visitor includes them. Set `time` (`HH:MM`, Europe/Sofia) only when the official notice
  gives a cutoff time. It appears next to confirmed dates and in the calendar entry.
- `contacts` stores when a phone line answers. The usual value is **Mon–Fri 09:00–13:00** with `call_hours_source = 'default'`.
  Use `'official'` when the university publishes its hours, or `'observed'` once you've called and checked.
- `completeness`: `stub` | `partial` | `complete`. Anything below complete shows a notice on the page.
- `last_verified` and `university_sources` are required. Every fact should be traceable to an official URL.

The [NEAA institutional register](https://www.neaa.government.bg/akreditirani-institucii/visshi-uchilischa)
is the roster reference. Records with a refused renewal and no newer verified grant are kept outside the public directory.
