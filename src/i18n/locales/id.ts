/**
 * Kamus bahasa Indonesia (bahasa utama). Kunci harus sama persis dengan en.ts;
 * tests/i18n.test.ts memeriksa kesamaan kunci.
 */
export const id = {
  nav: {
    home: 'Home',
    calendar: 'Kalender',
    tasks: 'Tugas',
    courses: 'Mata Kuliah',
    settings: 'Pengaturan',
  },
  settings: {
    title: 'Pengaturan',
    performance: 'Mode Performa HP',
    appearance: 'Tampilan',
    language: 'Bahasa',
    notifications: 'Notifikasi & Alarm',
    semester: 'Semester',
    backup: 'Backup & Penyimpanan',
    about: 'Tentang',
    back: 'Kembali',
    version: 'Versi {{version}}',
    notificationsSub: 'Pengingat kuliah, tugas, ujian',
    noSemester: 'Belum ada semester',
    noBackup: 'Belum ada cadangan',
    lastBackup: 'Terakhir: {{date}}',
    languageSub: 'Pilih bahasa aplikasi',
    performanceSub: 'Sesuaikan animasi dengan kemampuan HP',
    appearanceSub: 'Terang, gelap, atau ikuti sistem',
    semesterSub: 'Kelola semester dan periodenya',
  },
  theme: {
    light: {
      title: 'Terang (Light)',
      subtitle: 'Palet akademis klasik bernuansa kertas gading',
      label: 'Terang (Kertas Gading)',
    },
    dark: {
      title: 'Gelap (Dark)',
      subtitle: 'Latar biru-hitam dengan teks krem, tidak menyilaukan',
      label: 'Gelap (Dark Mode)',
    },
    system: {
      title: 'Ikuti Sistem',
      subtitle: 'Otomatis menyesuaikan dengan setelan perangkatmu',
      label: 'Ikuti Pengaturan Sistem',
    },
    closeTitle: 'Aplikasi Akan Ditutup',
    closeMessage:
      'Agar tema baru berlaku, aplikasi ditutup otomatis. Buka lagi dari daftar aplikasi setelah ini.',
    closeConfirm: 'Tutup Sekarang',
    reopenTitle: 'Buka Ulang Aplikasi',
    reopenMessage:
      'Tema tersimpan. Agar berlaku, hapus aplikasi dari daftar aplikasi terbuka (geser keluar), lalu buka lagi.',
  },
  tier: {
    auto: {
      title: 'Otomatis',
      subtitle: 'Menyesuaikan dengan kemampuan HP',
      label: 'Otomatis (Menyesuaikan HP)',
    },
    lowEnd: {
      title: 'Hemat Daya',
      subtitle: 'Animasi minimal untuk HP spek ringan',
      label: 'Hemat Daya (HP Spek Ringan)',
    },
    standard: {
      title: 'Standar',
      subtitle: 'Seimbang antara halus dan hemat',
      label: 'Standar (Seimbang)',
    },
    highEnd: {
      title: 'Maksimal',
      subtitle: 'Animasi penuh untuk layar 90/120Hz',
      label: 'Maksimal (90/120Hz)',
    },
  },
  notif: {
    queueTitle: 'Antrean Pengingat Sistem',
    queueDesc:
      'Semua pengingat disinkronkan secara otomatis ke jendela bergulir (rolling window 14 hari) sesuai jadwal kuliah dan tugas terdekat.',
    queueActive: 'Alarm aktif terjadwal:',
    queueCount: '{{count}} Terjadwal',
    testTitle: 'Tes Alarm 1 Menit',
    testDesc:
      'Pastikan perangkatmu dapat membangunkan layar dan membunyikan alarm saat ponsel dalam mode terkunci (Doze mode).',
    testSchedule: 'Jadwalkan Tes Alarm',
    testReschedule: 'Jadwalkan Ulang Tes',
    testDoneTitle: 'Uji Coba Berhasil Dijadwalkan',
    testDoneMessage:
      'Alarm uji coba "{{title}}" telah ditambahkan ke antrean sistem (fire at {{time}}).',
    batteryTitle: 'Pastikan Pengingat Tidak Terlambat',
    batteryDesc:
      'Sistem optimasi baterai Android agresif mematikan proses di latar belakang. Ikuti pengaturan khusus untuk perangkatmu:',
    tipXiaomi:
      'Buka Info Aplikasi > Autostart (Mulai Otomatis) aktifkan. Ubah Penghemat Baterai ke "Tidak ada pembatasan".',
    tipOppo:
      'Pengaturan > Baterai > Penggunaan Baterai Aplikasi > Izinkan aktivitas latar belakang & Izinkan mulai otomatis.',
    tipVivo:
      'Pengaturan > Baterai > Pengelolaan konsumsi daya tinggi di latar belakang > Aktifkan izin untuk aplikasi ini.',
    tipSamsung:
      'Pengaturan > Perawatan Perangkat > Baterai > Batas Penggunaan Latar Belakang > Tambahkan ke "Aplikasi tidak pernah tidur".',
  },
  semesterPage: {
    empty: 'Belum ada semester.',
    setPeriod: 'Atur periode',
    editPeriodLabel: 'Ubah periode {{name}}',
    active: 'Aktif',
    makeActive: 'Jadikan Aktif',
    periodHeading: 'PERIODE SEMESTER',
    start: 'MULAI',
    end: 'SELESAI',
    pickStartLabel: 'Pilih tanggal mulai semester',
    pickEndLabel: 'Pilih tanggal selesai semester',
    newTitle: 'Semester Baru',
    nameHeading: 'NAMA SEMESTER',
    namePlaceholder: 'Contoh: Semester 6 atau Semester Antara',
    nameLabel: 'Nama semester baru',
    makeCurrentActive: 'Jadikan semester aktif saat ini',
    add: 'Tambah Semester Baru',
    deleteTitle: 'Hapus {{name}}?',
    deleteTitleFallback: 'Hapus Semester?',
    deleteWithData:
      'Semester ini memiliki {{courses}} mata kuliah dan {{tasks}} tugas. Seluruh data tersebut akan dihapus secara permanen.',
    deleteEmpty: 'Semester ini belum memiliki data mata kuliah atau tugas.',
    deleteAsk: 'Apakah Anda yakin ingin menghapus semester ini?',
    invalidPeriod: 'Periode semester tidak valid.',
    invalidName: 'Nama semester tidak valid.',
    savePeriodFailed: 'Tidak dapat menyimpan periode semester. Silakan coba lagi.',
    saveFailed: 'Tidak dapat menyimpan semester. Silakan coba lagi.',
    attention: 'Perhatian',
  },
  about: {
    tagline: 'Kawal studimu, tuntas tepat waktu.',
    description:
      'Aplikasi manajemen jadwal dan agenda perkuliahan yang dirancang untuk menjaga ritme belajarmu tetap pada jalurnya. Bebas distraksi, tegas, dan berfokus pada ketepatan waktu.',
    versionLabel: 'Versi',
  },
  actions: {
    save: 'Simpan',
    cancel: 'Batal',
    reset: 'Reset',
    back: 'Kembali',
    delete: 'Hapus',
    restore: 'Pulihkan',
    understood: 'Mengerti',
  },
  priority: {
    low: 'Rendah',
    medium: 'Sedang',
    high: 'Tinggi',
  },
  status: {
    all: 'Semua',
    urgent: 'Mendesak',
    done: 'Selesai',
  },
} as const;
