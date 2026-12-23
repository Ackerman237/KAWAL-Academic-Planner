import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validatePassword } from '../../src/domain/validation.ts';

test('validatePassword: validates minimum length and match', () => {
  assert.deepEqual(validatePassword('', ''), { isValid: false });

  const shortResult = validatePassword('1234567', '1234567');
  assert.equal(shortResult.isValid, false);
  assert.match(shortResult.error ?? '', /minimal 8 karakter/i);

  const mismatchResult = validatePassword('password123', 'password456');
  assert.equal(mismatchResult.isValid, false);
  assert.match(mismatchResult.error ?? '', /tidak cocok/i);

  const validResult = validatePassword('password123', 'password123');
  assert.equal(validResult.isValid, true);
  assert.equal(validResult.error, undefined);
});
