import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import i18n, { resources } from '../../src/i18n/index.ts';
import { alarmTexts } from '../../src/services/alarmText.ts';
import type { AlarmVoice } from '../../src/services/alarmVoice.ts';
import type { AlarmDraft } from '../../src/domain/types.ts';

const at = (hour: number) => new Date(2026, 11, 26, hour, 30).getTime();
const event = (hour: number, offsetMin: number): AlarmDraft =>
  ({
    reminderId: 'r1', occurrenceKey: 'x', fireAt: at(hour), channel: 'ALARM', title: 'Statistika', targetType: 'EVENT',
    context: { offsetMin, startMin: 780, room: 'Ruang 204' },
  }) as AlarmDraft;
const voiceOf = (d: AlarmDraft) => JSON.parse(alarmTexts(d).voice) as AlarmVoice;
const shout = resources.id.translation.notif.alarm.shout;

test('Kayo membangunkan hanya pada pagi hari', async () => {
  await i18n.changeLanguage('id');
  assert.deepEqual(voiceOf(event(6, 30)).call, shout.callMorning);
  assert.deepEqual(voiceOf(event(12, 30)).call, shout.callEvent);
  assert.deepEqual(voiceOf(event(12, 0)).call, shout.callNow);
});

test('fakta pertama menyebut sisa waktu, dan tidak dipakai lagi setelah ditunda', async () => {
  await i18n.changeLanguage('id');
  const { fact, lateFact } = voiceOf(event(12, 30));
  assert.equal(fact[0], '30 menit lagi\nStatistika mulai!');
  assert.deepEqual(lateFact, ['Jadwalnya jam 13:00,\nlho!', 'Statistika\ndi Ruang 204!']);
  assert.equal(alarmTexts(event(12, 30)).lateBody, 'Statistika • 13:00 • Ruang 204');

  const task = { ...event(20, 0), title: 'Laporan', targetType: 'TASK', context: { offsetMin: 60, dueAt: at(21) } } as AlarmDraft;
  assert.equal(voiceOf(task).fact[0], 'Laporan\ntinggal 1 jam lagi!');
  assert.equal(voiceOf(task).lateFact[0], 'Ingat, ya,\ntenggat hari ini 21:30!');
});

test('alarm uji coba tidak mengarang jadwal', async () => {
  await i18n.changeLanguage('id');
  const { context: _, ...draft } = event(12, 30);
  assert.deepEqual(voiceOf(draft as AlarmDraft).fact, shout.factTest);
});

test('jumlah reaksi cocok dengan gerak di sisi Android, dan balon paling banyak dua baris', () => {
  const source = readFileSync(
    new URL('../../android/app/src/main/java/com/syukron/academicplanner/alarm/KayoTimeline.kt', import.meta.url), 'utf8',
  );
  const count = (name: string) => Number(new RegExp(`const val ${name} = (\\d+)\\r?\\n`).exec(source)?.[1]);
  for (const language of ['id', 'en'] as const) {
    const lines = resources[language].translation.notif.alarm.shout;
    assert.equal(lines.stop.length, count('STOP'));
    assert.equal(lines.napAsk.length, count('NAP'));
    assert.equal(lines.napYes.length, count('NAP'));
    for (const line of Object.values(lines).flat()) assert.ok(line.split('\n').length <= 2, line);
  }
});
