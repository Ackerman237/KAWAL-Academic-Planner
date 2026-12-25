import test from 'node:test';
import assert from 'node:assert/strict';
import { EMPTY_PROFILE, filledCount, isValidField, parseProfile, profileInitial } from '../src/domain/profile.ts';

test('kemajuan data diri dan inisial avatar', () => {
  const profile = { ...EMPTY_PROFILE, nickname: 'abdul', fullName: 'Muhammad Syukron', semester: 5 };
  assert.equal(filledCount(EMPTY_PROFILE), 0);
  assert.equal(filledCount(profile), 3);
  assert.equal(profileInitial(profile), 'A');
  assert.equal(profileInitial({ ...profile, nickname: '' }), 'M');
  assert.equal(profileInitial(EMPTY_PROFILE), '');
});

test('nama panggilan wajib, data lain boleh kosong', () => {
  assert.equal(isValidField('nickname', '   '), false);
  assert.equal(isValidField('nickname', 'a'.repeat(21)), false);
  assert.equal(isValidField('fullName', ''), true);
  assert.equal(isValidField('fullName', 'A'), false);
  assert.equal(isValidField('campus', ''), true);
});

test('data rusak kembali kosong', () => {
  assert.deepEqual(parseProfile('{bukan json'), EMPTY_PROFILE);
  assert.equal(parseProfile('{"nickname":"Fifi"}').nickname, 'Fifi');
});
