// Header dan footer yang sama untuk semua halaman (ditulis sekali di sini).
(function () {
  const header = document.getElementById('top');
  if (header) {
    header.innerHTML =
      '<div class="wrap wide">' +
      '<a class="brand" href="index.html"><img src="img/logo.svg" alt="" width="36" height="36"><span>KAWAL</span></a>' +
      '<span class="tag">Kawal studimu, tuntas tepat waktu.</span>' +
      '</div>';
  }
  const footer = document.getElementById('foot');
  if (footer) {
    footer.innerHTML =
      '<div class="wrap wide">KAWAL Academic Planner. Masukanmu hanya dipakai untuk memperbaiki aplikasi. ' +
      'Tidak ada nama, email, atau data pribadi yang diminta.</div>';
  }
})();
