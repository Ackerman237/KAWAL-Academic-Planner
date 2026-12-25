import test from 'node:test';
import assert from 'node:assert/strict';
import { bestRun, bestWeek, isFair, settledTasks } from '../src/domain/fairTasks.ts';

const TODAY = '2026-12-25';
const at = (day: number, hour = 12, minute = 0) => new Date(2026, 11, day, hour, minute).getTime();
let n = 0;
const task = (created: number, completed: number | null, due = at(24, 23, 59)) =>
  ({ id: `t${n++}`, status: completed === null ? 'TODO' : 'DONE', createdAt: created, completedAt: completed ?? undefined, dueAt: due }) as any;

test('Banyak tugas dibuat lalu langsung dicentang dihitung satu', () => {
  const burst = Array.from({ length: 10 }, (_, i) => task(at(20, 9, 0), at(21, 9, i % 9)));
  assert.equal(settledTasks(burst, TODAY).length, 1);
});

test('Diisi sekaligus tapi selesai di hari berbeda, atau dibuat di hari berbeda, dihitung penuh', () => {
  const planned = [18, 19, 20, 21].map((day) => task(at(1), at(day)));
  assert.equal(settledTasks(planned, TODAY).length, 4);
  const evening = [10, 11, 12].map((day, i) => task(at(day), at(20, 21, i)));
  assert.equal(settledTasks(evening, TODAY).length, 3);
});

test('Yang selesai hari ini baru dihitung besok, yang dibatalkan atau dihapus tidak dihitung', () => {
  const now = task(at(20), at(25, 8));
  assert.equal(settledTasks([now], TODAY).length, 0);
  assert.equal(settledTasks([now], '2026-12-26').length, 1);
  assert.equal(settledTasks([task(at(20), null), { ...task(at(20), at(21)), deletedAt: 1 }], TODAY).length, 0);
});

test('Tugas sah: dibuat paling lambat sehari sebelumnya dan tidak telat', () => {
  assert.equal(isFair(task(at(20, 23), at(21, 1))), true);
  assert.equal(isFair(task(at(21, 8), at(21, 20))), false);
  assert.equal(isFair(task(at(18), at(21), at(20))), false);
});

test('Terbanyak dalam tujuh hari', () => {
  const days = [1, 2, 3, 9, 10, 11, 15];
  assert.equal(bestWeek(settledTasks(days.map((d) => task(at(1) - 86_400_000, at(d))), TODAY)), 4);
  assert.equal(bestWeek([]), 0);
});

test('Rangkaian sebelum tenggat putus karena telat atau terlewat, bukan karena yang belum jatuh tempo', () => {
  const ok = (due: number) => task(at(1), at(due, 9), at(due, 20));
  const run = (list: any[]) => bestRun(list, settledTasks(list, TODAY), TODAY);
  assert.equal(run([ok(10), ok(11), ok(12)]), 3);
  assert.equal(run([ok(10), task(at(1), at(12), at(11)), ok(12), ok(13)]), 2);
  assert.equal(run([ok(10), task(at(1), null, at(11)), ok(12)]), 1);
  assert.equal(run([ok(10), ok(11), task(at(1), null, at(28)), task(at(12, 8), at(12, 9), at(12, 20)), ok(13)]), 3);
});
