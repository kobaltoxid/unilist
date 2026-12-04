import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';

// Lists every indexable page in both languages, with links between the two versions.
export const GET: APIRoute = async ({ site }) => {
  const universities = await getCollection('universities');
  const pages = [
    { path: '/' },
    { path: '/programs/' },
    ...universities.map((university) => ({
      path: `/universities/${university.id}/`,
      lastModified: university.data.lastVerified.toISOString().slice(0, 10),
    })),
  ];
  const absolute = (path: string) => new URL(path, site).href;
  const entries = pages.flatMap(({ path, lastModified }) => {
    const versions = { bg: absolute(path), en: absolute(`/en${path}`) };
    const alternates = Object.entries(versions)
      .map(([language, href]) => `<xhtml:link rel="alternate" hreflang="${language}" href="${href}"/>`)
      .join('');
    return Object.values(versions).map((href) =>
      `<url><loc>${href}</loc>${lastModified ? `<lastmod>${lastModified}</lastmod>` : ''}${alternates}</url>`);
  });
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${entries.join('\n')}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml' } });
};
