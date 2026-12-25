(function () {
  document.getElementById('unduh').href = window.KAWAL_CONFIG.unduhUrl;

  const v = new URLSearchParams(location.search).get('v');
  if (v && /^[0-9A-Za-z.\-]{1,20}$/.test(v)) window.KawalStore.setVersi(v);

  const daftar = document.getElementById('tiles');
  window.KAWAL_FITUR.forEach(function (f, i) {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.className = 'tile';
    a.href = 'masukan.html?f=' + f.id;
    const no = document.createElement('span');
    no.className = 'no';
    no.textContent = String(i + 1);
    const teks = document.createElement('div');
    const h = document.createElement('h3');
    h.textContent = f.judul;
    const p = document.createElement('p');
    p.textContent = f.ringkas;
    teks.appendChild(h);
    teks.appendChild(p);
    a.appendChild(no);
    a.appendChild(teks);
    li.appendChild(a);
    daftar.appendChild(li);
  });
})();
