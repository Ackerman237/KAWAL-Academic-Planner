# Notifikasi kecil setelah simpan

Tidak ada frame Figma. Disetujui pemilik 2026-12-24.

## Alur (sama untuk semua form)
Tekan simpan → form langsung tertutup → layar tujuan menampilkan notifikasi kecil → hilang sendiri setelah 3 detik. Berlaku untuk tambah dan ubah: tugas, jadwal, ujian, praktikum, aktivitas, mata kuliah, semester.

Dialog konfirmasi (hapus, batal isi, jadwal bentrok) dan dialog gagal tetap ada.

## Gaya
Pil `primary`, teks `onPrimary` DM Sans SemiBold 14, centang 18, padding 12/20, bayangan `floating`. Posisi di tengah, di atas navbar dan tombol tambah.

## Pemakaian
`showToast(t('toast.…'))` dari `src/features/feedback/toast.ts`. `AppToastHost` dipasang sekali di `app/_layout.tsx`.

## Kegagalan (2026-12-25)
Pil berwarna `danger` (merah), ikon segitiga peringatan menggantikan centang: `showToast(pesan, 'alert')`. Dipakai untuk izin ditolak dan aksi yang gagal.
