import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HELP_SECTIONS, TIPS, isTopicRead, matchesQuery, nextTip, tipPosition, type TipId } from '../../src/domain/tips.ts';
import { buildMission } from '../../src/domain/mission.ts';
import { resources } from '../../src/i18n/index.ts';

test('tips: urut per layar, melewati yang sudah dilihat dan yang syaratnya belum ada', () => {
  const none = () => false;
  const both = { 'calendar-fold': true, 'calendar-today': true };
  assert.equal(nextTip('calendar', none, {}), null);
  assert.equal(nextTip('calendar', none, both)?.id, 'calendar-fold');
  assert.equal(nextTip('calendar', (id: TipId) => id === 'calendar-fold', both)?.id, 'calendar-today');
  assert.equal(nextTip('backup', none, {})?.id, 'backup');
  assert.equal(nextTip('backup', () => true, {}), null);
});

test('tips: titik penanda dihitung dari tips di layar yang sama', () => {
  const undo = TIPS.find((tip) => tip.id === 'tasks-undo')!;
  assert.deepEqual(tipPosition(undo), { index: 1, total: 2 });
});

test('tips dan topik bantuan punya teks di dua bahasa', () => {
  for (const lang of ['id', 'en'] as const) {
    const { tips, help } = resources[lang].translation;
    for (const tip of TIPS) assert.ok(tips[tip.id]?.title && tips[tip.id].body, `${lang}: ${tip.id}`);
    for (const section of HELP_SECTIONS) {
      assert.ok(help.sections[section.id]);
      for (const topic of section.topics) assert.ok(help.topics[topic.id], `${lang}: ${topic.id}`);
    }
  }
});

test('topik dianggap terbaca kalau semua tipsnya sudah dilihat', () => {
  const topic = HELP_SECTIONS[1]!.topics[0]!;
  assert.equal(isTopicRead(topic, (id) => id === 'tasks-tabs'), false);
  assert.equal(isTopicRead(topic, () => true), true);
});

test('pencarian bantuan: semua kata harus ada, urutan bebas', () => {
  assert.ok(matchesQuery('Jadwal berulang dan bentrok', 'BENTROK jadwal'));
  assert.ok(matchesQuery('Apa saja', '  '));
  assert.ok(!matchesQuery('Jadwal berulang', 'jadwal ujian'));
});

test('misi pertama: butir aktif adalah yang pertama belum selesai', () => {
  const mission = buildMission({ course: true, schedule: false, task: true });
  assert.equal(mission.done, 2);
  assert.deepEqual(mission.items.map((item) => item.active), [false, true, false]);
  assert.ok(buildMission({ course: true, schedule: true, task: true }).items.every((item) => !item.active));
});
