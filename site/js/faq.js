// Tanya jawab: dirender dari window.KAWAL_FAQ ke elemen #faq (kalau ada di halaman).
(function () {
  const wadah = document.getElementById('faq');
  if (!wadah || !window.KAWAL_FAQ) return;
  window.KAWAL_FAQ.forEach(function (item) {
    const d = document.createElement('details');
    d.className = 'faq-item';
    const s = document.createElement('summary');
    s.textContent = item.t;
    const p = document.createElement('p');
    p.textContent = item.j;
    d.appendChild(s);
    d.appendChild(p);
    wadah.appendChild(d);
  });
})();
