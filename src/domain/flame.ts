import { isFair, settledTasks } from './fairTasks.ts';
import { addDays } from './homeSummary.ts';
import { expandOccurrences } from './occurrences.ts';
import { localDateStr, mondayOf } from './time.ts';
import type { Event, EventException, Meeting, Semester, Task } from './types.ts';

/**
 * Api Kayo: hitungan hari berturut-turut. Aturannya di `docs/notes/rencana-kayo-di-app.md`, bagian 5.
 * Hari yang sudah lewat ditutup sekali; hari ini selalu dihitung ulang dari keadaan tugas, jadi centang
 * yang dibatalkan ikut menurunkan apinya.
 */

/** Lama memakai app supaya api menyala, dan batas diam sebelum waktunya berhenti dihitung. */
export const FLAME_NEED_MS = 2 * 60_000;
export const FLAME_IDLE_MS = 30_000;
/** Hari 1 dan 2 baru percikan; apinya lahir di hari ke-3, bersama bingkai Tunas (usul pemilik 2026-12-25). */
export const FLAME_BORN_DAY = 3;
/** Pengingat malam, hanya bila api belum menyala. */
export const FLAME_REMINDER_HOUR = 19;

const MAX_SHIELDS = 3;
/** Bonus ditarik bila tugas atau catatannya hilang dalam jangka ini. */
const GIFT_DAYS = 7;
const GIFT_NEEDS = { tasks: 2, notes: 3 } as const;
const MARK_DAYS = 14;
const GIFT_KEEP_DAYS = 28;
/** Tidak dibuka selama ini: hitungannya pasti putus, tidak perlu ditelusuri per hari. */
const LONG_GAP_DAYS = 400;

export type FlameMark = 'lit' | 'rest' | 'shield' | 'missed';

/** Pelindung bonus satu minggu. `paid`: benar menambah simpanan; `taken`: sedang ditarik. */
interface FlameGift {
  week: string;
  from: keyof typeof GIFT_NEEDS;
  ids: string[];
  day: string;
  paid: boolean;
  taken: boolean;
}

export interface Flame {
  /** Hari yang sedang berjalan; semua hari sebelumnya sudah ditutup. */
  day: string;
  /** Hitungan sampai hari sebelumnya. */
  base: number;
  best: number;
  /** Lama app dipakai hari ini. */
  usedMs: number;
  /** "Cek besok" sudah ditekan di hari libur. */
  checked: boolean;
  shields: number;
  /** Pelindung bonus yang ditarik padahal sudah terpakai; bonus berikutnya dipotong. */
  debt: number;
  /** Senin terakhir yang jatah gratisnya sudah diberikan. */
  freeWeek: string;
  /** Tingkat api yang sudah dirayakan hari ini. */
  seen: number;
  marks: Record<string, FlameMark>;
  /** Pertemuan yang catatannya diisi pada hari kelasnya: id ke tanggal. */
  noted: Record<string, string>;
  gifts: FlameGift[];
}

/** Data app yang dipakai menghitung api. */
export interface FlameSource {
  semesters: Semester[];
  events: Event[];
  exceptions: EventException[];
  tasks: Task[];
  meetings: Meeting[];
}

/** Pengguna lama meneruskan hitungan hari buka yang sudah ada; pengguna baru mulai dari nol. Semua dapat satu Pelindung. */
export function startFlame(today: string, legacy?: { day: string; count: number }): Flame {
  const old = legacy && legacy.day <= today ? legacy : undefined;
  return {
    day: old?.day ?? today,
    base: old ? old.count - 1 : 0,
    best: old?.count ?? 0,
    usedMs: 0,
    checked: old !== undefined,
    shields: 1,
    debt: 0,
    freeWeek: mondayOf(today),
    seen: 0,
    marks: {},
    noted: {},
    gifts: [],
  };
}

const isClass = (e: Event) => !e.deletedAt && (e.kind === 'LECTURE' || e.kind === 'PRACTICUM' || e.kind === 'EXAM');

/** Tidak ada semester yang berjalan di hari itu. */
export function isBreak(semesters: Semester[], day: string): boolean {
  return (
    semesters.length > 0 &&
    !semesters.some((s) => (s.startDate === undefined || s.startDate <= day) && (s.endDate === undefined || s.endDate >= day))
  );
}

/** Hari tanpa kelas dan tanpa tenggat (hanya bila sudah punya jadwal), atau libur semester. */
export function restDays({ semesters, events, exceptions, tasks }: FlameSource, from: string, to: string): Set<string> {
  const classes = events.filter(isClass);
  const busy = new Set(expandOccurrences(classes, exceptions, from, to).map((o) => o.date));
  for (const task of tasks) if (!task.deletedAt) busy.add(localDateStr(task.dueAt));
  const rest = new Set<string>();
  for (let day = from; day <= to; day = addDays(day, 1)) {
    if (isBreak(semesters, day) || (classes.length > 0 && !busy.has(day))) rest.add(day);
  }
  return rest;
}

const isLit = (flame: Flame, tasks: Task[]) =>
  flame.usedMs >= FLAME_NEED_MS ||
  flame.checked ||
  tasks.some((t) => !t.deletedAt && t.status === 'DONE' && t.completedAt !== undefined && localDateStr(t.completedAt) === flame.day);

const gain = (flame: Flame): Flame => ({ ...flame, shields: Math.min(MAX_SHIELDS, flame.shields + 1) });

function closeDay(flame: Flame, lit: boolean, rest: boolean): Flame {
  let { base, shields } = flame;
  let mark: FlameMark;
  if (lit) {
    base++;
    mark = 'lit';
  } else if (rest) mark = 'rest';
  else if (base > 0 && shields > 0) {
    shields--;
    mark = 'shield';
  } else {
    base = 0;
    mark = 'missed';
  }
  const day = addDays(flame.day, 1);
  const next: Flame = {
    ...flame, day, base, shields, best: Math.max(flame.best, base), usedMs: 0, checked: false, seen: 0,
    marks: { ...flame.marks, [flame.day]: mark },
  };
  const week = mondayOf(day);
  return week > flame.freeWeek ? { ...gain(next), freeWeek: week } : next;
}

/** Tutup hari-hari yang sudah lewat. Jam HP yang mundur sehari (pindah zona waktu) dibiarkan menunggu. */
function advance(flame: Flame, today: string, source: FlameSource): Flame {
  if (today <= flame.day) {
    return today < addDays(flame.day, -1) ? { ...flame, day: today, usedMs: 0, checked: false, seen: 0 } : flame;
  }
  if (addDays(flame.day, LONG_GAP_DAYS) < today) {
    return { ...flame, day: today, base: 0, usedMs: 0, checked: false, seen: 0, marks: {} };
  }
  const rest = restDays(source, flame.day, today);
  let next = flame;
  while (next.day < today) next = closeDay(next, isLit(next, source.tasks), rest.has(next.day));
  return next;
}

const isNoted = (m: Meeting) => Boolean(m.notes?.trim());

/** Tugas sah yang jatuh tempo minggu itu, bila semua tugas minggu itu selesai tepat waktu. */
function weekTasks(tasks: Task[], week: string, today: string): string[] {
  const inWeek = (t: Task) => mondayOf(localDateStr(t.dueAt)) === week;
  const due = tasks.filter((t) => !t.deletedAt && inWeek(t));
  if (!due.every((t) => t.status === 'DONE' && t.completedAt !== undefined && t.completedAt <= t.dueAt)) return [];
  return settledTasks(tasks, today).filter((t) => inWeek(t) && isFair(t)).map((t) => t.id);
}

function updateGifts(flame: Flame, { tasks, meetings }: FlameSource): Flame {
  const today = flame.day;
  const noted = Object.fromEntries(Object.entries(flame.noted).filter(([, date]) => date >= addDays(today, -MARK_DAYS)));
  for (const m of meetings) if (isNoted(m) && localDateStr(m.updatedAt) === m.date && m.date >= addDays(today, -MARK_DAYS)) noted[m.id] = m.date;
  let next: Flame = { ...flame, noted };

  const alive = {
    tasks: new Set(tasks.filter((t) => !t.deletedAt && t.status === 'DONE').map((t) => t.id)),
    notes: new Set(meetings.filter(isNoted).map((m) => m.id)),
  };
  const give = () => {
    next = next.debt > 0 ? { ...next, debt: next.debt - 1 } : gain(next);
  };
  const gifts = next.gifts
    .filter((g) => g.day >= addDays(today, -GIFT_KEEP_DAYS))
    .map((gift) => {
      if (addDays(gift.day, GIFT_DAYS) < today) return gift;
      const taken = gift.ids.filter((id) => alive[gift.from].has(id)).length < GIFT_NEEDS[gift.from];
      if (taken === gift.taken) return gift;
      if (gift.paid && !taken) give();
      else if (gift.paid) next = next.shields > 0 ? { ...next, shields: next.shields - 1 } : { ...next, debt: next.debt + 1 };
      return { ...gift, taken };
    });

  const thisWeek = mondayOf(today);
  for (const week of [addDays(thisWeek, -7), thisWeek]) {
    if (gifts.some((g) => g.week === week)) continue;
    const found = {
      // Baru diketahui setelah minggunya lewat.
      tasks: week < thisWeek ? weekTasks(tasks, week, today) : [],
      notes: Object.keys(noted).filter((id) => noted[id]! < today && mondayOf(noted[id]!) === week && alive.notes.has(id)),
    };
    const from = (['tasks', 'notes'] as const).find((kind) => found[kind].length >= GIFT_NEEDS[kind]);
    if (!from) continue;
    const paid = next.debt > 0 || next.shields < MAX_SHIELDS;
    if (paid) give();
    gifts.push({ week, from, ids: found[from], day: today, paid, taken: false });
  }
  return { ...next, gifts };
}

/** Bawa api ke hari ini: tutup hari yang lewat, lalu hitung Pelindung bonus. */
export function updateFlame(flame: Flame, today: string, source: FlameSource): Flame {
  const next = updateGifts(advance(flame, today, source), source);
  const from = addDays(next.day, -MARK_DAYS);
  return { ...next, marks: Object.fromEntries(Object.entries(next.marks).filter(([day]) => day >= from)) };
}

/** Banyaknya tugas sah yang menguatkan api. */
export const FLAME_BOOST = { red: 3, purple: 5 } as const;

/** 0 belum menyala, 1 menyala, 2 merah, 3 ungu. Selama masih percikan paling tinggi 1. */
export type FlameLevel = 0 | 1 | 2 | 3;

/** Keadaan yang menentukan tulisan di lembar Api Kayo. */
export type FlameNote =
  | 'waiting' | 'fresh' | 'out' | 'shield' | 'rest' | 'break' | 'dimmed'
  | 'lit' | 'spark' | 'born' | 'thirty' | 'hundred' | 'red' | 'purple' | 'tomorrow' | 'adjusted';

export type FlameCell = FlameMark | 'spark' | 'today' | 'future' | 'none';

export interface FlameView {
  day: string;
  count: number;
  best: number;
  lit: boolean;
  level: FlameLevel;
  /** Api baru menyala atau baru naik tingkat, dan belum dirayakan. */
  celebrate: boolean;
  /** Tingkat yang sudah dirayakan hari ini. */
  seen: FlameLevel;
  /** Hari ini libur, jadi boleh dinyalakan lewat "Cek besok". */
  rest: boolean;
  /** Bagian dari dua menit yang sudah dipakai, 0..1. */
  progress: number;
  shields: number;
  note: FlameNote;
  /** Senin sampai Minggu. */
  week: FlameCell[];
  /** Jadwal besok, untuk "Cek besok". */
  tomorrowClasses: number;
  /** Hari yang perlu diingatkan bila api belum menyala. */
  remindDays: string[];
}

export function flameView(flame: Flame, source: FlameSource): FlameView {
  const { day, base, checked, seen } = flame;
  const tomorrow = addDays(day, 1);
  const rest = restDays(source, day, tomorrow);
  const lit = isLit(flame, source.tasks);
  const fair = settledTasks(source.tasks, tomorrow).filter((t) => localDateStr(t.completedAt) === day && isFair(t)).length;
  const count = base + (lit ? 1 : 0);
  const boost = count < FLAME_BORN_DAY || fair < FLAME_BOOST.red ? 1 : fair < FLAME_BOOST.purple ? 2 : 3;
  const level: FlameLevel = lit ? boost : 0;
  const best = Math.max(flame.best, count);

  let note: FlameNote;
  if (!lit) {
    if (seen > 0) note = 'dimmed';
    else if (isBreak(source.semesters, day)) note = 'break';
    else if (rest.has(day)) note = 'rest';
    else if (flame.marks[addDays(day, -1)] === 'shield') note = 'shield';
    else note = base > 0 ? 'waiting' : best > 0 ? 'out' : 'fresh';
  } else if (level < seen) note = 'adjusted';
  else if (count < FLAME_BORN_DAY) note = 'spark';
  else if (level > 1) note = level === 3 ? 'purple' : 'red';
  else if (count === 100) note = 'hundred';
  else if (count === 30) note = 'thirty';
  else if (count === FLAME_BORN_DAY) note = 'born';
  else if (rest.has(day) && checked) note = 'tomorrow';
  else note = 'lit';

  const monday = mondayOf(day);
  const week = Array.from({ length: 7 }, (_, i): FlameCell => {
    const date = addDays(monday, i);
    if (date > day) return 'future';
    if (date < day) return flame.marks[date] ?? 'none';
    return lit ? 'lit' : rest.has(day) ? 'rest' : 'today';
  });
  // Mundur dari hari ini: hari pertama dan kedua dari rangkaian sekarang ditandai percikan.
  for (let i = 6, nth = count; i >= 0 && nth > 0 && week[i] !== 'missed'; i--) {
    if (week[i] === 'lit' && nth-- < FLAME_BORN_DAY) week[i] = 'spark';
  }
  return {
    day, count, best, lit, level, note,
    celebrate: level > seen,
    seen: seen as FlameLevel,
    rest: rest.has(day),
    progress: Math.min(1, flame.usedMs / FLAME_NEED_MS),
    shields: flame.shields,
    week,
    tomorrowClasses: expandOccurrences(source.events.filter(isClass), source.exceptions, tomorrow, tomorrow).length,
    remindDays: count === 0 ? [] : [...(lit ? [] : [day]), tomorrow].filter((date) => !rest.has(date)),
  };
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const isDate = (v: unknown): v is string => typeof v === 'string' && DATE.test(v) && !Number.isNaN(Date.parse(v));
const count = (v: unknown, max = 100_000) => (Number.isInteger(v) && (v as number) >= 0 ? Math.min(v as number, max) : 0);
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const MARKS: FlameMark[] = ['lit', 'rest', 'shield', 'missed'];

/** Baca dari penyimpanan atau berkas cadangan; isi yang tidak dikenal diabaikan. */
export function parseFlame(value: unknown): Flame | undefined {
  if (!isObject(value) || !isDate(value.day)) return undefined;
  const base = count(value.base);
  const entries = (v: unknown) => (isObject(v) ? Object.entries(v) : []);
  return {
    day: value.day,
    base,
    best: Math.max(base, count(value.best)),
    usedMs: count(value.usedMs, FLAME_NEED_MS),
    checked: value.checked === true,
    shields: count(value.shields, MAX_SHIELDS),
    debt: count(value.debt, MAX_SHIELDS),
    freeWeek: isDate(value.freeWeek) ? value.freeWeek : mondayOf(value.day),
    seen: count(value.seen, 3),
    marks: Object.fromEntries(
      entries(value.marks).filter((e): e is [string, FlameMark] => isDate(e[0]) && MARKS.includes(e[1] as FlameMark))
    ),
    noted: Object.fromEntries(entries(value.noted).filter((e): e is [string, string] => isDate(e[1]))),
    gifts: (Array.isArray(value.gifts) ? value.gifts : [])
      .filter((g) => isObject(g) && isDate(g.week) && isDate(g.day) && (g.from === 'tasks' || g.from === 'notes') && Array.isArray(g.ids))
      .map((g) => ({ week: g.week, from: g.from, ids: g.ids.map(String), day: g.day, paid: g.paid === true, taken: g.taken === true })),
  };
}

/**
 * Gabungkan api di HP ini dengan yang di cadangan: keduanya dibawa ke hari ini, lalu hitungan yang lebih
 * panjang dipakai. Pelindungnya tidak dijumlah, supaya memulihkan berkali-kali tidak menambah simpanan.
 */
export function mergeFlames(local: Flame, saved: Flame, today: string, source: FlameSource): Flame {
  if (saved.day > today) return local;
  const a = updateFlame(local, today, source);
  const b = updateFlame(saved, today, source);
  const winner = b.base > a.base ? b : a;
  return {
    ...winner,
    best: Math.max(a.best, b.best),
    usedMs: Math.max(a.usedMs, b.usedMs),
    checked: a.checked || b.checked,
    seen: a.seen,
    marks: { ...a.marks, ...b.marks, ...winner.marks },
  };
}

export interface FlameLook {
  /** Belum tiga hari: percikan di kepala Kayo, tanpa aura. */
  spark: boolean;
  tone: 'orange' | 'blue' | 'red' | 'purple';
  /** Tinggi aura. */
  height: number;
  bolts: boolean;
  sparks: number;
}

/** Ukuran dari jumlah hari, warna dari tugas yang beres hari itu. */
export function flameLook(days: number, level: FlameLevel): FlameLook {
  const size = days >= 100 ? 1.1 : days >= 30 ? 1 : days >= 7 ? 0.86 : 0.7;
  return {
    spark: days < FLAME_BORN_DAY,
    tone: level === 3 ? 'purple' : level === 2 ? 'red' : days >= 100 ? 'blue' : 'orange',
    height: size * (level === 3 ? 1.1 : level === 2 ? 1.05 : 1),
    bolts: level === 3 || days >= 100,
    sparks: level === 3 || days >= 30 ? 6 : level === 2 ? 5 : days >= 7 ? 3 : 1,
  };
}
