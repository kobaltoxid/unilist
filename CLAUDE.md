# unilist.bg: project context

Goal: a portal like universityadmissions.se for Bulgaria, but information only (no application submissions).
It covers every Bulgarian university: programs, admission documents, exams, key dates and admissions phone contacts.

## Decisions so far
- Hosting: Cloudflare Workers free plan with Static Assets only (no Worker script). Static requests are free and unlimited.
  Don't add `run_worker_first` or SSR: free-tier Worker requests are capped at 100k/day with 10 ms CPU.
- Stack: Astro (output: static), Pagefind for client-side search (`data-pagefind-body` on university pages only).
- UI language: Bulgarian. An English version may come later.
- Call hours: each contact has `callHours`, defaulting to Mon–Fri 09:00–13:00 Europe/Sofia, because offices
  rarely answer after ~13:00. `source` is "default" | "official" | "observed". The live badge is computed client-side in Base.astro.
- Data: one JSON per university in src/data/universities/, validated by src/content.config.ts.
  Only enter facts from official university sources; record them in `sources` and set `lastVerified`.
  Never invent phone numbers or documents. Mark gaps with `completeness`.

## Status
- ТУ – София: partial (2026/27 admission rules, contacts, 40 bachelor programs).
- СУ: stub (contacts, online application link, 5 FMI programs).
- Next: add the other ~50 Bulgarian universities in batches, starting with the large public ones
  (УНСС, МУ – София, ПУ, ВТУ, ТУ – Варна, ИУ – Варна, Медицински университети, НБУ, АУБ…).
- GitHub: private repo `unilist.bg` (created by the owner with `gh repo create`).
