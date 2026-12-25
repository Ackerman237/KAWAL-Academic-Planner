# Rencana onboarding KAWAL (usulan, belum disetujui)

Dibuat 2026-12-20. Diagram: frame Figma `Alur onboarding (rencana)` `22:6249` (x20400 y3400).
Konteks kode sekarang: `src/screens/onboarding/OnboardingScreen.tsx` hanya 3 langkah (pilih semester, fitur, ringkasan), semua bisa dilewati; `onboardingRepo` hanya menyimpan penanda selesai. Belum ada data profil (nama, jenjang, dll.). Onboarding baru mengisi data itu sekali, lalu dipakai otomatis di seluruh app.

## Aturan pemilik
- Yang benar-benar harus diisi: TANPA tombol Lewati; tombol Lanjut tetap mati sampai terisi valid.
- Yang boleh kosong: ada tombol Lewati.
- (Catatan: pesan pemilik menulis "tidak apa-apa kamu tambahkan tombol skip" untuk yang wajib; saya baca sebagai "jangan tambahkan". Mohon dikoreksi bila salah.)
- Tombol Kembali selalu ada (kecuali langkah 1). Jawaban tersimpan per langkah (draf) supaya bila app ditutup di tengah, onboarding lanjut dari langkah terakhir.

**Keputusan pemilik (2026-12-20)**: hanya NAMA PANGGILAN yang wajib; nama lengkap tidak ditanya di onboarding, diisi nanti lewat "Lengkapi data diri" dari profil. Tampilan layar ada di `onboarding-layar.md`. Tabel di bawah masih versi awal (langkah 3 campuran sudah tidak berlaku).

## Langkah
| # | Layar | Isi | Status |
|---|---|---|---|
| 1 | Kamu siapa? | dua kartu besar: Pelajar, Mahasiswa | Wajib |
| 2 | Kelas atau semester | Pelajar: pilih jenjang (SD, SMP, SMA, SMK) lalu kelas (SD 1-6, SMP 7-9, SMA/SMK 10-12). Mahasiswa: semester 1-14 | Wajib |
| 3 | Nama | Nama panggilan (dipakai sapaan dan inisial avatar), Nama lengkap (kartu profil) | Campuran: panggilan WAJIB, lengkap OPSIONAL (usulan; bila lengkap kosong, kartu profil memakai panggilan) |
| 4 | Sekolah atau kampus | nama sekolah/kampus, jurusan/prodi (mahasiswa), NIS/NIM | Opsional |
| 5 | Periode berjalan | nama dibuat otomatis (Semester 5 / Kelas 8), tanggal mulai dan selesai dengan usulan bawaan | Opsional (bila dilewati, dipakai usulan bawaan, tanggal bisa diatur nanti) |
| 6 | Foto profil | pilih foto; tanpa foto = inisial nama panggilan | Opsional |
| 7 | Pengingat | izin notifikasi dan alarm (bisa diatur nanti di Pengaturan) | Opsional ("Nanti saja") |
| 8 | Siap! | ringkasan pilihan, tombol Mulai ke Beranda | Wajib (tombol Mulai) |

## Terisi otomatis dari jawaban
- Sapaan di Beranda ("Selamat siang Fifi") dan inisial avatar dari nama panggilan.
- Kartu profil: nama lengkap (atau panggilan), jenjang, kelas/semester, sekolah/kampus, NIS/NIM.
- Istilah per jenjang (keputusan sebelumnya): Pelajaran vs Mata kuliah, Tahun ajaran vs Semester, Guru vs Dosen.
- Periode aktif pertama dibuat otomatis (semester/tahun ajaran dengan tanggalnya), jadi layar Semester dan Beranda langsung berisi.
- Status pengingat di Pengaturan (izin sudah/belum).

## Validasi dan hal kecil
- Nama panggilan: 1 sampai 20 karakter setelah dipotong spasi; nama lengkap: 2 sampai 60 karakter. Tidak boleh hanya spasi.
- Mengubah jenjang di Pengaturan nanti mengganti istilah; perlu peringatan bila ada data yang istilahnya berbeda.
- Semester 1-14: usulan; mahasiswa program lain (D3, S2) memakai rentang sama.
- Hemat gerak dan akses (aksesibilitas): label untuk tiap pilihan, fokus keyboard turun otomatis ke kolom pertama.
- Tampilan: gaya baru (krem + hijau tua, Poppins), kartu pilihan besar seperti layar Tampilan (terpilih = latar primary-soft dan bingkai primary).

## Perubahan kode nanti (belum dikerjakan)
- Model baru `profile` di `src/domain/` dan penyimpanan di `src/data/repositories/profileRepo.ts` (bukan di layar). Konstanta daftar jenjang/kelas di `src/data/`.
- `OnboardingScreen.tsx` ditulis ulang per langkah (komponen di `src/screens/onboarding/components/`, gaya di `onboarding.styles.ts`), memakai komponen `ui/` yang ada.
- Hubungkan ke pembuatan semester pertama (repositori semester), sapaan Beranda, dan kartu profil.
- Lisensi/lokal: teks di `id.ts` dan `en.ts`.

## Pertanyaan untuk pemilik
1. Nama panggilan wajib dan nama lengkap opsional, atau sebaliknya?
2. Pelajar: apakah perlu pilih jenjang sekolah (SD/SMP/SMA/SMK) dulu sebelum kelas?
3. Langkah 7 (izin pengingat) di onboarding, atau tunggu sampai pertama kali butuh?
4. Mau saya gambar layar-layarnya (satu per satu) di Figma?
