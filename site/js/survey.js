// Halaman masukan.html?f=<id fitur>. Satu halaman = satu fitur.
(function () {
  const FITUR = window.KAWAL_FITUR;
  const SKALA = window.KAWAL_SKALA;
  const MAKS_TEKS = 600;

  const id = new URLSearchParams(location.search).get('f') || FITUR[0].id;
  let idx = FITUR.findIndex(function (f) { return f.id === id; });
  if (idx < 0) idx = 0;
  const fitur = FITUR[idx];
  const tersimpan = (window.KawalStore.ambil().jawaban || {})[fitur.id] || {};

  document.title = fitur.judul + ' | Masukan KAWAL';

  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'text') node.textContent = attrs[k];
      else node.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (c) { node.appendChild(c); });
    return node;
  }

  function skala(nama, label, nilai) {
    const set = el('fieldset', { class: 'q-scale' });
    set.appendChild(el('legend', { class: 'ask', text: label }));
    const grid = el('div', { class: 'scale' });
    for (let n = 1; n <= 5; n++) {
      const input = el('input', { type: 'radio', name: nama, value: String(n), 'aria-label': String(n) });
      if (nilai === n) input.checked = true;
      grid.appendChild(el('label', {}, [input, el('span', { text: String(n) })]));
    }
    set.appendChild(grid);
    const ujung = SKALA[nama];
    set.appendChild(el('div', { class: 'scale-ends' }, [el('span', { text: '1 ' + ujung[0] }), el('span', { text: '5 ' + ujung[1] })]));
    return set;
  }

  // Progres
  const progres = document.getElementById('progress');
  progres.appendChild(el('div', { class: 'label', text: 'FITUR ' + (idx + 1) + ' DARI ' + FITUR.length }));
  const bar = el('div', { class: 'bar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(FITUR.length), 'aria-valuenow': String(idx + 1) });
  bar.appendChild(el('span', { style: 'width:' + Math.round(((idx + 1) / FITUR.length) * 100) + '%' }));
  progres.appendChild(bar);

  // Daftar fitur di samping (tampil di layar lebar): tanda centang untuk yang sudah diisi
  const side = document.getElementById('side');
  side.appendChild(el('h2', { text: 'DAFTAR FITUR' }));
  const olSide = el('ol');
  const semua = (window.KawalStore.ambil().jawaban || {});
  FITUR.forEach(function (f, i) {
    const sudah = !!semua[f.id] && f.id !== fitur.id;
    const attrs = { href: 'masukan.html?f=' + f.id };
    if (f.id === fitur.id) attrs['aria-current'] = 'step';
    if (sudah) attrs.class = 'done';
    const a = el('a', attrs, [
      el('span', { class: 'no', 'aria-hidden': 'true', text: sudah ? '\u2713' : String(i + 1) }),
      el('span', { text: f.judul }),
    ]);
    olSide.appendChild(el('li', {}, [a]));
  });
  side.appendChild(olSide);
  // Pindah lewat daftar samping juga menyimpan jawaban halaman ini
  olSide.addEventListener('click', function (e) {
    const link = e.target.closest('a');
    if (!link) return;
    e.preventDefault();
    pindah(link.getAttribute('href'));
  });

  // Penjelasan fitur
  const info = document.getElementById('info');
  const teks = el('div', { class: 'stack' });
  teks.appendChild(el('span', { class: 'badge', text: 'FITUR' }));
  teks.appendChild(el('h1', { text: fitur.judul }));
  teks.appendChild(el('p', { text: fitur.ringkas }));
  if (fitur.detail.length) {
    const ul = el('ul', { class: 'detail' });
    fitur.detail.forEach(function (d) { ul.appendChild(el('li', { text: d })); });
    teks.appendChild(ul);
  }
  if (fitur.gambar) {
    info.classList.add('has-media');
    info.appendChild(teks);
    info.appendChild(el('div', { class: 'media' }, [el('img', { src: fitur.gambar, alt: 'Tampilan ' + fitur.judul, loading: 'lazy' })]));
  } else {
    info.appendChild(teks);
  }

  // Pertanyaan
  const form = document.getElementById('form');
  form.appendChild(el('div', { class: 'q' }, [skala('puas', fitur.tanya.puas, tersimpan.puas)]));
  form.appendChild(el('div', { class: 'q' }, [skala('nyaman', fitur.tanya.nyaman, tersimpan.nyaman)]));

  const qTeks = el('div', { class: 'q' });
  qTeks.appendChild(el('label', { class: 'ask', for: 'teks', text: fitur.tanya.teks }));
  qTeks.appendChild(el('p', { class: 'hint', text: 'Boleh dikosongkan. Tulis dengan bahasamu sendiri.' }));
  const area = el('textarea', { id: 'teks', maxlength: String(MAKS_TEKS), rows: '4' });
  area.value = tersimpan.teks || '';
  qTeks.appendChild(area);
  const hitung = el('div', { class: 'counter' });
  qTeks.appendChild(hitung);
  form.appendChild(qTeks);
  function perbaruiHitung() { hitung.textContent = area.value.length + ' / ' + MAKS_TEKS; }
  area.addEventListener('input', perbaruiHitung);
  perbaruiHitung();

  function simpan() {
    const pilih = function (nama) {
      const checked = form.querySelector('input[name="' + nama + '"]:checked');
      return checked ? Number(checked.value) : null;
    };
    const nilai = { puas: pilih('puas'), nyaman: pilih('nyaman'), teks: area.value.trim() };
    if (nilai.puas === null && nilai.nyaman === null && !nilai.teks) return;
    window.KawalStore.simpanJawaban(fitur.id, nilai);
  }

  // Navigasi
  const nav = document.getElementById('nav');
  const sebelumnya = FITUR[idx - 1];
  const berikutnya = FITUR[idx + 1];
  function pindah(url) { simpan(); location.href = url; }

  if (sebelumnya) {
    const b = el('button', { type: 'button', class: 'btn ghost', text: 'Kembali' });
    b.addEventListener('click', function () { pindah('masukan.html?f=' + sebelumnya.id); });
    nav.appendChild(b);
  } else {
    nav.appendChild(el('a', { class: 'btn ghost', href: 'index.html', text: 'Kembali' }));
  }
  const lanjut = el('button', { type: 'button', class: 'btn', text: berikutnya ? 'Lanjut' : 'Tinjau & kirim' });
  lanjut.addEventListener('click', function () {
    pindah(berikutnya ? 'masukan.html?f=' + berikutnya.id : 'selesai.html');
  });
  nav.appendChild(lanjut);
})();
