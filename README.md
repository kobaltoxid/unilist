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

## Local catalog database

The local Cloudflare D1 database stores the bilingual university records and exposes SQL views for programs and teaching locations.
Wrangler applies the numbered SQL files in `database/migrations/` in order and records the migrations it has applied.
The Astro build continues to read the university JSON files.

```sh
npx wrangler d1 migrations apply unilist-local --local --config database/wrangler.local.jsonc --persist-to database/.wrangler/catalog
node scripts/database/seed-local.ts
node scripts/database/verify-local.ts
```

Run the seed again after editing the JSON catalog. It updates records by university slug, and the views reflect those updates.
The local database lives under the ignored `database/.wrangler/catalog/` directory.
