# Tahap 4.7: Masukan (laporkan masalah, beri saran)

Tidak ada frame Figma. Pemilik meminta langsung dibuat dengan konsep aplikasi sekarang (2026-12-24), jadi layar ini disusun dari warna, huruf, dan bentuk komponen `src/components/ui/kawal/` yang sudah ada.

- Pintu masuk: Pengaturan > Bantuan > grup MASUKAN (Laporkan masalah, Beri saran). Rute `/settings/feedback?kind=bug|idea`.
- Susunan: dua kartu pilihan (Masalah, Saran), kisi ikon 4x2 "Bagian mana?" (opsional), satu kartu berisi dua isian, tombol kirim tetap di bawah. Saat keyboard terbuka tombol kirim menepi dan isian digeser ke atas.

## Keputusan pemilik (2026-12-24)
- **Tidak boleh ada info HP pengguna** (merek, tipe, versi Android) di laporan. Yang ikut hanya tulisan pengguna dan versi KAWAL.
- **Tombol Kirim** nantinya langsung ke server khusus milik KAWAL. Backend dikerjakan setelah aplikasi selesai. Tempat menyambungkannya: `sendToServer` di `src/services/feedbackService.ts`; sekarang selalu `unavailable`, dan layar menampilkan "Belum bisa kirim langsung".
- **Kirim lewat** (aplikasi lain, GitHub) terpisah di titik tiga kanan atas, tidak muncul saat menekan Kirim.
- **Tentang KAWAL** hanya di kartu profil, dihapus dari Pengaturan. Titik merah pembaruan: foto profil di Beranda, baris Tentang di kartu profil, lalu "Periksa pembaruan". Ini menggantikan jalur lama lewat Pengaturan (`20:2985`, `20:3072`).

## Tersambung (2026-12-25)
- Tombol Kirim menambah satu baris ke tabel Supabase `masukan` yang juga dipakai situs (`site/`), tanpa mengubah tabel atau aturannya. Konfigurasi: `src/config/feedbackServer.ts`; pengirim: `src/services/feedbackApi.ts`. Ini menggantikan rencana server khusus.
- Kolom `versi_app` diisi "<versi> (aplikasi)" supaya terbedakan dari kiriman situs. Laporan dan saran masuk dengan kunci `masalah` dan `saran` tanpa nilai; penilaian memakai id fitur situs.
- Pilihan ketiga **Nilai** (tanpa frame Figma, memakai gaya layar ini): kisi 3x3 sembilan fitur situs, dua skala 1 sampai 5 (puas, nyaman), satu isian pendapat.