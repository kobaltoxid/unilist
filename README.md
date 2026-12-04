# unilist.bg

A directory of Bulgarian universities: programs, admission documents, exams, key dates, and admissions phone numbers with the best hours to call. Information only; no applications are submitted through the site.

## Stack

- **Astro** static site: every page is pre-rendered HTML.
- **Pagefind** builds a client-side search index at build time.
- **Cloudflare Workers Static Assets** for hosting. Static requests are free and unlimited, and there's no Worker script, so the free plan's 100k/day request cap doesn't apply.

## Develop

```sh
npm install
npm run dev        # http://localhost:4321 (search needs a build first)
npm run build      # astro build + pagefind index -> dist/
npm run preview    # serve dist/ via wrangler, like production
npm run deploy     # build + wrangler deploy (needs `npx wrangler login` once)
```

## Languages

Bulgarian is the default and lives at the site root (`/`, `/universities/<slug>/`). English mirrors every page under `/en/`.
The header link switches between the two. UI text and formatting live in `src/i18n/`.
The route files choose the language, `src/views/` composes pages, and `src/browser/` handles client-side behavior.

## Adding or updating a university

Each university is one JSON file in `src/data/universities/<slug>.json`. The file name becomes the URL (`/universities/<slug>/`).
The schema is in `src/data/schema.ts`. Check files without a full build:

```sh
node scripts/validate-data.ts                                   # every file
node scripts/validate-data.ts src/data/universities/tu-sofia.json
```

Key fields:

- Every visible text is `{ "bg": "...", "en": "..." }`.
- `city` gives the main location. Add the cities of verified branches or teaching locations to `branchCities` and their
  bilingual names to `branches`. The university filter includes both.
- `programs[]`: bachelor, professional bachelor, master, integrated master and doctoral programs. `url` links the program page,
  curriculum, qualification profile or official catalog entry. Use an empty `forms` array when the study mode is unverified.
- `admission.bachelor | master | doctor` holds rules by entry level. The bachelor track also covers professional bachelor and
  integrated master admissions after secondary school. Use a track-level `campaign` when its academic year differs from the university's campaign.
- `deadline.date` is the main application cutoff and is used in the university list. Use `additionalDeadlines[].date` for early rounds,
  extensions and other cutoffs shown on the university page. Add a bilingual note to identify the relevant
  intake or applicant group and set `sourceUrl` when the cutoff is published on a separate page. The main cutoff projects annually
  by default. Use `project: false` for one-off calls, or `project: true` to extrapolate an additional round. The site labels estimates
  and displays the original deadline used to calculate them. Confirmed dates lead in the university list and summary, and the
  calendar export leaves estimates out unless the visitor includes them. Set `time` (`HH:MM`, Europe/Sofia) only when the
  official notice gives a cutoff time. It appears next to confirmed dates and in the calendar entry.
- `contacts[].callHours`: when a phone line answers. If omitted, it defaults to **Mon–Fri 09:00–13:00** with `source: "default"`.
  Set `source` to `"official"` when the university publishes its hours, or `"observed"` once you've called and checked.
- `completeness`: `stub` | `partial` | `complete`. Anything below complete shows a notice on the page.
- `lastVerified` and `sources`: required. Every fact should be traceable to an official URL.

The [NEAA institutional register](https://www.neaa.government.bg/akreditirani-institucii/visshi-uchilischa)
is the roster reference. Records with a refused renewal and no newer verified grant are kept outside the public directory.

## Catalog database (D1)

The university JSON files stay the source of truth, and the Astro build reads them directly. The `unilist-catalog` D1 database
holds the same catalog in relational tables (universities, programs, admission tracks, deadlines, contacts and sources), so it can be
queried with SQL. The views `university_program_catalog` and `university_campus_catalog` give a flat list of programs and teaching locations.
The site Worker does not bind the database and stays static.

```sh
npm run db:sync              # local D1 under the ignored database/.wrangler/catalog/
npm run db:sync:production   # production D1, needs `cf` (the Cloudflare CLI) to be signed in
```

Each sync applies the numbered migrations in `database/migrations/`, replaces all catalog rows from the JSON files, and then
rebuilds every university from D1 and fails when any record differs from its JSON file. `npm run deploy` runs the production sync
after the site is deployed. During a production sync, readers can briefly see a partly loaded catalog, because the rows are sent
in several batches. Change the schema only through a new migration file, and update `scripts/database/catalog.ts` with it.
