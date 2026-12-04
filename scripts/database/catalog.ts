import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { university as universitySchema, type AdmissionTrack, type University } from '../../src/data/schema.ts';

export const root = resolve(import.meta.dirname, '../..');
export const databaseName = 'unilist-catalog';
const configPath = join(root, 'database', 'wrangler.jsonc');
const localStatePath = join(root, 'database', '.wrangler', 'catalog');
const admissionLevels = ['bachelor', 'master', 'doctor'] as const;
type Level = (typeof admissionLevels)[number];
type Text = { bg: string; en: string };
export type Row = Record<string, string | number | null>;
export type CatalogEntry = { slug: string; record: University };

export function readCatalog(): CatalogEntry[] {
  const directory = join(root, 'src', 'data', 'universities');
  return readdirSync(directory).filter((file) => file.endsWith('.json')).sort().map((file) => {
    const result = universitySchema.safeParse(JSON.parse(readFileSync(join(directory, file), 'utf8')));
    if (!result.success) throw new Error(`Invalid university data in ${file}: ${result.error.issues[0]?.message ?? 'unknown error'}`);
    return { slug: file.slice(0, -'.json'.length), record: result.data };
  });
}

export function readTarget(): '--local' | '--remote' {
  const target = process.argv.find((argument) => argument === '--local' || argument === '--remote');
  if (!target) throw new Error('Pass --local or --remote.');
  return target;
}

// Local runs use Wrangler's simulated D1; remote runs use the Cloudflare CLI (`cf`), which addresses the database by id.
function run(command: string, args: string[]): string {
  return execFileSync(command, args, { cwd: root, encoding: 'utf8', stdio: ['inherit', 'pipe', 'inherit'], maxBuffer: 256 * 1024 * 1024 });
}

function runLocalWrangler(...args: string[]): string {
  return run('npx', ['wrangler', 'd1', ...args, databaseName, '--local', '--persist-to', localStatePath, '--config', configPath]);
}

function readRemoteDatabaseId(): string {
  const id = readFileSync(configPath, 'utf8').match(/"database_id":\s*"([0-9a-f-]{36})"/)?.[1];
  if (!id) throw new Error(`No database_id in ${configPath}.`);
  return id;
}

function parseResults(output: string): Row[] {
  return (JSON.parse(output) as Array<{ results: Row[] }>).flatMap(({ results }) => results);
}

export function applyMigrations(target: '--local' | '--remote'): string {
  if (target === '--local') return runLocalWrangler('migrations', 'apply');
  return run('cf', ['d1', 'migrations', 'apply', readRemoteDatabaseId(), '--dir', join(root, 'database', 'migrations')]);
}

export function queryRows(target: '--local' | '--remote', sql: string): Row[] {
  if (target === '--local') return parseResults(runLocalWrangler('execute', '--json', '--command', sql));
  return parseResults(run('cf', ['d1', 'query', readRemoteDatabaseId(), '--sql', sql]));
}

// D1 rejects SQL text over 100 KB, so remote runs send the statements in smaller batches.
export function executeStatements(target: '--local' | '--remote', statements: string[]): void {
  if (target === '--local') {
    const sqlPath = join(localStatePath, '..', 'catalog-sync.sql');
    mkdirSync(dirname(sqlPath), { recursive: true });
    writeFileSync(sqlPath, `${statements.join('\n')}\n`);
    runLocalWrangler('execute', '--yes', '--file', sqlPath);
    return;
  }
  const id = readRemoteDatabaseId();
  const maximumBatchBytes = 90_000;
  let batch: string[] = [];
  let batchBytes = 0;
  const send = () => {
    if (batch.length) run('cf', ['d1', 'query', id, '--sql', batch.join('\n')]);
    batch = [];
    batchBytes = 0;
  };
  for (const statement of statements) {
    const size = Buffer.byteLength(statement) + 1;
    if (batchBytes + size > maximumBatchBytes) send();
    batch.push(statement);
    batchBytes += size;
  }
  send();
}

function sqlValue(value: string | number | boolean | null | undefined): string {
  if (value === undefined || value === null) return 'NULL';
  if (typeof value === 'boolean') return value ? '1' : '0';
  if (typeof value === 'number') return String(value);
  return `'${value.replaceAll("'", "''")}'`;
}

function insert(table: string, row: Record<string, string | number | boolean | null | undefined>): string {
  return `INSERT INTO ${table} (${Object.keys(row).join(', ')}) VALUES (${Object.values(row).map(sqlValue).join(', ')});`;
}

const bilingual = (prefix: string, text: Text | undefined) => ({ [`${prefix}_bg`]: text?.bg, [`${prefix}_en`]: text?.en });

function trackStatements(slug: string, level: Level, track: AdmissionTrack): string[] {
  const key = { university_slug: slug, level };
  const items = ([['document', track.documents], ['exam', track.exams], ['fee', track.fees], ['enrollment-document', track.enrollmentDocuments]] as const)
    .flatMap(([kind, texts]) => texts.map((text, position) => insert('admission_track_items', { ...key, kind, position, text_bg: text.bg, text_en: text.en })));
  const keyDates = track.keyDates.map(({ label, date }, position) => insert('admission_key_dates', {
    ...key, position, ...bilingual('label', label),
    date_value: typeof date === 'string' ? date : null, ...bilingual('date', typeof date === 'string' ? undefined : date),
  }));
  const deadlines = [track.deadline, ...(track.additionalDeadlines ?? [])].flatMap((deadline, position) => deadline ? [insert('admission_deadlines', {
    ...key, position, is_main: position === 0, date: deadline.date, time: deadline.time,
    ...bilingual('label', deadline.label), ...bilingual('note', deadline.note), source_url: deadline.sourceUrl, project: deadline.project,
  })] : []);
  return [
    insert('admission_tracks', {
      ...key, campaign: track.campaign, url: track.url, programs_url: track.programsUrl,
      ...bilingual('scoring', track.scoring), ...bilingual('notes', track.notes),
    }),
    ...items, ...keyDates, ...deadlines,
  ];
}

// Deletes every university first; the foreign keys cascade the delete to all child tables.
export function buildCatalogStatements(catalog: CatalogEntry[]): string[] {
  let programId = 0;
  let contactId = 0;
  const statements = ['DELETE FROM universities;'];
  for (const { slug, record } of catalog) {
    statements.push(insert('universities', {
      slug, name_bg: record.name, name_en: record.nameEn, short_name_bg: record.shortName, short_name_en: record.shortNameEn,
      type: record.type, city: record.city, ...bilingual('address', record.address), website: record.website,
      admissions_url: record.admissionsUrl, apply_online_url: record.applyOnlineUrl, admission_campaign: record.admission?.campaign,
      completeness: record.completeness, last_verified: record.lastVerified.toISOString().slice(0, 10),
    }));
    record.branchCities.forEach((city, position) => statements.push(insert('university_branch_cities', { university_slug: slug, position, city })));
    record.branches.forEach((branch, position) => statements.push(insert('university_branches', { university_slug: slug, position, ...bilingual('name', branch) })));
    record.sources.forEach((url, position) => statements.push(insert('university_sources', { university_slug: slug, position, url })));
    record.programs.forEach((program, position) => {
      programId += 1;
      statements.push(insert('programs', {
        id: programId, university_slug: slug, position, ...bilingual('name', program.name), ...bilingual('faculty', program.faculty),
        degree: program.degree, language: program.language, years: program.years, ...bilingual('notes', program.notes), url: program.url,
      }));
      program.forms.forEach((form, formPosition) => statements.push(insert('program_forms', { program_id: programId, position: formPosition, form })));
      program.exams.forEach((exam, examPosition) => statements.push(insert('program_exams', { program_id: programId, position: examPosition, ...bilingual('name', exam) })));
    });
    for (const level of admissionLevels) {
      const track = record.admission?.[level];
      if (track) statements.push(...trackStatements(slug, level, track));
    }
    record.contacts.forEach((contact, position) => {
      contactId += 1;
      statements.push(insert('contacts', {
        id: contactId, university_slug: slug, position, ...bilingual('label', contact.label), email: contact.email, ...bilingual('room', contact.room),
        call_days: contact.callHours.days.join(','), call_from: contact.callHours.from, call_to: contact.callHours.to,
        call_hours_source: contact.callHours.source,
      }));
      contact.phones.forEach((phone, phonePosition) => statements.push(insert('contact_phones', { contact_id: contactId, position: phonePosition, phone })));
    });
  }
  return statements;
}

// Builds an object without the keys whose value is null, matching how the schema omits absent optional fields.
function compact<T extends Record<string, unknown>>(value: T): T {
  return Object.fromEntries(Object.entries(value).filter(([, entry]) => entry !== null && entry !== undefined)) as T;
}

function readText(row: Row, prefix: string): Text | undefined {
  const bg = row[`${prefix}_bg`];
  const en = row[`${prefix}_en`];
  return typeof bg === 'string' && typeof en === 'string' ? { bg, en } : undefined;
}

export type CatalogTables = Record<
  'universities' | 'university_branch_cities' | 'university_branches' | 'university_sources' | 'programs' | 'program_forms' |
  'program_exams' | 'admission_tracks' | 'admission_track_items' | 'admission_key_dates' | 'admission_deadlines' | 'contacts' | 'contact_phones',
  Row[]
>;

export function rebuildCatalog(tables: CatalogTables): CatalogEntry[] {
  const bySlug = (rows: Row[], slug: string) => rows.filter((row) => row.university_slug === slug).sort((a, b) => Number(a.position) - Number(b.position));
  const byParent = (rows: Row[], column: string, id: unknown) => rows.filter((row) => row[column] === id).sort((a, b) => Number(a.position) - Number(b.position));
  const texts = (rows: Row[], prefix: string) => rows.map((row) => readText(row, prefix)!);

  return tables.universities.map((row) => {
    const slug = String(row.slug);
    const admission = row.admission_campaign === null ? undefined : {
      campaign: String(row.admission_campaign),
      ...Object.fromEntries(tables.admission_tracks.filter((track) => track.university_slug === slug).map((track) => {
        const ofTrack = (rows: Row[]) => rows.filter((item) => item.university_slug === slug && item.level === track.level)
          .sort((a, b) => Number(a.position) - Number(b.position));
        const items = (kind: string) => texts(ofTrack(tables.admission_track_items).filter((item) => item.kind === kind), 'text');
        const deadlines = ofTrack(tables.admission_deadlines).map((deadline) => ({
          isMain: deadline.is_main === 1,
          value: compact({
            date: deadline.date, time: deadline.time, label: readText(deadline, 'label'), note: readText(deadline, 'note'),
            sourceUrl: deadline.source_url, project: deadline.project === null ? null : deadline.project === 1,
          }),
        }));
        const main = deadlines.find(({ isMain }) => isMain)?.value;
        const additional = deadlines.filter(({ isMain }) => !isMain).map(({ value }) => value);
        return [String(track.level), compact({
          campaign: track.campaign, url: track.url, programsUrl: track.programs_url, deadline: main,
          additionalDeadlines: additional.length ? additional : null,
          keyDates: ofTrack(tables.admission_key_dates).map((keyDate) => ({
            label: readText(keyDate, 'label')!, date: keyDate.date_value ?? readText(keyDate, 'date')!,
          })),
          documents: items('document'), exams: items('exam'), scoring: readText(track, 'scoring'), fees: items('fee'),
          enrollmentDocuments: items('enrollment-document'), notes: readText(track, 'notes'),
        })];
      })),
    };
    const record = compact({
      name: row.name_bg, nameEn: row.name_en, shortName: row.short_name_bg, shortNameEn: row.short_name_en, type: row.type, city: row.city,
      branchCities: bySlug(tables.university_branch_cities, slug).map((city) => city.city),
      branches: texts(bySlug(tables.university_branches, slug), 'name'),
      address: readText(row, 'address'), website: row.website, admissionsUrl: row.admissions_url, applyOnlineUrl: row.apply_online_url,
      contacts: bySlug(tables.contacts, slug).map((contact) => compact({
        label: readText(contact, 'label')!,
        phones: byParent(tables.contact_phones, 'contact_id', contact.id).map((phone) => phone.phone),
        email: contact.email, room: readText(contact, 'room'),
        callHours: {
          days: String(contact.call_days).split(',').filter(Boolean).map(Number), from: contact.call_from, to: contact.call_to,
          source: contact.call_hours_source,
        },
      })),
      admission,
      programs: bySlug(tables.programs, slug).map((program) => compact({
        name: readText(program, 'name')!, faculty: readText(program, 'faculty'), degree: program.degree, language: program.language,
        forms: byParent(tables.program_forms, 'program_id', program.id).map((form) => form.form),
        years: program.years, exams: texts(byParent(tables.program_exams, 'program_id', program.id), 'name'),
        notes: readText(program, 'notes'), url: program.url,
      })),
      completeness: row.completeness, lastVerified: new Date(`${row.last_verified}T00:00:00Z`),
      sources: bySlug(tables.university_sources, slug).map((source) => source.url),
    });
    return { slug, record: record as unknown as University };
  });
}
