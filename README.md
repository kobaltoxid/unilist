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

## Adding or updating a university

Each university is one JSON file in `src/data/universities/<slug>.json`. The file name becomes the URL (`/universities/<slug>/`). The schema is in `src/content.config.ts`, and the build fails if a file doesn't match it.

Key fields:

- `contacts[].callHours`: when a phone line answers. If omitted, it defaults to **Mon–Fri 09:00–13:00** with `source: "default"`. Set `source` to `"official"` when the university publishes its hours, or `"observed"` once you've called and checked.
- `completeness`: `stub` | `partial` | `complete`. Anything below complete shows a notice on the page.
- `lastVerified` and `sources`: required. Every fact should be traceable to an official URL.

## Data status

| University | Status | Source |
|---|---|---|
| ТУ – София | partial: 2026/2027 rules, contacts, bachelor programs | Правилник за прием 2026 |
| СУ „Св. Климент Охридски“ | stub: contacts, online application, sample FMI programs | uni-sofia.bg |
