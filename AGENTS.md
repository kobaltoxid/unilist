# unilist.bg

Read [CLAUDE.md](CLAUDE.md) for the project's scope and [README.md](README.md) for the current site and data conventions.

- Keep the site static with Astro, Pagefind and Cloudflare Static Assets.
- Keep Bulgarian at the root and English under `/en/`. Share markup between locales in `src/views/`.
- Keep one record per institution in `src/data/universities/`. Use the NEAA register for institutional coverage and official university sources for admission and program data.
- Link to the official program page when available. Use a curriculum, qualification profile or catalog that names the program when needed.
- Record published application cutoffs with the scope of each round. Leave unverified dates, phone numbers and admission requirements empty.
- Run `node scripts/validate-data.ts` and `npm run build` before handing off changes.
