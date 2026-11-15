# PROMPT 01: Pahami Desain (tempel ke opencode)

Jangan tulis kode UI apa pun di langkah ini. Tugasmu hanya MEMAHAMI desain, lalu membuktikan pemahamanmu secara tertulis.

## Konteks
Aku sudah mendesain app mobile (React Native) di Google Stitch. Desain itu adalah pedoman utama dan harus ditiru semirip mungkin: tipografi, gaya, font, palet warna, bentuk, logo, dan ikon.

## Langkah
1. Baca `AGENTS.md` di root proyek dan patuhi.
2. Baca SEMUA isi `/design-refs/`: kode export di `code/`, SVG di `svg/`, screenshot di `screens/`. Lihat setiap screenshot satu per satu.
3. Buat file `DESIGN.md` di root proyek dengan isi:
   - **Karakter visual**: gaya desain ini dengan kata-katamu sendiri, 5-8 kalimat, dan ciri khas yang tidak boleh hilang.
   - **Palet warna**: semua warna dengan kode hex persis dari export, nama, dan fungsinya (latar, teks, aksen, status).
   - **Tipografi**: nama font persis, lalu tabel hirarki (ukuran, lineHeight, weight, letterSpacing) per level.
   - **Bentuk dan efek**: tebal border, warna border, radius, bayangan (offset, blur, warna), dan cara bayangan itu diterapkan.
   - **Spasi**: skala spasi yang dipakai di desain.
   - **Komponen yang terlihat**: daftar tiap komponen (tombol, card, input, badge, sheet, nav, dll.) beserta ukuran dan variannya.
   - **Aset khas**: daftar file SVG logo dan ikon khas, serta di layar mana dipakai.
   - **Daftar layar**: tiap layar, isinya, dan komponen yang dipakai.
4. Buat bagian terpisah di akhir `DESIGN.md` bernama **"Hal yang tidak jelas / perlu konfirmasi"**: semua hal yang tidak bisa kamu pastikan dari referensi (state pressed/disabled/error, perilaku animasi, ukuran yang tidak terbaca, dll.). Jangan ditebak, cukup daftar.
5. Jika ada nilai yang bertentangan antara kode export dan screenshot, catat di bagian yang sama.

## Aturan
- Semua angka dan hex harus berasal dari export, bukan perkiraan.
- Jangan menambah, memperbaiki, atau mengubah desain.
- Jangan membuat file selain `DESIGN.md`.

## Setelah selesai
Beritahu aku ringkasan 5 poin: karakter visual, warna utama, font, ciri khas bentuk, dan jumlah hal yang perlu konfirmasi. Lalu BERHENTI dan tunggu koreksiku.
