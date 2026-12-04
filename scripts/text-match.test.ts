import assert from 'node:assert/strict';
import test from 'node:test';
import { matchesSearchQuery } from '../src/lib/text-match.ts';

test('Words with the same root match across endings', () => {
  assert.ok(matchesSearchQuery('Анимационно кино', 'анимация'));
  assert.ok(matchesSearchQuery('Анимация', 'анимационно'));
  assert.ok(matchesSearchQuery('Медицина', 'медицински'));
  assert.ok(matchesSearchQuery('История', 'исторически'));
  assert.ok(matchesSearchQuery('Компютърни науки', 'компютърна'));
});

test('Every query word must match, and partial words still match', () => {
  assert.ok(matchesSearchQuery('Софтуерно инженерство', 'софт инж'));
  assert.ok(!matchesSearchQuery('Софтуерно инженерство', 'софт право'));
});

test('Different programs that share a short start stay apart', () => {
  assert.ok(!matchesSearchQuery('Информатика', 'информационни'));
  assert.ok(!matchesSearchQuery('Физика', 'физиотерапия'));
  assert.ok(!matchesSearchQuery('Електроника', 'електроенергетика'));
});
