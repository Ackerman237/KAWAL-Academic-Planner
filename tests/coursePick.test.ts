import test from 'node:test';
import assert from 'node:assert/strict';
import { pickedCourse } from '../src/domain/coursePick.ts';

const A = { id: 'a' };
const B = { id: 'b' };

test('pickedCourse: tidak menebak di antara beberapa mata kuliah', () => {
  assert.equal(pickedCourse([A, B]), undefined);
  assert.equal(pickedCourse([A, B], 'b'), B);
  assert.equal(pickedCourse([A]), A);
  assert.equal(pickedCourse([]), undefined);
  // Mata kuliah lama yang sudah dihapus tidak diganti diam-diam.
  assert.equal(pickedCourse([A], 'hapus'), undefined);
});
