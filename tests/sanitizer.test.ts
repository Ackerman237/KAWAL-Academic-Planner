import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cleanWhitespace,
  toAcademicTitleCase,
  sanitizeLecturerName,
  normalizeSemesterName,
} from '../src/domain/sanitizer.ts';

test('cleanWhitespace: removes leading, trailing, and duplicate spaces', () => {
  assert.equal(cleanWhitespace('   struktur   data    '), 'struktur data');
  assert.equal(cleanWhitespace(''), '');
});

test('toAcademicTitleCase: capitalizes standard academic strings', () => {
  assert.equal(toAcademicTitleCase('struktur data & algoritma'), 'Struktur Data & Algoritma');
  assert.equal(toAcademicTitleCase('JARINGAN KOMPUTER'), 'Jaringan Komputer');
});

test('toAcademicTitleCase: preserves known IT acronyms in uppercase', () => {
  assert.equal(
    toAcademicTitleCase('pemrograman berorientasi objek (pbo)'),
    'Pemrograman Berorientasi Objek (PBO)'
  );
  assert.equal(toAcademicTitleCase('desain antarmuka ui/ux'), 'Desain Antarmuka UI/UX');
  assert.equal(toAcademicTitleCase('integrasi rest api & ai'), 'Integrasi REST API & AI');
  assert.equal(
    toAcademicTitleCase('rekayasa perangkat lunak (rpl)'),
    'Rekayasa Perangkat Lunak (RPL)'
  );
});

test('toAcademicTitleCase: preserves Roman numerals in uppercase', () => {
  assert.equal(toAcademicTitleCase('kalkulus ii'), 'Kalkulus II');
  assert.equal(toAcademicTitleCase('fisika dasar i'), 'Fisika Dasar I');
});

test('toAcademicTitleCase: keeps Indonesian connective words lowercase when in the middle', () => {
  assert.equal(toAcademicTitleCase('pengantar ke sistem operasi'), 'Pengantar ke Sistem Operasi');
  assert.equal(
    toAcademicTitleCase('interaksi manusia dan komputer'),
    'Interaksi Manusia dan Komputer'
  );
});

test('sanitizeLecturerName: formats academic titles properly', () => {
  assert.equal(
    sanitizeLecturerName('dr. bambang sutedjo, m.kom.'),
    'Dr. Bambang Sutedjo, M.Kom.'
  );
  assert.equal(
    sanitizeLecturerName('prof. hendra kusuma, ph.d.'),
    'Prof. Hendra Kusuma, Ph.D.'
  );
  assert.equal(sanitizeLecturerName('ahmad fauzi, m.t.'), 'Ahmad Fauzi, M.T.');
});

test('sanitizeLecturerName: handles titles without dots or irregular casing', () => {
  assert.equal(sanitizeLecturerName('ir bambang, s.kom'), 'Ir. Bambang, S.Kom.');
  assert.equal(sanitizeLecturerName('siti aminah'), 'Siti Aminah');
});

test('normalizeSemesterName: normalizes semester names and digits', () => {
  assert.equal(normalizeSemesterName('semester 4'), 'Semester 4');
  assert.equal(normalizeSemesterName('SEMESTER 5'), 'Semester 5');
  assert.equal(normalizeSemesterName('4'), 'Semester 4');
  assert.equal(normalizeSemesterName('ganjil 2026/2027'), 'Ganjil 2026/2027');
});

test('huruf besar yang diketik sendiri tidak diubah', () => {
  assert.equal(toAcademicTitleCase('Pemrograman Web'), 'Pemrograman Web');
  assert.equal(toAcademicTitleCase('pemrograman PHP'), 'Pemrograman PHP');
  assert.equal(toAcademicTitleCase('PEMROGRAMAN MOBILE'), 'Pemrograman Mobile');
  assert.equal(sanitizeLecturerName('H.M. Yusuf, M.Hum.'), 'H.M. Yusuf, M.Hum.');
});
