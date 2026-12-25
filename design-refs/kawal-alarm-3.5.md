# Notifikasi, Nada, dan layar alarm (tahap 3.5)

Figma "New KAWAL": `24:9648`/`24:9678` (layar alarm), `24:9708` (notifikasi Android), `24:9742` (Nada & Layar Alarm), `24:9836`/`24:9876`/`24:9933` (Notifikasi). Catatan perilaku: `docs/notes/layar-kelompok-1-alarm.md`.

Angka: `KAWAL_NOTIF`, `KAWAL_ALARM` (`tokens.ts`); layar alarm native di `AlarmActivity.kt`, `KayoAlarmView.kt` (gambar) dan `KayoTimeline.kt` (gerak dan getar; acuan `design-refs/kayo/contoh-alarm.html`), warna di `res/values/kawal_alarm.xml`.

## Keputusan pemilik (2026-12-24)
- Alarm yang dibiarkan berbunyi 60 detik, lalu jadi notifikasi biasa (Tunda, Buka).
- Sakelar "Alarm layar penuh" mati: tetap bunyi dan getar, hanya notifikasi.
- "Tes alarm 1 menit" tampil untuk semua pengguna.
- Sakelar "Suara KAWAL" hanya membuka-tutup daftar.

Tunda 5 menit (jadwal) dan 10 menit (tugas), sesuai frame.

## Tidak ada di frame
- Nada HP yang terpilih ditandai centang menggantikan panah.
- Pratinjau layar alarm: chip atas berbunyi "PRATINJAU"; semua tombol hanya menutup.
- Dialog izin layar penuh dan dialog galat berkas suara memakai `AppDialog`.
- Tes alarm berhasil memberi notifikasi kecil (bukan dialog).

## Berbeda dari frame
- Kartu notifikasi Android digambar sistem; hanya judul, isi, dan tombolnya yang diatur.
- Ikon kecil notifikasi masih ikon sistem (menunggu logo monokrom, tahap 4.1).
- Judul dialog memakai 18, frame 19.
- Logo di layar alarm berupa PNG ekspor `24:9649`.

## Belum dicek di perangkat
Tampilan semua layar di atas, serta bunyi, berhenti 60 detik, Tunda, dan sakelar layar penuh.
