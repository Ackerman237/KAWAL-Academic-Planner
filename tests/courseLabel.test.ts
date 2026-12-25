import test from 'node:test';
import assert from 'node:assert/strict';
import { formatCourseLabel } from '../src/domain/courseLabel.ts';

test('formatCourseLabel: dengan kode', () => {
  assert.equal(formatCourseLabel({ code: 'IF2101', name: 'Struktur Data' }), 'IF2101 - Struktur Data');
  assert.equal(formatCourseLabel({ code: 'IF2101', name: 'Struktur Data' }, ' · '), 'IF2101 · Struktur Data');
});

test('formatCourseLabel: tanpa kode tidak memunculkan "undefined" atau tanda hubung', () => {
  assert.equal(formatCourseLabel({ code: undefined, name: 'Struktur Data' }), 'Struktur Data');
  assert.equal(formatCourseLabel({ code: '', name: 'Struktur Data' }), 'Struktur Data');
  assert.equal(formatCourseLabel({ code: '   ', name: 'Struktur Data' }), 'Struktur Data');
});
