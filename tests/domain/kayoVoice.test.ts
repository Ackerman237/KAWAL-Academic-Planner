import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickByDay, pickBySeed, voiceMoment } from '../../src/domain/kayoVoice.ts';
import i18n, { resources } from '../../src/i18n/index.ts';
import { alarmTexts } from '../../src/services/alarmText.ts';
import type { AlarmDraft } from '../../src/domain/types.ts';

const id = resources.id.translation;
const en = resources.en.translation;

test('nada kalimat mengikuti sisa waktu', () => {
  assert.equal(voiceMoment('event', 0), 'eventNow');
  assert.equal(voiceMoment('event', 60), 'eventSoon');
  assert.equal(voiceMoment('event', 61), 'eventLater');
  assert.equal(voiceMoment('task', 180), 'taskSoon');
  assert.equal(voiceMoment('task', 1_440), 'taskLater');
});

test('kalimat tetap untuk bunyi yang sama dan semua pilihan terpakai', () => {
  const lines = ['a', 'b', 'c', 'd', 'e', 'f'];
  assert.equal(pickBySeed(lines, 'r1|2026-12-25'), pickBySeed(lines, 'r1|2026-12-25'));
  const used = new Set(Array.from({ length: 60 }, (_, i) => pickBySeed(lines, `r1|2026-01-${i}`)));
  assert.equal(used.size, lines.length);
});

test('pengingat runtutan tidak berulang di hari berurutan', () => {
  const days = ['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02'];
  for (const [i, day] of days.slice(1).entries()) {
    assert.notEqual(pickByDay(id.flame.remindTitles, day), pickByDay(id.flame.remindTitles, days[i]!));
  }
});

test('judul dari Kayo cukup pendek untuk satu baris notifikasi, dan jumlahnya sama di dua bahasa', () => {
  const pairs: [string[], string[]][] = [[id.flame.remindTitles, en.flame.remindTitles]];
  for (const key of Object.keys(id.notif.alarm.voice) as (keyof typeof id.notif.alarm.voice)[]) {
    pairs.push([id.notif.alarm.voice[key], en.notif.alarm.voice[key]]);
  }
  for (const [a, b] of pairs) {
    assert.equal(a.length, b.length);
    for (const line of [...a, ...b]) assert.ok(line.length <= 32, `${line} (${line.length})`);
  }
});

test('isi notifikasi diawali sisa waktu dan nama jadwal atau tugas', async () => {
  const draft = (over: Partial<AlarmDraft>): AlarmDraft =>
    ({ reminderId: 'r1', occurrenceKey: 'x', fireAt: 0, channel: 'NOTIFICATION', title: 'Statistika', ...over }) as AlarmDraft;
  const event = draft({ targetType: 'EVENT', context: { offsetMin: 30, startMin: 780, room: 'Ruang 204' } });
  const task = draft({
    targetType: 'TASK',
    title: 'Laporan',
    context: { offsetMin: 60, dueAt: new Date(2026, 11, 25, 21).getTime(), courseName: 'Kimia' },
  });
  const previous = i18n.language;
  await i18n.changeLanguage('id');
  assert.equal(alarmTexts(event).notifBody, '30 menit lagi Statistika mulai • 13:00 • Ruang 204');
  assert.equal(alarmTexts(task).notifBody, '1 jam lagi tenggat Laporan • 21:00 • Kimia');
  assert.ok(id.notif.alarm.voice.eventSoon.includes(alarmTexts(event).notifTitle));
  await i18n.changeLanguage('en');
  assert.equal(alarmTexts(event).notifBody, 'In 30 min: Statistika • 13:00 • Ruang 204');
  assert.equal(alarmTexts(task).notifBody, 'Due in 1 h: Laporan • 21:00 • Kimia');
  await i18n.changeLanguage(previous);
});
