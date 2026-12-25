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

  const versi = document.getElementById('versi');
  const pilihan = CONFIG.versi.slice();
  if (data.versi && data.versi !== 'tidak tahu' && pilihan.indexOf(data.versi) < 0) pilihan.unshift(data.versi);
  versi.add(new Option('Pilih versi', ''));
  pilihan.forEach(function (v) { versi.add(new Option('Versi ' + v, v)); });
  versi.add(new Option('Tidak tahu', 'tidak tahu'));
  versi.value = data.versi || '';
  versi.addEventListener('change', function () { window.KawalStore.setVersi(versi.value); });

  if (terisi.length === 0) {
    tombol.disabled = true;
    status.className = 'note';
    status.textContent = 'Belum ada jawaban. Isi minimal satu fitur dulu, ya.';
  }

  tombol.addEventListener('click', function () {
    if (perangkap && perangkap.value) return;
    if (!CONFIG.supabaseUrl || !CONFIG.supabaseAnonKey) {
      status.className = 'alert';
      status.textContent = 'Penyimpanan belum disambungkan, jadi masukan belum terkirim. Jawabanmu tetap aman di peramban ini.';
      return;
    }
    if (!versi.value) {
      status.className = 'alert';
      status.textContent = 'Pilih dulu versi KAWAL yang kamu pakai.';
      versi.focus();
      return;
    }
    tombol.disabled = true;
    status.className = 'note';
    status.textContent = 'Mengirim...';

    const badan = {
      versi_app: versi.value,
      jawaban: jawaban,
    };

    fetch(CONFIG.supabaseUrl.replace(/\/$/, '') + '/rest/v1/' + CONFIG.tabel, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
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
