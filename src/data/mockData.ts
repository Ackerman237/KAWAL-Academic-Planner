import type { Course, Event, EventException, Semester, Task } from '../domain/types.ts';

export const MOCK_SEMESTER: Semester = {
  id: 'sem-5',
  name: 'Semester 5',
  startDate: '2026-09-01',
  endDate: '2027-01-31',
  isActive: true,
  createdAt: 0,
  updatedAt: 0,
};

export const MOCK_COURSES: Course[] = [
  {
    id: 'c-sda',
    semesterId: 'sem-5',
    name: 'Struktur Data & Algoritma',
    code: 'IF2101',
    lecturer: 'Dr. Bambang Sutedjo, M.Kom.',
    className: 'Kelas A',
    credits: 3,
    colorKey: 'periwinkle',
    sortOrder: 1,
    createdAt: 0,
    updatedAt: 0,
  },
  {
    id: 'c-jarkom',
    semesterId: 'sem-5',
    name: 'Jaringan Komputer',
    code: 'IF2106',
    lecturer: 'Ahmad Fauzi, M.T.',
    className: 'Lab Jaringan Lt. 2',
    credits: 3,
    colorKey: 'lavender',
    sortOrder: 2,
    createdAt: 0,
    updatedAt: 0,
  },
  {
    id: 'c-kalkulus',
    semesterId: 'sem-5',
    name: 'Kalkulus II',
    code: 'MA1201',
    lecturer: 'Prof. Hendra Kusuma, Ph.D.',
    className: 'Ruang 302',
    credits: 3,
    colorKey: 'mint',
    sortOrder: 3,
    createdAt: 0,
    updatedAt: 0,
  },
  {
    id: 'c-logika',
    semesterId: 'sem-5',
    name: 'Kelas Tambahan Logika Komputasi',
    code: 'IF2102',
    lecturer: 'Tim Dosen',
    className: 'Ruang Gedung B 1.12',
    credits: 2,
    colorKey: 'peach',
    sortOrder: 4,
    createdAt: 0,
    updatedAt: 0,
  },
  {
    id: 'c-pbo',
    semesterId: 'sem-5',
    name: 'Pemrograman Berorientasi Objek',
    code: 'IF2104',
    lecturer: 'Siti Nurhaliza, M.Cs.',
    className: 'Gedung C 2.01',
    credits: 3,
    colorKey: 'rose',
    sortOrder: 5,
    createdAt: 0,
    updatedAt: 0,
  },
  {
    id: 'c-basdat',
    semesterId: 'sem-5',
    name: 'Basis Data Terdistribusi',
    code: 'IF2108',
    lecturer: 'Budi Hartono, M.Kom.',
    className: 'Lab Basis Data',
    credits: 3,
    colorKey: 'yellow',
    sortOrder: 6,
    createdAt: 0,
    updatedAt: 0,
  },
];

export const MOCK_EVENTS: Event[] = [
  // Senin
  {
    id: 'evt-sda-senin',
    semesterId: 'sem-5',
    courseId: 'c-sda',
    kind: 'LECTURE',
    title: 'Struktur Data & Algoritma',
    repeat: 'WEEKLY',
    weekday: 1, // Senin
    intervalWeeks: 1,
    validFrom: '2026-09-01',
    validUntil: '2027-01-31',
    startMin: 450, // 07:30
    endMin: 550, // 09:10
    room: 'Gedung C 2.04',
    createdAt: 0,
    updatedAt: 0,
  },
  {
    id: 'evt-pbo-senin',
    semesterId: 'sem-5',
    courseId: 'c-pbo',
    kind: 'LECTURE',
    title: 'Pemrograman Berorientasi Objek',
    repeat: 'WEEKLY',
    weekday: 1, // Senin
    intervalWeeks: 1,
    validFrom: '2026-09-01',
    validUntil: '2027-01-31',
    startMin: 600, // 10:00
    endMin: 700, // 11:40
    room: 'Gedung C 2.01',
    createdAt: 0,
    updatedAt: 0,
  },
  {
    id: 'evt-jarkom-senin',
    semesterId: 'sem-5',
    courseId: 'c-jarkom',
    kind: 'PRACTICUM',
    title: 'Praktikum Jaringan Komputer',
    repeat: 'WEEKLY',
    weekday: 1, // Senin
    intervalWeeks: 1,
    validFrom: '2026-09-01',
    validUntil: '2027-01-31',
    startMin: 780, // 13:00
    endMin: 930, // 15:30
    room: 'Lab Jaringan',
    createdAt: 0,
    updatedAt: 0,
  },
  // Selasa
  {
    id: 'evt-basdat-selasa',
    semesterId: 'sem-5',
    courseId: 'c-basdat',
    kind: 'LECTURE',
    title: 'Basis Data Terdistribusi',
    repeat: 'WEEKLY',
    weekday: 2, // Selasa
    intervalWeeks: 1,
    validFrom: '2026-09-01',
    validUntil: '2027-01-31',
    startMin: 540, // 09:00
    endMin: 680, // 11:20
    room: 'Lab Basis Data',
    createdAt: 0,
    updatedAt: 0,
  },
  // Rabu (Dibatalkan di exceptions)
  {
    id: 'evt-kalkulus-rabu',
    semesterId: 'sem-5',
    courseId: 'c-kalkulus',
    kind: 'LECTURE',
    title: 'Kalkulus II',
    repeat: 'WEEKLY',
    weekday: 3, // Rabu
    intervalWeeks: 1,
    validFrom: '2026-09-01',
    validUntil: '2027-01-31',
    startMin: 480, // 08:00
    endMin: 580, // 09:40
    room: 'Ruang 302',
    createdAt: 0,
    updatedAt: 0,
  },
  // Kamis (Bentrok: Struktur Data & Logika Komputasi)
  {
    id: 'evt-sda-kamis',
    semesterId: 'sem-5',
    courseId: 'c-sda',
    kind: 'LECTURE',
    title: 'Struktur Data & Algoritma',
    repeat: 'WEEKLY',
    weekday: 4, // Kamis
    intervalWeeks: 1,
    validFrom: '2026-09-01',
    validUntil: '2027-01-31',
    startMin: 600, // 10:00
    endMin: 700, // 11:40
    room: 'Gedung C 2.04',
    createdAt: 0,
    updatedAt: 0,
  },
  {
    id: 'evt-logika-kamis',
    semesterId: 'sem-5',
    courseId: 'c-logika',
    kind: 'LECTURE',
    title: 'Kelas Tambahan Logika Komputasi',
    repeat: 'NONE',
    date: '2026-11-19', // Kamis 19 Nov
    intervalWeeks: 1,
    startMin: 660, // 11:00
    endMin: 750, // 12:30
    room: 'Ruang Gedung B 1.12',
    createdAt: 0,
    updatedAt: 0,
  },
  {
    id: 'evt-jarkom-kamis',
    semesterId: 'sem-5',
    courseId: 'c-jarkom',
    kind: 'PRACTICUM',
    title: 'Jaringan Komputer',
    repeat: 'WEEKLY',
    weekday: 4, // Kamis
    intervalWeeks: 1,
    validFrom: '2026-09-01',
    validUntil: '2027-01-31',
    startMin: 780, // 13:00
    endMin: 880, // 14:40
    room: 'Lab Jaringan Lt. 2',
    createdAt: 0,
    updatedAt: 0,
  },
  // Jumat
  {
    id: 'evt-basdat-jumat',
    semesterId: 'sem-5',
    courseId: 'c-basdat',
    kind: 'PRACTICUM',
    title: 'Praktikum Basis Data',
    repeat: 'WEEKLY',
    weekday: 5, // Jumat
    intervalWeeks: 1,
    validFrom: '2026-09-01',
    validUntil: '2027-01-31',
    startMin: 480, // 08:00
    endMin: 630, // 10:30
    room: 'Lab Basis Data Lt. 3',
    createdAt: 0,
    updatedAt: 0,
  },
];

export const MOCK_EXCEPTIONS: EventException[] = [
  {
    id: 'exc-kalkulus-rabu-18nov',
    eventId: 'evt-kalkulus-rabu',
    date: '2026-11-18',
    type: 'CANCELLED',
    note: 'Dosen berhalangan hadir. Sesi pengganti akan diinfokan lebih lanjut.',
    createdAt: 0,
  },
];

export const MOCK_TASKS: Task[] = [
  {
    id: 'task-1',
    semesterId: 'sem-5',
    courseId: 'c-sda',
    title: 'Tugas 3: Red-Black Tree Implementation',
    type: 'ASSIGNMENT',
    dueAt: 1794931200000, // Nov 16, 2026 23:59
    dueHasTime: true,
    priority: 2,
    status: 'TODO',
    createdAt: 0,
    updatedAt: 0,
  },
  {
    id: 'task-2',
    semesterId: 'sem-5',
    courseId: 'c-jarkom',
    title: 'Laporan Praktikum: Subnetting & CIDR',
    type: 'REPORT',
    dueAt: 1795017600000, // Nov 17, 2026 23:59
    dueHasTime: true,
    priority: 1,
    status: 'TODO',
    createdAt: 0,
    updatedAt: 0,
  },
  {
    id: 'task-3',
    semesterId: 'sem-5',
    courseId: 'c-pbo',
    title: 'Tugas Mandiri: Design Pattern Singleton',
    type: 'ASSIGNMENT',
    dueAt: 1795190400000, // Nov 19, 2026 23:59
    dueHasTime: false,
    priority: 0,
    status: 'TODO',
    createdAt: 0,
    updatedAt: 0,
  },
];
