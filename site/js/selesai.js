// Halaman selesai.html: ringkasan jawaban dan pengiriman ke Supabase (hanya setelah tombol ditekan).
(function () {
  const FITUR = window.KAWAL_FITUR;
  const CONFIG = window.KAWAL_CONFIG;
  const data = window.KawalStore.ambil();
  const jawaban = data.jawaban || {};

  const daftar = document.getElementById('ringkasan');
  const terisi = FITUR.filter(function (f) { return jawaban[f.id]; });

  FITUR.forEach(function (f) {
    const j = jawaban[f.id];
    const li = document.createElement('li');
    const kiri = document.createElement('a');
    kiri.href = 'masukan.html?f=' + f.id;
    kiri.textContent = f.judul;
    const kanan = document.createElement('span');
    kanan.textContent = j
      ? 'Puas ' + (j.puas || '-') + ' / Nyaman ' + (j.nyaman || '-') + (j.teks ? ' / ada catatan' : '')
      : 'dilewati';
    if (!j) kanan.className = 'skip-val';
    li.appendChild(kiri);
    li.appendChild(kanan);
    daftar.appendChild(li);
  });

  const tombol = document.getElementById('kirim');
  const status = document.getElementById('status');
  const perangkap = document.getElementById('website');

  if (terisi.length === 0) {
    tombol.disabled = true;
    status.className = 'note';
    status.textContent = 'Belum ada jawaban. Isi minimal satu fitur dulu, ya.';
  }

  tombol.addEventListener('click', function () {
    if (perangkap && perangkap.value) return; // jebakan bot
    if (!CONFIG.supabaseUrl || !CONFIG.supabaseAnonKey) {
      status.className = 'alert';
      status.textContent = 'Penyimpanan belum disambungkan, jadi masukan belum terkirim. Jawabanmu tetap aman di peramban ini.';
      return;
    }
    tombol.disabled = true;
    status.className = 'note';
    status.textContent = 'Mengirim...';

    const badan = {
      versi_app: data.versi || 'tidak diketahui',
      jawaban: jawaban,
    };

    fetch(CONFIG.supabaseUrl.replace(/\/$/, '') + '/rest/v1/' + CONFIG.tabel, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        // Kunci sb_publishable_... bukan JWT: kirim hanya lewat header apikey.
        apikey: CONFIG.supabaseAnonKey,
        Prefer: 'return=minimal',
      },
      body: JSON.stringify(badan),
    }).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      window.KawalStore.hapus();
      document.getElementById('sebelum').hidden = true;
      document.getElementById('sesudah').hidden = false;
    }).catch(function () {
      tombol.disabled = false;
      status.className = 'alert';
      status.textContent = 'Gagal mengirim. Periksa koneksi lalu coba lagi. Jawabanmu belum hilang.';
    });
  });
})();
