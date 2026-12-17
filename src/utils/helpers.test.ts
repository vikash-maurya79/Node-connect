import test from 'node:test';
import assert from 'node:assert/strict';
import { formatDurationTimer, getInitials, parseCsvTags } from './helpers';

test('formatDurationTimer formats mm:ss and hh:mm:ss cleanly', () => {
  assert.equal(formatDurationTimer(0), '00:00');
  assert.equal(formatDurationTimer(75), '01:15');
  assert.equal(formatDurationTimer(3661), '01:01:01');
});

test('getInitials handles single and multi-word names', () => {
  assert.equal(getInitials('Sarah Chen'), 'SC');
  assert.equal(getInitials('Arjun'), 'AR');
  assert.equal(getInitials(''), 'NC');
});

test('parseCsvTags trims and removes empty tags', () => {
  assert.deepEqual(parseCsvTags(' React, , Node.js , TypeScript '), [
    'React',
    'Node.js',
    'TypeScript',
  ]);
});
