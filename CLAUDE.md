# unilist.bg: project context

Goal: a portal like universityadmissions.se for Bulgaria, but information only (no application submissions).
It covers every Bulgarian university: programs, admission documents, exams, key dates and admissions phone contacts.

## Decisions so far
- Hosting: Cloudflare Workers free plan with Static Assets only (no Worker script). Static requests are free and unlimited.
  Don't add `run_worker_first` or SSR: free-tier Worker requests are capped at 100k/day with 10 ms CPU.
- Stack: Astro (output: static), Pagefind for client-side search (`data-pagefind-body` on university pages only).
- Bulgarian is the default at the site root. English pages live under `/en/` and share the same views.
- Call hours: each contact has `callHours`, defaulting to Mon–Fri 09:00–13:00 Europe/Sofia, because offices
  rarely answer after ~13:00. `source` is "default" | "official" | "observed". The live badge updates in `src/browser/call-hours.ts`.
- Data: the production D1 database `unilist-catalog` is the source of truth. The Astro build reads it through
  src/data/catalog-loader.ts and validates it with src/data/schema.ts; the site Worker never queries D1. Change rows with SQL
  and tables only through database/migrations/. Only enter facts from official university sources; record them in `sources` and set `lastVerified`.
  Never invent phone numbers or documents. Mark gaps with `completeness`.

## Status
- The directory covers the active institutions listed in the NEAA institutional register. The coverage includes
  universities, academies and independent higher education colleges.
- Program lists, contacts and application cutoffs vary in completeness by institution. Each page shows its verification date and sources.
- [README.md](README.md) describes the current schema, official program link fallbacks and deadline estimates.
- Track project progress in the [GitHub roadmap](https://github.com/kobaltoxid/unilist/issues/1).
