import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isTaskFormDirty, validatePassword } from '../../src/domain/validation.ts';

test('isTaskFormDirty: returns false for empty default form', () => {
  const emptyForm = {
    title: '',
    notes: '',
    selectedCourseIndex: 0,
    priority: 1,
    allDay: false,
  };
  assert.equal(isTaskFormDirty(emptyForm), false);
  assert.equal(isTaskFormDirty({ title: '   ', notes: '' }), false);
});

test('isTaskFormDirty: returns true when any field is modified', () => {
  assert.equal(isTaskFormDirty({ title: 'Belajar', notes: '' }), true);
  assert.equal(isTaskFormDirty({ title: '', notes: 'Catatan bab 1' }), true);
  assert.equal(isTaskFormDirty({ title: '', notes: '', selectedCourseIndex: 2 }), true);
  assert.equal(isTaskFormDirty({ title: '', notes: '', priority: 2 }), true);
  assert.equal(isTaskFormDirty({ title: '', notes: '', allDay: true }), true);
});

test('validatePassword: validates minimum length and match', () => {
  // Empty inputs
  assert.deepEqual(validatePassword('', ''), { isValid: false });

  // Short password (< 8 chars)
  const shortResult = validatePassword('1234567', '1234567');
  assert.equal(shortResult.isValid, false);
  assert.match(shortResult.error ?? '', /minimal 8 karakter/i);

  // Mismatch
  const mismatchResult = validatePassword('password123', 'password456');
  assert.equal(mismatchResult.isValid, false);
  assert.match(mismatchResult.error ?? '', /tidak cocok/i);

  // Valid password
  const validResult = validatePassword('password123', 'password123');
  assert.equal(validResult.isValid, true);
  assert.equal(validResult.error, undefined);
});
