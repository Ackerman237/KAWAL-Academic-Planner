import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getToast, hideToast, showToast } from '../src/features/feedback/toast.ts';

test('pewaktu notifikasi lama tidak menutup yang baru', () => {
  showToast('pertama');
  const first = getToast()!;
  showToast('kedua');
  hideToast(first.id);
  assert.equal(getToast()?.message, 'kedua');
  hideToast(getToast()!.id);
  assert.equal(getToast(), null);
});
