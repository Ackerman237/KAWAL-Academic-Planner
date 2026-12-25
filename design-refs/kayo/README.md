# Kayo, maskot KAWAL

Acuan animasi yang disetujui pemilik sebagai contoh (2026-12-25). Sudah dipasang ke app pada tanggal yang sama.

- `contoh.html`: sumber gerak (canvas), fungsi murni dari waktu. `frameFirst` = pembuka sebelum isi data diri, `frame` = cerita, `#about` = halaman Tentang.
- `contoh-pose.html`: usulan Kayo di seluruh app (pose, layar, transisi dua sisi, elus, bingkai). Belum disetujui; rencananya di `docs/notes/rencana-kayo-di-app.md`.
- `contoh-alarm.html`: storyboard bergerak Kayo di layar alarm penuh (teriak, menggedor, isi balon). Disetujui 2026-12-25 dengan tangan kawat spiral; terpasang di `KayoAlarmView.kt`.
- `susun-suara.py <root>`: menyusun `suara-pertama.wav` dan `suara-cerita.wav` dari `assets/sounds` (CC0) dan sintesis.
- `bangun.py <root>`: menanam font dan suara ke `cerita-pembuka-kawal.html`. Jalankan `susun-suara.py` lebih dulu; ganti nama `contoh.html` menjadi `story_src.html`.

Nama: KAWAL + koyomi (kalender, bahasa Jepang); bunyinya seperti "Kak, ayo!".
Splash harian tetap logo K tanpa mata dan tanpa suara.

## Di app
- Gerak: `src/domain/kayo.ts` (tubuh dan mata), `splashOpening.ts` (pembuka), `splashStory.ts` (cerita).
- Tampilan: `src/screens/splash/components/` (`SplashOpening`, `SplashStory`, `KayoFigure`, `KayoBubble`); perkenalan di `src/screens/settings/about/components/KayoHello.tsx`.
- Suara: `src/features/sound/kayoSound.ts`. Gambar baru mulai setelah suaranya terdengar, supaya bersamaan. Diam bila paket suara dimatikan.
- Pembuka hanya tampil selama data diri belum selesai diisi. Cerita tampil sekali, dan bisa diputar lagi dari Tentang KAWAL.
- Sapaan di atas tombol berulang tiap 12 detik; hanya putaran pertama yang bersuara.
