# Logo, ikon peluncur, splash harian (tahap 4.1)

Figma "New KAWAL": master `Logo E master (kalender)`, `22:6028` (ikon), `22:6109` (splash harian). Catatan: `docs/notes/ikon-peluncur-dan-splash-harian.md`.

Geometri logo dan kata KAWAL ada di `src/domain/logoMark.ts`; hurufnya dari `Fredoka_700Bold.ttf`. Berkas ikon (`assets/`, `android/app/src/main/res/`) dibuat dari geometri yang sama.

## Keputusan pemilik (2026-12-24)
- Yang dikerjakan: ikon dan splash harian. Splash cerita pertama kali (`22:5774`, "benang jadi lurus") menyusul bersama onboarding (4.3).
- Splash harian memakai versi "jatuh dan memantul", tanpa suara.

## Berbeda atau tambahan
- Huruf K tampak di dalam kartu sejak jatuh; di detik 0,8 hanya "ditekan" sebentar.
- Beranda tidak digeser naik saat tersingkap, hanya tabir krem yang memudar.
- Jarak antarhuruf KAWAL dirapatkan rata agar lebarnya sama dengan frame.
- Ikon versi lama (<Android 8): kotak bulat dan lingkaran dibuat dari logo yang sama.

## Belum dicek di perangkat
Gerak splash, ikon peluncur di beberapa bentuk, ikon bertema, dan ikon notifikasi.
