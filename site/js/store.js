// Penyimpanan jawaban sementara di peramban (localStorage). Tidak ada yang dikirim sebelum pengguna menekan "Kirim".
(function () {
  const KEY = 'kawal-masukan-v1';

  function aman(fn, cadangan) {
    try { return fn(); } catch (e) { return cadangan; }
  }

  function baca() {
    return aman(function () {
      const mentah = localStorage.getItem(KEY);
      const data = mentah ? JSON.parse(mentah) : null;
      return data && typeof data === 'object' ? data : { versi: '', jawaban: {} };
    }, { versi: '', jawaban: {} });
  }

  function tulis(data) {
    aman(function () { localStorage.setItem(KEY, JSON.stringify(data)); });
  }

  window.KawalStore = {
    ambil: baca,
    simpanJawaban: function (id, nilai) {
      const data = baca();
      data.jawaban[id] = nilai;
      tulis(data);
    },
    setVersi: function (versi) {
      const data = baca();
      data.versi = versi;
      tulis(data);
    },
    hapus: function () { aman(function () { localStorage.removeItem(KEY); }); },
  };
})();
