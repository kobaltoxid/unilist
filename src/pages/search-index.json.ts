import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { degrees } from '../data/schema';
import { acceptsTextFragment, findSharedProgramUrls } from '../lib/program-link';

// Compact data for the program and university search. Rows are arrays, and links and faculties are stored once.
// university: [id, name, nameEn, shortName, shortNameEn, city, branchCities, type]
// link: [url, jumpsToProgram]  (1 when the page lists several programs and the link should scroll to the right one)
// faculty: [nameBg, nameEn]
// program: [nameBg, nameEn, degreeIndex, universityIndex, linkIndex, facultyIndex]  (-1 when missing)
export const GET: APIRoute = async () => {
  const universities = (await getCollection('universities')).sort((a, b) => a.id.localeCompare(b.id));
  const links: [string, 0 | 1][] = [];
  const linkIndexes = new Map<string, number>();
  const faculties: [string, string][] = [];
  const facultyIndexes = new Map<string, number>();

  const indexOf = <T,>(map: Map<string, number>, list: T[], key: string, value: T) => {
    if (!map.has(key)) { map.set(key, list.length); list.push(value); }
    return map.get(key)!;
  };

  const programs = universities.flatMap(({ data }, universityIndex) => {
    const sharedUrls = findSharedProgramUrls(data.programs);
    return data.programs.map((program) => {
      const url = program.url;
      const jumps = url && sharedUrls.has(url) && acceptsTextFragment(url) ? 1 : 0;
      const linkIndex = url ? indexOf(linkIndexes, links, `${jumps}${url}`, [url, jumps] as [string, 0 | 1]) : -1;
      const facultyIndex = program.faculty
        ? indexOf(facultyIndexes, faculties, `${program.faculty.bg}|${program.faculty.en}`, [program.faculty.bg, program.faculty.en] as [string, string])
        : -1;
      return [program.name.bg, program.name.en, degrees.indexOf(program.degree), universityIndex, linkIndex, facultyIndex];
    });
  });

  const index = {
    degrees,
    universities: universities.map(({ id, data }) => [
      id, data.name, data.nameEn, data.shortName ?? '', data.shortNameEn ?? '', data.city, data.branchCities, data.type,
    ]),
    links,
    faculties,
    programs,
  };
  return new Response(JSON.stringify(index), { headers: { 'Content-Type': 'application/json' } });
};
