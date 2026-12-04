# Unilist UX Improvement Plan

This React and Vite preview ports the Open Design handoff for project `413fc4af-096a-4e33-a701-3ec6a97b0583`. It includes the bilingual directory, program search, and institution detail views. Bulgarian opens by default, with English available from the header.

The preview uses the handoff's sample catalog, including illustrative tuition, a subset of programs, and detailed content for Sofia University. Use the existing Astro site for the verified catalog.

## Run locally

Use Node.js 20.19+ on the Node 20 line, or Node.js 22.12+.

```sh
npm ci
npm run dev
```

Open <http://127.0.0.1:5173>.

## Build and preview

```sh
npm run build
npm run preview
```

Open <http://127.0.0.1:4173>.

Verify that the language switch keeps the current view, a keyboard search suggestion opens the corresponding view, and the directory and program filters update their results. On the Sofia University page, check the section shortcuts, tuition tabs, program filter, and calendar download. At widths of 640 px or less, check the bottom navigation and collapsible filters.
