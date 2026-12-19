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

// Tanya jawab umum (tampil di beranda dan halaman masukan).
window.KAWAL_FAQ = [
  {
    t: 'Apa itu KAWAL?',
    j: 'KAWAL adalah aplikasi jadwal dan tugas untuk mahasiswa. Isinya jadwal kuliah berulang, ujian, praktikum, tugas dengan tenggat, dan pengingat alarm, semuanya dalam satu aplikasi. Namanya dari kata "kawal": menjaga dan mendampingi supaya semua tuntas tepat waktu.',
  },
  {
    t: 'Siapa yang cocok memakai KAWAL?',
    j: 'Mahasiswa yang ingin mengatur jadwal kuliah, ujian, dan tugas tanpa ribet. Cocok juga untuk siapa saja yang butuh pengingat jadwal mingguan yang rapi.',
  },
  {
    t: 'Apakah KAWAL gratis? Ada iklan atau pelacak?',
    j: 'Tidak ada iklan dan tidak ada pelacak. Datamu tersimpan di HP sendiri.',
  },
  {
    t: 'Perlu internet untuk memakainya?',
    j: 'Tidak. KAWAL berjalan offline, termasuk alarm pengingat. Internet hanya dipakai saat kamu memeriksa atau mengunduh pembaruan.',
  },
  {
    t: 'Di perangkat apa KAWAL bisa dipasang?',
    j: 'KAWAL dibagikan sebagai berkas APK untuk HP Android. Pemasangan langsung dari dalam aplikasi hanya tersedia di Android.',
  },
  {
    t: 'Bagaimana cara memasang KAWAL pertama kali?',
    j: 'Tekan tombol "Unduh aplikasi" di halaman ini, lalu unduh berkas APK dari rilis terbaru. Buka berkasnya di HP. Kalau Android meminta izin memasang dari sumber ini, izinkan, lalu lanjutkan pemasangan.',
  },
  {
    t: 'Bagaimana cara memperbarui KAWAL?',
    j: 'Ada dua cara. Pertama, saat versi baru tersedia, popup "Pembaruan Tersedia" muncul ketika aplikasi dibuka, dan titik merah tampil di Beranda. Tekan "Unduh & pasang". Kedua, buka Pengaturan lalu Tentang, kemudian pilih "Periksa pembaruan". Kalau pemasangan langsung gagal, tekan "Buka di GitHub" dan pasang APK-nya secara manual.',
  },
  {
    t: 'Apakah data saya hilang kalau memperbarui aplikasi?',
    j: 'Tidak, memasang versi baru di atas versi lama tidak menghapus datamu. Meski begitu, sebaiknya buat cadangan dulu sebelum memperbarui. Jangan hapus aplikasinya (uninstall) sebelum membuat cadangan, karena itu menghapus semua datamu.',
  },
  {
    t: 'Bagaimana cara membuat dan memulihkan cadangan?',
    j: 'Buka Pengaturan lalu menu Cadangan. Cadangan disimpan sebagai berkas .kbk yang bisa kamu simpan atau kirim ke tempat lain. Untuk memulihkan di HP baru, pasang KAWAL, lalu pilih berkas .kbk tadi di menu yang sama.',
  },
  {
    t: 'Bagaimana kalau jadwal kuliah bentrok?',
    j: 'KAWAL mendeteksi bentrok jadwal secara otomatis dan menampilkan peringatan sebelum kamu menyimpan kegiatan baru, jadi kamu bisa menyesuaikannya lebih awal.',
  },
  {
    t: 'Alarm pengingat tidak berbunyi, apa yang harus dicek?',
    j: 'Pastikan izin notifikasi dan alarm untuk KAWAL sudah diberikan, serta penghematan baterai tidak membatasi aplikasi. Di beberapa merek HP, aplikasi perlu diizinkan berjalan di latar belakang. Kalau masih bermasalah, ceritakan kejadiannya di halaman masukan Pengingat Alarm, lengkap dengan merek dan versi Android HP-mu.',
  },
  {
    t: 'Data apa yang dikirim lewat form masukan ini?',
    j: 'Hanya nilai 1 sampai 5 dan teks yang kamu tulis sendiri. Tidak ada nama, email, atau data pribadi yang diminta. Tidak ada yang dikirim sebelum kamu menekan tombol Kirim di akhir.',
  },
  {
    t: 'Saya belum pernah memakai sebagian fitur. Apakah harus diisi semua?',
    j: 'Tidak. Lewati saja fitur yang belum pernah kamu pakai. Jawaban yang kosong tidak dikirim.',
  },
  {
    t: 'Menemukan bug atau punya ide fitur, ke mana melapornya?',
    j: 'Tulis di kolom pendapat pada halaman fitur yang bersangkutan, atau di halaman Kesan Keseluruhan untuk hal yang umum. Semakin jelas langkah kejadiannya, semakin mudah diperbaiki.',
  },
];

// Label ujung skala 1 sampai 5.
window.KAWAL_SKALA = {
  puas: ['Kecewa', 'Sangat puas'],
  nyaman: ['Membingungkan', 'Sangat nyaman'],
};
