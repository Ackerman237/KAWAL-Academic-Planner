# Sesi: batalkan dan pindahkan pertemuan, tahap 1.4 (Figma "New KAWAL")

| Frame | Node |
|---|---|
| Sesi 1 Pengaturan jadwal sesi | 26:11503 (lembar 26:11680) |
| Sesi 2 Pindahkan pertemuan | 26:11719 |
| Sesi 3 Kartu pertemuan (keadaan) | 26:11770 |
| Sesi 4 Sesi sudah dipindahkan | 26:11809 (lembar 26:11986) |
| Kalender (atur bentrok) | 34:2305 (tombol Pindahkan 34:2314) |

## Perilaku (docs/notes/audit-layar-dan-pindah-pertemuan.md bagian 4)
- Berlaku untuk satu pertemuan; jadwal rutin tidak berubah. Pengecualian disimpan pada tanggal ASAL.
- "Online" disimpan sebagai ruang "Online · <platform>", catatan di `note`.
- Batalkan dan pindahkan saling meniadakan; "Kembalikan" menghapus pengecualian.
- Bentrok di tanggal tujuan hanya memperingatkan.
- Sesi yang sudah lewat tidak bisa dibatalkan, dipindah, atau dikembalikan.
- Pengingat dijadwalkan ulang; Beranda memakai penanda DIPINDAH/ONLINE yang sama.

## Belum ada di frame, disusun dari bagian yang ada (perlu disetujui pemilik)
- Lembar untuk pertemuan yang DIBATALKAN: susunan Sesi 4 dengan penanda DIBATALKAN dan tombol "Kembalikan ke Jadwal Semula".
- Masuk ke Sesi 1 lewat tombol di detail jadwal, berlabel "Batalkan atau pindahkan" (keputusan pemilik; frame 16:2204 masih "Batalkan hari ini").
- Warna gelap untuk biru "online": memakai textMuted dan surfaceSunken.
- Mode "Ruang" memakai label kolom "Ruang".
- Tanggal baru yang sudah lewat ditolak, supaya pertemuan tidak terkunci.

## Belum dibuat
- Penanda PENGGANTI (Sesi 3): app belum punya konsep kelas pengganti.
- Pemilih tanggal dan jam masih gaya lama (tahap 2.1); peringatan bentrok masih gaya lama.
