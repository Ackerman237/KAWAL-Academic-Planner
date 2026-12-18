// Daftar halaman masukan. Satu fitur = satu halaman. Teks fitur diambil dari README aplikasi.
window.KAWAL_FITUR = [
  {
    id: 'beranda',
    judul: 'Beranda',
    gambar: 'img/home.jpeg',
    ringkas: 'Layar pertama yang kamu lihat: ringkasan hari ini dalam satu pandangan.',
    detail: [
      'Tanggal hari ini dan banner peringatan kalau ada tugas yang terlambat.',
      'Strip minggu berjalan untuk melihat posisi hari ini.',
      'Kegiatan hari ini dan tenggat terdekat dalam satu layar.',
    ],
    tanya: {
      puas: 'Seberapa puas kamu dengan ringkasan di Beranda?',
      nyaman: 'Seberapa nyaman kamu membaca dan memahami isi Beranda?',
      teks: 'Informasi apa yang kurang, berlebihan, atau membingungkan di Beranda?',
    },
  },
  {
    id: 'agenda',
    judul: 'Agenda & Kalender',
    gambar: 'img/agenda.jpeg',
    ringkas: 'Semua kegiatan kuliahmu di satu linimasa, dengan tampilan minggu dan bulan.',
    detail: [
      'Tampilan minggu dan bulan, dengan penanda kegiatan per hari.',
      'Deteksi bentrok jadwal secara instan, jadi kamu tahu sebelum terlambat.',
      'Linimasa vertikal yang bisa dipindai cepat.',
    ],
    tanya: {
      puas: 'Seberapa puas kamu dengan Agenda dan Kalender?',
      nyaman: 'Seberapa nyaman berpindah antara tampilan minggu, bulan, dan harian?',
      teks: 'Apa yang sulit ditemukan atau terasa tidak pas saat memakai Agenda? Ceritakan juga peringatan bentrok jadwal kalau pernah muncul.',
    },
  },
  {
    id: 'jadwal-kuliah',
    judul: 'Jadwal Kuliah Berulang',
    gambar: null,
    ringkas: 'Masukkan jadwal mingguan sekali, lalu aplikasi mengulangnya sendiri tiap minggu.',
    detail: [
      'Jadwal mingguan per mata kuliah: hari, jam, dan ruang.',
      'Pengecualian untuk libur, kelas pengganti, dan kuliah ditiadakan.',
      'Tidak perlu mengisi ulang tiap pekan.',
    ],
    tanya: {
      puas: 'Seberapa puas kamu dengan cara membuat jadwal kuliah berulang?',
      nyaman: 'Seberapa nyaman mengisi jadwal, termasuk mengatur libur atau kelas pengganti?',
      teks: 'Bagian mana saat mengisi jadwal yang terasa ribet atau tidak jelas?',
    },
  },
  {
    id: 'tugas',
    judul: 'Tugas & Tenggat',
    gambar: 'img/tugas.jpeg',
    ringkas: 'Pelacak tugas, laporan, kuis, dan PR yang dikelompokkan menurut urgensi.',
    detail: [
      'Hitung mundur tenggat dan penanda terlambat.',
      'Perpanjangan cepat +1 hari saat tenggat bergeser.',
      'Tugas dikelompokkan sesuai seberapa mendesak.',
    ],
    tanya: {
      puas: 'Seberapa puas kamu dengan pelacak tugas?',
      nyaman: 'Seberapa nyaman menambah, menyelesaikan, dan memperpanjang tugas?',
      teks: 'Apakah pengelompokan urgensi dan hitung mundur sudah membantumu? Apa yang masih kurang?',
    },
  },
  {
    id: 'ujian-aktivitas',
    judul: 'Ujian, Praktikum & Aktivitas Pribadi',
    gambar: null,
    ringkas: 'Kegiatan satu kali dan kegiatan di luar kuliah ikut tampil bersama jadwalmu.',
    detail: [
      'Ujian dan praktikum sebagai agenda khusus yang ikut dicek bentrok.',
      'Aktivitas pribadi seperti belajar mandiri, rapat, atau organisasi.',
      'Pengingat bawaan 30 menit sebelum mulai.',
    ],
    tanya: {
      puas: 'Seberapa puas kamu dengan pengelolaan ujian, praktikum, dan aktivitas pribadi?',
      nyaman: 'Seberapa nyaman menambahkannya ke jadwal?',
      teks: 'Jenis kegiatan apa yang masih belum bisa kamu catat dengan baik?',
    },
  },
  {
    id: 'alarm',
    judul: 'Pengingat Alarm',
    gambar: null,
    ringkas: 'Alarm di perangkat yang berbunyi tepat waktu, tanpa perlu internet.',
    detail: [
      'Alarm terjadwal di HP, mengikuti zona waktu setempat.',
      'Jendela pengingat 14 hari ke depan agar kuota alarm sistem Android aman.',
      'Berbunyi walau aplikasi tidak sedang dibuka.',
    ],
    tanya: {
      puas: 'Seberapa puas kamu dengan pengingat alarmnya?',
      nyaman: 'Seberapa nyaman mengatur dan menerima alarm (waktu, suara, izin)?',
      teks: 'Pernahkah alarm terlambat, tidak bunyi, atau terlalu mengganggu? Ceritakan kejadiannya.',
    },
  },
  {
    id: 'mata-kuliah',
    judul: 'Mata Kuliah & Semester',
    gambar: 'img/mata-kuliah.jpeg',
    ringkas: 'Kartu tiap mata kuliah dengan dosen, ruang, dan SKS, per semester.',
    detail: [
      'Kartu mata kuliah berisi dosen, ruang, dan SKS.',
      'Total SKS per semester dan pilihan semester.',
      'Salin rencana semester untuk mempercepat semester baru.',
    ],
    tanya: {
      puas: 'Seberapa puas kamu dengan pengelolaan mata kuliah dan semester?',
      nyaman: 'Seberapa nyaman mengatur mata kuliah, SKS, dan berpindah semester?',
      teks: 'Informasi apa tentang mata kuliah yang ingin kamu catat tapi belum ada tempatnya?',
    },
  },
  {
    id: 'cadangan',
    judul: 'Data Offline, Cadangan & Tampilan',
    gambar: 'img/setting.jpeg',
    ringkas: 'Data tersimpan di HP sendiri, tanpa iklan dan pelacak, lengkap dengan cadangan.',
    detail: [
      'Semua data di perangkat, aplikasi tetap jalan tanpa internet.',
      'Cadangan ke berkas .kbk yang bisa dipulihkan.',
      'Tema terang dan gelap, serta mode hemat untuk HP lawas.',
    ],
    tanya: {
      puas: 'Seberapa puas kamu dengan penyimpanan data, cadangan, dan pengaturan tampilan?',
      nyaman: 'Seberapa nyaman membuat cadangan dan memulihkannya?',
      teks: 'Apakah kamu merasa datamu aman? Bagaimana performa aplikasi di HP-mu?',
    },
  },
  {
    id: 'kesan-umum',
    judul: 'Kesan Keseluruhan',
    gambar: 'img/onboarding.jpeg',
    ringkas: 'Terakhir: bagaimana KAWAL secara keseluruhan bagimu.',
    detail: [],
    tanya: {
      puas: 'Secara keseluruhan, seberapa puas kamu dengan KAWAL?',
      nyaman: 'Secara keseluruhan, seberapa nyaman kamu memakainya setiap hari?',
      teks: 'Apa satu hal yang paling kamu suka, dan satu hal yang paling perlu diperbaiki?',
    },
  },
];

// Label ujung skala 1 sampai 5.
window.KAWAL_SKALA = {
  puas: ['Kecewa', 'Sangat puas'],
  nyaman: ['Membingungkan', 'Sangat nyaman'],
};
