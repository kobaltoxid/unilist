import assert from 'node:assert/strict';
import test from 'node:test';
import { currentDateInSofia, getAdmissionTrackDeadlines, getMainAdmissionDeadlines, resolveApplicationDeadline, selectLeadDeadline } from '../src/lib/deadline.ts';
import { convertSofiaTimeToUtc, createAdmissionsCalendar } from '../src/lib/admissions-calendar.ts';
import type { AdmissionTrack } from '../src/data/schema.ts';

test('A published date stays open on the deadline day in Bulgaria', () => {
  const today = currentDateInSofia(new Date('2027-01-15T21:59:59Z'));
  assert.equal(today, '2027-01-15');
  assert.deepEqual(resolveApplicationDeadline('2027-01-15', today), {
    date: '2027-01-15', estimated: false, past: false,
  });
  assert.equal(currentDateInSofia(new Date('2027-01-15T22:00:00Z')), '2027-01-16');
});

test('Annual estimates use the next calendar occurrence and handle leap days', () => {
  assert.deepEqual(resolveApplicationDeadline('2024-02-29', '2027-02-28'), {
    date: '2027-02-28', estimated: true, past: false,
  });
  assert.deepEqual(resolveApplicationDeadline('2024-02-29', '2027-03-01'), {
    date: '2028-02-29', estimated: true, past: false,
  });
});

test('A one-off application round remains closed after its published date', () => {
  assert.deepEqual(resolveApplicationDeadline('2026-10-30', '2026-12-03', false), {
    date: '2026-10-30', estimated: false, past: true,
  });
});

test('Additional rounds require an explicit choice to extrapolate', () => {
  const track: AdmissionTrack = {
    deadline: { date: '2026-07-01' },
    additionalDeadlines: [{ date: '2026-09-01' }, { date: '2026-11-01', project: true }],
    keyDates: [], documents: [], exams: [], fees: [], enrollmentDocuments: [],
  };
  assert.deepEqual(getAdmissionTrackDeadlines(track).map(({ project }) => project), [true, false, true]);
});

test('University cards use the main cutoff and skip additional rounds', () => {
  const track: AdmissionTrack = {
    deadline: { date: '2026-07-10' },
    additionalDeadlines: [{ date: '2027-02-05', project: false }],
    keyDates: [], documents: [], exams: [], fees: [], enrollmentDocuments: [],
  };
  assert.deepEqual(getMainAdmissionDeadlines({ campaign: '2026/2027', master: track }), [
    { level: 'master', date: '2026-07-10', project: true },
  ]);
  assert.deepEqual(getMainAdmissionDeadlines({
    campaign: '2026/2027', master: { ...track, deadline: undefined },
  }), []);
});

test('A confirmed date leads even when a projection falls earlier', () => {
  const projected = { level: 'master', next: { date: '2027-03-01', estimated: true, past: false } };
  const confirmed = { level: 'bachelor', next: { date: '2027-06-30', estimated: false, past: false } };
  const closed = { level: 'doctor', next: { date: '2026-10-30', estimated: false, past: true } };
  assert.equal(selectLeadDeadline([projected, confirmed, closed]), confirmed);
  assert.equal(selectLeadDeadline([closed, projected]), projected);
  assert.equal(selectLeadDeadline([closed]), undefined);
});

test('Calendar cutoff times are converted from Sofia time to UTC', () => {
  assert.equal(convertSofiaTimeToUtc('2026-07-02', '17:00').toISOString(), '2026-07-02T14:00:00.000Z');
  assert.equal(convertSofiaTimeToUtc('2026-10-31', '17:30').toISOString(), '2026-10-31T15:30:00.000Z');
  const calendar = createAdmissionsCalendar([
    { id: 'timed', date: '2026-07-02', time: '17:00', summary: 'Timed', description: '' },
    { id: 'all-day', date: '2026-07-03', summary: 'All day', description: '' },
  ], new Date('2026-06-01T00:00:00Z'));
  assert.match(calendar, /DTSTART:20260702T140000Z/);
  assert.match(calendar, /DTSTART;VALUE=DATE:20260703/);
});
