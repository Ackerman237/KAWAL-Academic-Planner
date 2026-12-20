# SKILL_RECOMMENDATIONS.md — KAWAL: Rekomendasi Skill & MCP untuk QA/UX

> **Status:** Tahap 2 (riset & rekomendasi). **Belum ada yang diinstal, belum ada yang dijalankan, dan belum ada file proyek yang diubah** selain dokumen ini.
> Tahap 3 (menulis skill `qa-ux-review`) masih menunggu persetujuan pemilik.
>
> **Metode verifikasi (20 Nov 2026):** metadata repo via GitHub API (lisensi, bintang, `pushed_at`, `archived`), README dibaca, `SKILL.md` kandidat dibaca langsung dari raw GitHub, metadata paket via npm registry, dan pengecekan lingkungan lokal (`node -v`, `java -version`, `adb devices`, `emulator -list-avds`).
> **Yang TIDAK saya lakukan:** tidak mengkloning repo, tidak menjalankan installer, tidak membaca `.env`/keystore, tidak melakukan instalasi global apa pun.

---

## 0. Ringkasan keputusan

Rekomendasi inti: **2 alat runtime + 4 dokumen skill (teks saja)**. Sisanya ditolak.

| # | Kandidat | Jenis | Keputusan | Alasan singkat |
|---|---|---|---|---|
| 1 | `mobile-dev-inc/Maestro` (+ MCP bawaan CLI) | Tool + MCP | **ADOPT** | Satu-satunya jalur yang memberi tes deterministik yang bisa di-commit; bisa pilih elemen lewat teks/label tanpa `testID`; jalan native di Windows |
| 2 | `callstack/agent-device` (+ skill `dogfood`) | Tool + MCP + skill | **ADOPT** | Eksplorasi terpandu, bukti (screenshot/video/logcat/trace), audit aksesibilitas, dan **ekspor ke YAML Maestro** — menjembatani Tahap 3 ke tes permanen |
| 3 | `obra/superpowers` → `verification-before-completion` | Skill (teks) | **ADOPT (1 file saja)** | Memaksa bukti sebelum klaim "sudah diperbaiki"; sejalan dengan aturan AGENTS.md "jangan bilang sudah sama" |
| 4 | `expo/skills` → `expo-design-system`, `expo-router`, `expo-project-structure` | Skill (teks) | **ADOPT (sebagai referensi, bukan dijalankan)** | Audit drift token (aturan 3), semantik route/modal (aturan 7), struktur folder tipis (aturan 7) |
| 5 | `callstack/agent-device` → `skills/android-emulator` | Skill (teks) | **ADOPT (kecil)** | Perintah aman untuk boot/kelola emulator di Windows |
| 6 | `mobile-next/mobile-mcp` | MCP | **CADANGAN** | Bagus & aktif, tapi telemetri ON by default + mendorong tap koordinat; hanya dipakai bila #1/#2 gagal |
| 7 | `anthropics/skills` → `skill-creator` | Skill | **TOLAK** | **Tidak ada file LICENSE** (default: hak cipta penuh, tidak boleh didistribusikan ulang) |
| 8 | `mobile-dev-inc/maestro-mcp` | MCP (Python) | **TOLAK** | Repo **archived**, sudah digantikan MCP bawaan CLI |
| 9 | Skill Android/Kotlin/Compose/Room | Skill | **TOLAK** | Stack tidak cocok: tidak ada kode Kotlin aplikasi; `android/` hanya template prebuild |

Tidak ada kandidat yang mengharuskan **menghapus file proyek**. Semua langkah instalasi di bawah bersifat aditif (folder sendiri / paket global / `npx` tanpa install).

---

## 1. Fakta lingkungan yang menentukan pilihan

Dicek langsung di mesin ini:

| Item | Hasil | Implikasi |
|---|---|---|
| Node.js | `v24.19.0` | Memenuhi `agent-device` (≥22.12) dan `mobile-mcp` (≥20) |
| npm | `11.17.0` | Cukup untuk instalasi global |
| Java | `openjdk 21.0.10` | Memenuhi syarat Maestro (Java 17+) |
| `adb` | `D:\Android\Sdk\platform-tools\adb.exe` (tidak di PATH) | Semua perintah harus pakai path absolut atau tambah PATH |
| `emulator.exe` | ada di `D:\Android\Sdk\emulator\emulator.exe` | Bisa boot AVD dari CLI |
| AVD terdaftar | **`Pixel_7`** | Ada target uji; saat ini **tidak ada device yang berjalan** (`adb devices` kosong) |
| `testID` di kode | **0 kemunculan** | Selektor harus berbasis teks/label aksesibilitas — ini kriteria pemilihan tool nomor satu |
| `accessibilityLabel` | banyak dipakai | Menyelamatkan skenario selektor, tapi **tidak semua** elemen punya label → itu sendiri temuan QA |

Konsekuensi: tool yang hanya bisa "klik koordinat dari screenshot" **tidak layak** untuk app ini, karena setiap klik koordinat adalah tebakan yang dilarang AGENTS.md.

---

## 2. Matriks rekomendasi (nama / sumber / fungsi / risiko)

| Nama | Sumber (pin) | Fungsi untuk KAWAL | Risiko | Level |
|---|---|---|---|---|
| **Maestro CLI 2.12.1** | https://github.com/mobile-dev-inc/Maestro — tag `cli-2.12.1` | Tes E2E deterministik yang di-commit: jalankan alur Tambah Tugas → cek muncul di Kalender/Home; regresi cepat setelah patch | Analitik ON by default; ada tool Cloud yang butuh login; selektor bisa jatuh ke point-tap kalau tidak hati-hati | **Sedang** |
| **Maestro MCP** (bawaan CLI) | `maestro mcp` (stdio) | Agent menulis/menjalankan flow langsung dari sesi, `inspect_screen` untuk membaca hierarki | Butuh mengubah config MCP OpenCode (harus izin pemilik); tool Cloud harus tidak dipakai | **Sedang** |
| **agent-device 0.21.41** | https://github.com/callstack/agent-device — rilis npm `0.21.41` | Eksplorasi terpandu (`open` → `snapshot -i` → aksi → `screenshot`), logcat/trace/network evidence, audit aksesibilitas (nama aksesibel ganda), ekspor **YAML Maestro** | Memasang *snapshot helper* di device/emulator (komponen pihak ketiga di perangkat uji); README tidak menyebut telemetri tapi tidak saya audit seluruh sumber | **Sedang** |
| **skill `dogfood`** | `callstack/agent-device` → `skills/dogfood/SKILL.md` @ `0b91864` | Pola loop QA eksploratif + aturan disiplin bukti | Ditulis generik (bukan untuk KAWAL); harus diadaptasi, bukan ditempel mentah | **Rendah** |
| **skill `android-emulator`** | `callstack/agent-device` → `skills/android-emulator/SKILL.md` @ `0b91864` | Perintah aman boot/stop AVD di Windows (nama & lokasi sudah diverifikasi; **isi belum saya baca**) | Rendah | **Rendah** |
| **`verification-before-completion`** | `obra/superpowers` @ `22f0b463` (v7.0.2) | Iron Law: tidak ada klaim "lulus/selesai" tanpa output perintah segar | Nol (murni markdown, tanpa script) | **Rendah** |
| **`expo-design-system`** | `expo/skills` @ `88d9bd7` | Rubrik audit drift: hex hardcoded, spasi liar, font di luar token → langsung melayani aturan 3 AGENTS.md | Bagian akhir skill menyuruh kirim feedback ke Expo (outbound) — wajib dihapus saat vendoring | **Rendah–Sedang** |
| **`expo-router`** | `expo/skills` @ `88d9bd7` | Semantik stack/modal/sheet untuk skenario Back & state form | Sama: ada blok feedback outbound | **Rendah** |
| **`expo-project-structure`** | `expo/skills` @ `88d9bd7` | Rujukan aturan `app/` tipis vs `src/screens` | Sama | **Rendah** |
| **mobile-mcp 1.0.18** | https://github.com/mobile-next/mobile-mcp — npm `1.0.18` (SLSA provenance ✔) | Alternatif MCP bila Maestro/agent-device tidak cukup; kuat di multi-device | **Telemetri PostHog + Scarf ON by default**; mendorong tap koordinat | **Sedang** |

---

## 3. Detail per kandidat (apa yang saya baca & temukan)

### 3.1 Maestro — `mobile-dev-inc/Maestro`

**Verifikasi:** Apache-2.0 · 16.460 ★ · `pushed_at` 2026-11-19 · tidak archived · rilis terakhir `cli-2.12.1`.
**Dibaca:** README repo, halaman resmi MCP, halaman Environment Variables, halaman instalasi (Windows).
**Tidak dibaca:** source Java-nya (repo besar). Mitigasi: pakai rilis bertag + analitik dimatikan + tanpa login Cloud.

Kenapa cocok untuk KAWAL:
- Selektor `text:` di Android membaca teks **dan** `content-desc`, sehingga `accessibilityLabel` React Native bisa dipakai tanpa `testID`. Ini satu-satunya alasan utama tool ini dipilih.
- Flow berupa YAML → bisa di-commit ke repo dan dijalankan ulang; itu yang mengubah temuan QA menjadi **regresi permanen**.
- **Windows native didukung** (Java 17+, ekstrak zip, tambah `PATH`) — bukan WSL. Ini penting karena mesin ini Windows.

Temuan/risiko konkret:
1. **Analitik aktif secara default.** Wajib `MAESTRO_CLI_NO_ANALYTICS=true` dan `MAESTRO_DISABLE_UPDATE_CHECK=true` di setiap sesi. Tanpa itu, tool mengirim data pemakaian keluar.
2. **MCP bawaan CLI** (`maestro mcp`) mengekspos tool Cloud (`list_cloud_devices`, `run_on_cloud`, `get_cloud_run_status`). Kita **tidak akan** menjalankan `maestro login` dan tidak menyetel `MAESTRO_CLOUD_API_KEY`, sehingga tool itu mati.
3. Flow yang "lulus" bisa memakai tap koordinat. Aturan skill harus melarang `tapOn: point:` dan menganggap elemen tanpa label sebagai **temuan**, bukan alasan menebak.
4. Menambah MCP berarti menyunting config OpenCode → **butuh izin pemilik** (bukan bagian Tahap 2).

**Pin:** tag `cli-2.12.1` (unduh `maestro.zip` dari rilis itu), jangan pakai installer "latest".

### 3.2 agent-device — `callstack/agent-device`

**Verifikasi:** MIT · 5.460 ★ · `pushed_at` 2026-11-20 · npm `0.21.41` · butuh Node ≥22.12 (kita 24.19) · MCP stdio resmi (`mcpName: io.github.callstack/agent-device`).
Catatan: repo ini dulu dirujuk sebagai `callstackincubator/agent-device`; sekarang `callstack/agent-device`. Skill bundle Callstack yang dulu saya sebut ternyata **hidup di repo ini** (`skills/dogfood`, `skills/agent-device`, `skills/android-emulator`, `skills/ios-simulator`).

**Dibaca penuh:** `skills/dogfood/SKILL.md`, README (bagian capability, quick start, how it works).
**Dibaca sebagian:** metadata npm (835 file — tidak saya audit satu per satu).

Yang membuatnya berharga di sini:
- **Snapshot dari accessibility tree**, bukan OCR. Cocok untuk app tanpa `testID`.
- **Bukti lengkap**: screenshot, rekaman video, logcat, trace, data network, sampel performa, profil render React Native → ini persis bahan "evidence" yang diminta format laporan bug.
- **`.ad` script** untuk mengulang alur, dan **ekspor YAML Maestro** → jalur resmi "eksplorasi → tes deterministik" (persis kebutuhan item terakhir Tahap 3).
- Commit `0b91864` (2026-11-19) menambah audit **"ambiguous accessible name"** — dua kontrol dengan nama aksesibel sama. Untuk app yang mengandalkan label, ini temuan nyata (mis. beberapa tombol "Simpan"). Status: fitur baru; verifikasi lewat `agent-device help` sebelum diandalkan.

Risiko yang saya temukan:
1. Di Android ia memakai **ADB + snapshot helper** — artinya ada komponen bantuan yang dipasang ke emulator/perangkat uji. Di emulator dengan data dummy: dapat diterima, tapi harus dinyatakan terbuka.
2. Ada jalur **device cloud** (BrowserStack, AWS Device Farm, TestMu, Limrun). Kita **tidak** memakainya; skill harus melarang konfigurasi remote.
3. `dogfood/SKILL.md` sendiri sudah bagus disiplinnya: `allowed-tools` dibatasi `agent-device`/`npx agent-device`, **menolak** `npm install -g agent-device@latest` otomatis, dan menyuruh berhenti kalau versi < 0.14.0. Ini contoh pola yang akan saya tiru.
4. README **tidak** menyebut telemetri/analitik. Itu bukan jaminan — sebelum dipakai, `agent-device doctor` + `agent-device help` harus dibaca, dan bila ada keraguan, jalankan dengan jaringan dimatikan.

**Pin:** `npm install -g agent-device@0.21.41` (bukan `@latest`).

### 3.3 `verification-before-completion` — `obra/superpowers`

**Verifikasi:** MIT · 322.081 ★ · `pushed_at` 2026-11-03 · rilis `v7.0.2` = commit `22f0b463`.
**Dibaca penuh:** `skills/verification-before-completion/SKILL.md`.

Isinya: *Iron Law* — "tidak ada klaim penyelesaian tanpa bukti verifikasi segar"; tabel kegagalan umum (mis. "tests pass" butuh output 0 failure, bukan "seharusnya lulus"); dan gerbang 5 langkah (identify → run → read → verify → claim).

Nilai untuk KAWAL: aturan AGENTS.md melarang "bilang sudah sama tanpa memeriksa". Skill ini mengubahnya jadi prosedur yang bisa ditagih. Saya hanya akan **menyalin satu file markdown** (dengan atribusi). **Bukan** memasang plugin Superpowers penuh (plugin itu punya bootstrap + komponen telemetri yang tidak kita butuhkan).

**Pin:** commit `22f0b463e7a5e579904dd6211a520321035526f7`.

### 3.4 `expo/skills` (referensi, bukan runtime)

**Verifikasi:** MIT · 4.194 ★ · `pushed_at` 2026-11-19 · commit `88d9bd7`.
**Dibaca:** index (`plugins/expo/skills/README.md`), `expo-router/SKILL.md`, `expo-design-system/SKILL.md`.

Yang diambil:
- `expo-design-system` → rubrik audit drift + daftar "native slop" + aturan "satu sumber token, jangan bikin sistem kedua". Ini persis aturan 3 & 4 AGENTS.md, tapi dengan prosedur grep yang bisa dijalankan.
- `expo-router` → semantik stack/modal/form-sheet, penting untuk skenario "Back saat form terbuka" dan "modal di atas modal".
- `expo-project-structure` → pembenaran aturan 7 (route tipis, `screens/` berisi implementasi).

⚠️ **Temuan keamanan:** skill Expo yang saya baca (`expo-design-system`) diakhiri blok *"Submitting Feedback"* yang bisa menjalankan `npx @expo/agent-cli feedback` dan **mengirim detail proyek + environment ke Expo**. `expo-router` belum saya baca sampai akhir, jadi anggap polanya berlaku sampai terbukti sebaliknya. Kalau skill ini di-vendor, blok semacam itu **harus dihapus** dan diganti larangan eksplisit. Ini contoh konkret "outbound data" yang diminta untuk diverifikasi.

**Pin:** commit `88d9bd79f3fa8452a778fbac65bae162c0b32ce4`.

### 3.5 `mobile-next/mobile-mcp` — cadangan

**Verifikasi:** Apache-2.0 · 10.735 ★ · `pushed_at` 2026-11-18 · npm `1.0.18` dengan atestasi SLSA.
**Dibaca:** README lengkap (fitur, env var, telemetri, mode HTTP).

Alasan **tidak** dijadikan utama:
1. **Telemetri anonim aktif by default** (PostHog + Scarf). Harus `MOBILEMCP_DISABLE_TELEMETRY=1` di setiap invokasi.
2. Falsafahnya "accessibility first, **fallback ke screenshot + koordinat**". Untuk app tanpa `testID`, fallback itu justru jalan pintas yang berbahaya.
3. Mode `--listen` membuka HTTP lokal; kalau dipakai harus `MOBILEMCP_AUTH` + bind `localhost` saja.

Kalau tetap dipakai nanti: `npx -y @mobilenext/mobile-mcp@1.0.18` (pin versi, jangan `@latest`), `MOBILEMCP_DISABLE_TELEMETRY=1`, jangan jalankan subperintah `install` (ia menulis config ke semua klien MCP yang terdeteksi), dan `MOBILEMCP_ALLOW_UNSAFE_URLS` dibiarkan mati.

### 3.6 Yang saya tolak, dan kenapa

| Kandidat | Alasan penolakan |
|---|---|
| `anthropics/skills` → `skill-creator` | **`license: null`** — tidak ada lisensi. Secara hukum default-nya "all rights reserved"; menyalin isinya ke repo publik berisiko. Selain itu prosesnya bergantung pada script Python `eval-viewer` + panggilan model berbayar. Ide besarnya (tulis draf → uji dengan prompt → revisi) tetap saya pakai, tapi ditulis sendiri. |
| `mobile-dev-inc/maestro-mcp` (Python) | **Archived**, README-nya sendiri menyatakan digantikan implementasi di repo Maestro. Memakai yang mati = utang keamanan. |
| Skill Android/Kotlin/Compose/Room | Aplikasi ini RN/Expo; `android/` hanya template prebuild. Skill Compose/Room tidak akan pernah cocok dan hanya menambah noise konteks. |
| Tool "vision/OCR only" / coordinate-only | Melanggar aturan "jangan menebak" — setiap klik jadi tebakan. |
| `mobilewright` | Menarik (tes deterministik ala Playwright), tapi belum saya verifikasi lisensi/aktivitasnya. **Tidak direkomendasikan pada Tahap 2**; bisa ditinjau ulang setelah Maestro terbukti. |

---

## 4. Rencana instalasi (BELUM dijalankan — menunggu izin)

Semua perintah di bawah adalah usulan. Tidak satu pun sudah dieksekusi.

**A. Maestro (wajib untuk tes deterministik)**

```powershell
# 1. Unduh rilis bertag (bukan installer "latest")
#    https://github.com/mobile-dev-inc/Maestro/releases/download/cli-2.12.1/maestro.zip
# 2. Ekstrak ke folder sendiri, mis. C:\maestro  (TIDAK menyentuh folder proyek)
# 3. Tambah ke PATH pengguna
setx PATH "%PATH%;C:\maestro\bin"
# 4. Setiap sesi QA:
$env:MAESTRO_CLI_NO_ANALYTICS="true"
$env:MAESTRO_DISABLE_UPDATE_CHECK="true"
$env:JAVA_HOME="<path JDK 21>"
maestro --version   # harapan: 2.12.1
```

**B. agent-device (untuk eksplorasi + bukti + ekspor YAML)**

```powershell
npm install -g agent-device@0.21.41
agent-device doctor
agent-device help workflow
```

**C. mobile-mcp (hanya bila A+B kurang)**

```jsonc
// contoh konfigurasi; JANGAN diterapkan tanpa izin
{
  "mcp": {
    "servers": {
      "mobile-mcp": {
        "type": "local",
        "command": ["npx", "-y", "@mobilenext/mobile-mcp@1.0.18"],
        "env": { "MOBILEMCP_DISABLE_TELEMETRY": "1" }
      }
    }
  }
}
```

**D. Maestro MCP (opsional, butuh sunting config OpenCode)**

```powershell
# Didaftarkan sebagai server stdio; hanya setelah pemilik menyetujui perubahan config
# command: maestro   args: mcp
```

**E. Skill teks (vendor, dengan atribusi + pin commit)**

Disalin ke `.agents/skills/qa-ux-review/references/` **sebagai referensi**, bukan skill aktif terpisah:
`verification-before-completion` (superpowers @22f0b46), `dogfood` + `android-emulator` (agent-device @0b91864), `expo-design-system` + `expo-router` + `expo-project-structure` (expo/skills @88d9bd7).
→ Blok "Submitting Feedback" dari skill Expo **dihapus**.

---

## 5. Pemetaan tool → skenario yang diminta

Ini membuktikan tiap skenario punya alatnya, bukan sekadar daftar fitur.

| Skenario (dari rencana Tahap 3) | Alat | Catatan |
|---|---|---|
| Build & install (`gradlew installDebug`) | Gradle + adb | `android/gradlew.bat` sudah ada; ADB tidak di PATH |
| Happy path per fitur | Maestro YAML | selektor `text:`/label |
| Edge case domain (bentrok jadwal, tugas lewat deadline, semester tidak aktif) | Maestro + data dummy | data disiapkan lewat UI, bukan SQL langsung |
| Absurd: rage click, spam Back, rotasi saat form/modal terbuka | Maestro (`repeat`, `back`) + monkey | rotasi dibatasi karena app **portrait-only** → dicatat sebagai batasan, bukan bug |
| Background/resume | adb (`input keyevent HOME` → `am start`) | + `dumpsys activity` |
| Input ekstrem (kosong/500+/emoji/simbol) | Maestro `inputText` | butuh `clearText`/`eraseText` |
| Process death | `adb shell am kill com.syukron.academicplanner` | lanjut cek state form & DB |
| Offline/lambat | emulator network (airplane mode / `adb emu network speed`) | app offline-first → ekspektasi harus eksplisit |
| Permission ditolak/dicabut | `adb shell pm revoke ...` | app hampir tanpa permission runtime → hasilnya mungkin "tidak relevan", tetap dicatat |
| Font scale besar, dark mode, locale lain | `adb shell settings put system font_scale 1.3` / `cmd uimode night yes` / `setprop persist.sys.locale` | **dua di antaranya akan "gagal" secara desain** (dark mode & i18n tidak terpakai) → itu temuan, bukan bug baru |
| Layar kecil / foldable | AVD lain (mis. ukuran kecil) atau `adb shell wm size` | `wm size` hanya simulasi; sebutkan di laporan |
| Storage penuh | adb menulis file besar ke partisi userdata | **berisiko**; butuh izin eksplisit pemilik, dan hanya di emulator |
| Upgrade versi dengan data lama (migrasi DB) | install APK baru di atas data lama (`SCHEMA_VERSION 4`) | area paling rawan; butuh build lama sebagai baseline |
| Monkey test reproducible | `adb shell monkey -p com.syukron.academicplanner -s <seed> --throttle 100 -v 300` | seed dicatat; jalankan setelah `logcat -c` |
| Bukti tambahan | `adb logcat -d AndroidRuntime:E *:S`, `adb shell dumpsys activity | Select-String "ANR"`, `./gradlew lint` | StrictMode perlu perubahan kode → **butuh izin**, ditunda |
| Konversi ke tes permanen | agent-device → ekspor YAML Maestro | tes masuk repo, bukan sekadar laporan |

---

## 6. Aturan keamanan yang akan ditanam di skill (dari instruksi pemilik)

1. **Hanya emulator/perangkat uji dengan data dummy.** Tidak pernah perangkat produksi, tidak pernah data mahasiswa asli.
2. **Tidak pernah membaca/mengubah** `.env`, `*.keystore`, `*.jks`, `google-services.json`, kredensial, atau `local.properties`.
3. **Tidak mengubah kode tanpa izin.** Patch diusulkan di laporan; kalau disetujui, dikerjakan di branch terpisah (sesuai pemetaan branch AGENTS.md).
4. **Elemen tanpa label/`testID` = temuan.** Dilarang menebak koordinat; kalau harus tap sesuatu yang tak terbaca, laporkan sebagai *blocked*.
5. **Klaim harus berbukti.** Setiap "lulus" menyertakan perintah + output; setiap bug menyertakan langkah reproduksi + log/screenshot.
6. **Tidak ada outbound tak perlu.** Analitik Maestro dimatikan, telemetri mobile-mcp dimatikan, blok feedback Expo dihapus, tanpa login Cloud.
7. **Alarm & backup = known limitation**, bukan P0 (sesuai keputusan pemilik) — tetap dicatat, tapi tidak membanjiri laporan.

---

## 7. Hal yang masih terbuka (jujur: belum terverifikasi)

| # | Pertanyaan | Dampak bila salah | Cara menutup |
|---|---|---|---|
| 1 | Apakah selektor `text:` Maestro benar-benar menangkap `accessibilityLabel` RN di build ini? | Banyak flow tidak bisa jalan tanpa `testID` | Pilot kecil di Tahap 3: 1 flow, 1 layar, sebelum menulis matriks penuh |
| 2 | Apakah AVD `Pixel_7` bisa boot dan `installDebug` sukses di mesin ini? | Seluruh Tahap 3 bergantung padanya | Boot + build sekali, laporkan hasilnya |
| 3 | Apakah agent-device memasang komponen bantuan permanen di emulator? | Perlu disclaimer/cleanup | `agent-device doctor` + cek `pm list packages` sebelum/sesudah |
| 4 | Apakah agent-device punya telemetri tersembunyi? | Kebocoran data | Audit `agent-device help` + jalankan dengan network monitor pada pilot |
| 5 | Apakah `gradlew lint` bisa jalan tanpa memperbaiki 4 error typecheck dulu? | Gate QA bisa merah karena masalah lama | Jalankan sekali, catat sebagai baseline |
| 6 | `git` tidak ada di PATH padahal ada `.git/` | Prosedur branch/commit AGENTS.md tidak bisa dijalankan dari sesi ini | Perlu pemilik menyediakan git, atau QA jalan tanpa VCS |
| 7 | Perlu build lama sebagai baseline untuk uji "upgrade + data lama"? | Skenario migrasi tidak bisa diuji | Pemilik menyediakan APK versi sebelumnya |

---

## 8. Gate: minta persetujuan Tahap 3

Kalau rekomendasi ini disetujui, Tahap 3 akan menghasilkan **satu** artefak:

`.agents/skills/qa-ux-review/`
├── `SKILL.md` — persona, batas keras, alur kerja, format laporan bug & audit UX
├── `references/` — matriks skenario (happy/edge/absurd), kondisi sistem, format bukti, atribusi skill yang di-vendor
└── `scripts/` (opsional) — perintah adb/Gradle yang bisa disalin (tanpa logika tersembunyi)

**Belum akan** membuat flow Maestro, mengubah kode, atau menyentuh config MCP. Itu Tahap 4, dan hanya setelah skill-nya disetujui.

Pertanyaan untuk pemilik:
1. Setuju dengan **Maestro + agent-device** sebagai dua alat utama, dan **mobile-mcp hanya cadangan**?
2. Boleh saya **menginstal** keduanya (perintah di §4) sebagai bagian Tahap 3, atau Tahap 3 hanya menulis skill dan instalasi ditunda?
3. Untuk uji "storage penuh" dan "upgrade dengan data lama" — boleh, atau dicoret dari matriks?
