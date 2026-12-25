// Potret data contoh untuk menguji widget dan mengambil gambar di daftar widget HP. Caranya di docs/notes/widget.md.
// node --experimental-strip-types design-refs/widget/contoh-data.mjs <penuh|kosong|baru|ramai> [palet] [bingkai] [cincin] [id|en] [mode]
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const load = (file) => import(pathToFileURL(join(root, 'src', file)).href);
const { default: i18n } = await load('i18n/index.ts');
const { buildWidgetSnapshot } = await load('features/widget/widgetSnapshot.ts');
const { EMPTY_PROFILE } = await load('domain/profile.ts');
const { DEFAULT_KAWAL_LOOK } = await load('theme/look.ts');
const { localTodayStr, isoWeekday } = await load('domain/time.ts');

const [state = 'penuh', palette = 'HUTAN', frame = 'cat', ring = 'gold', lang = 'id', preference = 'LIGHT'] = process.argv.slice(2);
await i18n.changeLanguage(lang);
const en = lang === 'en';
// JAM=2026-12-28T08:20 membekukan waktunya, untuk gambar contoh.
const now = process.env.JAM ? new Date(process.env.JAM).getTime() : Date.now();
const today = localTodayStr(now);
const day = (n) => localTodayStr(now + n * 86_400_000);
const at = (n, clock) => new Date(`${day(n)}T${clock}:00`).getTime();
const minute = new Date(now).getHours() * 60 + new Date(now).getMinutes();
const STAMP = { createdAt: 0, updatedAt: 0 };

// Jamnya mengikuti jam sekarang: satu sudah selesai, satu berikutnya, satu nanti.
const base = Math.min(Math.max(Math.floor(minute / 30) * 30, 180), 1080);
const event = (id, title, room, start, long, kind = 'LECTURE', date = today) => ({
  id, semesterId: 's', kind, title, room, repeat: 'NONE', date, intervalWeeks: 1, startMin: start, endMin: start + long, ...STAMP,
});
const crowded = state === 'ramai';
const events = [
  event('a', en ? 'Calculus' : 'Kalkulus', en ? 'Room 101' : 'Ruang 101', base - 150, 100),
  event('b', crowded ? 'Pengantar Teknologi Informasi dan Komunikasi Dasar' : en ? 'Basic Statistics' : 'Statistika Dasar', crowded ? 'Gedung Kuliah Bersama Lantai 3' : en ? 'Room 204' : 'Ruang 204', crowded ? base - 30 : base + 60, 100),
  event('c', en ? 'Web Programming' : 'Pemrograman Web', 'Lab 3.2', base + 210, 120, 'PRACTICUM'),
  ...(crowded ? [event('d', 'Ujian Fisika', 'Aula', base + 270, 60, 'EXAM'), event('e', 'Rapat Himpunan', '', base + 300, 45, 'PERSONAL')] : []),
  event('f', en ? 'English' : 'Bahasa Inggris', en ? 'Room 105' : 'Ruang 105', 480, 100, 'LECTURE', day(1)),
];
const task = (id, title, dueAt, hasTime = true) => ({
  id, semesterId: 's', title, type: 'ASSIGNMENT', dueAt, dueHasTime: hasTime, priority: 1, status: 'TODO', ...STAMP,
});
const tasks = [
  ...(crowded ? [task('0', 'Merangkum tiga jurnal internasional tentang pembelajaran mesin', now - 3 * 3_600_000)] : []),
  task('1', en ? 'Lab report' : 'Laporan praktikum', at(minute > 1250 ? 1 : 0, '21:00')),
  task('2', en ? 'English essay' : 'Esai Bahasa Inggris', at(1, '23:59')),
  task('3', en ? 'Chapter 4 drills' : 'Latihan bab 4', at(3, '23:59'), false),
  task('4', en ? 'Group slides' : 'Slide kelompok', at(9, '10:00')),
];
const week = isoWeekday(today) - 1;
const empty = state === 'kosong' || state === 'baru';
const count = state === 'baru' ? 0 : crowded ? 128 : 9;
const stat = { streak: count, days: 40, semesters: 0, onTime: 6, early: 2, morning: 1, exams: 0, done: 8, mission: 3, settled: 8, week: 4, run: 5, photos: 0, notes: 2, graduated: 0 };

const snapshot = buildWidgetSnapshot({
  today,
  semesterId: 's',
  semesterName: 'Semester 3',
  courses: state === 'baru' ? [] : [{ id: 'c', semesterId: 's', name: 'Kalkulus', credits: 3, colorKey: 'sky', sortOrder: 0, ...STAMP }],
  events: empty ? [] : events,
  exceptions: [],
  tasks: empty ? [] : [...tasks, ...Array.from({ length: 6 }, (_, i) => ({ ...task(`x${i}`, '-', now), status: 'DONE', completedAt: now }))],
  reminders: [],
  profile: state === 'baru' ? EMPTY_PROFILE : { ...EMPTY_PROFILE, nickname: crowded ? 'Muhammad Rizky' : 'Raka', stage: 'college', semester: 3, photoUri: process.env.FOTO ?? '' },
  flame: {
    day: today, count, best: Math.max(12, count), lit: count > 0, level: count > 0 ? 1 : 0,
    week: Array.from({ length: 7 }, (_, i) => (count === 0 || i > week ? (i === week ? 'today' : 'future') : i === 1 ? 'shield' : 'lit')),
  },
  frame, ring,
  unlocked: ['plain', 'peek', 'sprout', 'cat', 'ember', ...(crowded ? ['owl'] : [])],
  stats: stat,
  look: { ...DEFAULT_KAWAL_LOOK, palette },
  preference,
});
console.log(JSON.stringify(process.env.JAM ? { ...snapshot, now } : snapshot));
