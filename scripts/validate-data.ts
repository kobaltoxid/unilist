import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { university, type University } from '../src/data/schema.ts';

const universityDataDirectory = 'src/data/universities';

function getUniversityFiles(requestedFiles: string[]): string[] {
  if (requestedFiles.length > 0) return requestedFiles;
  return readdirSync(universityDataDirectory)
    .filter((name) => name.endsWith('.json'))
    .map((name) => join(universityDataDirectory, name));
}

function summarizePrograms(programs: University['programs']): string {
  const countsByDegree = new Map<string, number>();
  for (const { degree } of programs) {
    countsByDegree.set(degree, (countsByDegree.get(degree) ?? 0) + 1);
  }
  return [...countsByDegree].map(([degree, count]) => `${degree} ${count}`).join(', ') || 'no programs';
}

function validateUniversityFile(file: string): boolean {
  let data: unknown;
  try {
    data = JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    console.log(`✗ ${file}: ${error instanceof Error ? error.message : String(error)}`);
    return false;
  }

  const result = university.safeParse(data);
  if (result.success) {
    console.log(`✓ ${file}: ${summarizePrograms(result.data.programs)}`);
    return true;
  }

  console.log(`✗ ${file}`);
  for (const issue of result.error.issues.slice(0, 20)) {
    console.log(`   ${issue.path.join('.')}: ${issue.message}`);
  }
  return false;
}

const validationResults = getUniversityFiles(process.argv.slice(2)).map(validateUniversityFile);
process.exitCode = validationResults.every(Boolean) ? 0 : 1;
