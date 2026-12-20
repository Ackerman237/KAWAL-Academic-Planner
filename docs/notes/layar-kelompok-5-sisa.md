# Layar kelompok 5: sisa (usulan)

Digambar 2026-12-20 di Figma "New KAWAL", Page 1, baris y16000 (x20400, jarak 430).

| # | Layar | Id Figma | Isi |
|---|---|---|---|
| 1 | Lain 1 Kalender kosong | `31:974` | kalender tanpa titik jadwal, kartu "Belum ada jadwal" dengan ikon kalender, satu kalimat, dan tombol "Tambah jadwal" |
| 2 | Lain 2 Onboarding 4 Sekolah (pelajar) | `31:1191` | "Sekolahmu di mana?": Nama sekolah, Jurusan atau peminatan, NIS (semua opsional); varian pelajar dari langkah Kampus |
| 3 | Lain 3 Lembar foto profil | `31:1231` | lembar di atas Data diri: Ambil foto, Pilih dari galeri, Pakai inisial saja, Hapus foto saat ini (merah) |
| 4 | Lain 4 Pengaturan (baris Bantuan) | `31:1345` | baris baru "Bantuan: Tur, tips, dan panduan fitur" (ikon tanda tanya) di atas Tentang |

Catatan perilaku:
- Kalender kosong hanya muncul bila semester belum punya jadwal; tombol membuka form Tambah jadwal.
- Lembar foto dipakai di onboarding langkah 6 dan di Data diri; "Hapus foto" hanya tampil bila sudah ada foto. Izin kamera dan galeri diminta saat dipilih pertama kali.
- Baris Bantuan membuka pusat bantuan tutorial (lihat `tutorial-rencana.md`): ulangi tur awal, daftar tips, panduan.
- Layar "pilih kelas atau semester baru" (naik kelas) tidak digambar; dibuat bila diminta, polanya mengikuti layar jenjang (y6000).
- Teks baru yang perlu kunci i18n: "Belum ada jadwal", "Tambah jadwal", "Sekolahmu di mana?", "Nama sekolah", "Jurusan atau peminatan", "NIS", "Foto profil", "Ambil foto", "Hapus foto saat ini", "Bantuan", "Tur, tips, dan panduan fitur".
