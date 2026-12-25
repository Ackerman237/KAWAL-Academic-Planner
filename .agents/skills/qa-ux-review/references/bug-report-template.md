# Bug Report Template

Findings first. No praise, no summary of how nice the code is, no "secara keseluruhan bagus". The owner reads this to decide what to fix.

---

## Severity rubric

| Level | Name | Definition | Example in KAWAL |
|---|---|---|---|
| **S0** | Blocker | Data loss, crash on a core path, or the app is unusable | Restore wipes data then fails; app crashes on launch |
| **S1** | Major | A core task is wrong or impossible, with no workaround | Task saved to the wrong semester; conflict warning never fires |
| **S2** | Minor | Works, but wrong or confusing in a way users will hit | Undo dead after navigation; deadline shown inconsistently between two screens |
| **S3** | Cosmetic / a11y | Visual drift, missing label, inconsistent spacing | Hardcoded hex instead of a token; icon button with no `accessibilityLabel` |

Severity is about **user impact**, not about how hard the fix is. A one-line fix that loses data is still S0.

Raise one level if the bug **lies to the user** (UI says "backup aman" while the data is plaintext). Deception outranks inconvenience.

---

## Issue types

`CRASH` · `DATA_LOSS` · `FUNCTIONAL` · `STATE` · `A11Y` · `VISUAL_DRIFT` · `PERF` · `RULE_VIOLATION` · `MAINTAINABILITY`

`RULE_VIOLATION` is for breaches of `AGENTS.md` (screen logic inside `app/`, hardcoded design values, duplicated domain logic, custom component instead of the shared one). These are not bugs but they are real findings and belong in the report.

---

## Report skeleton

```markdown
# QA Report — <screen or scenario> — <date>

**Build:** versionCode <n>, versionName <x> · <commit if known>
**Device:** <AVD name / model>, Android <api>, <wm size>
**Baseline:** typecheck <hasil>, test <hasil>
**Cakupan:** <X baris matriks dijalankan, Y diblokir, Z tidak berlaku>
**Metode:** <manual / Maestro / agent-device> · seed monkey: <n atau ->

## Temuan

### KAWAL-<nn> — <judul satu baris, kalimat lengkap>
- **Severity / Type:** S1 / DATA_LOSS
- **Frekuensi:** selalu · 3/3
- **Prasyarat:** <state yang dibutuhkan>

**Langkah reproduksi**
1. ...
2. ...
3. ...

**Hasil yang diharapkan** — <dan sumbernya: design-refs / AGENTS.md / dokumen / keputusan pemilik>
**Hasil aktual** — <apa yang terlihat, se-spesifik mungkin>

**Bukti**
- Screenshot: `step-03-empty-list.png`
- Logcat: `logcat.txt` baris 412–431, `SQLiteException: ...`

**Dugaan akar masalah** — `src/data/repositories/xxxRepo.ts:88` (keyakinan: tinggi/sedang/rendah)
**Usulan patch** (belum diterapkan) — lihat di bawah

## Audit UX
...

## Tidak teruji
...
```

---

## Writing the root cause

- Give **file:line**, and say how confident you are. "Tinggi" only if you traced the code path.
- If you did not read the code, write `belum ditelusuri` — do not invent a line number.
- One suspected cause per finding. Two causes means two findings.

---

## Writing a patch proposal

```diff
--- a/src/data/repositories/backupRepo.ts
+++ b/src/data/repositories/backupRepo.ts
@@ -120,4 +120,7 @@ export async function restoreBackup(envelope: BackupEnvelope) {
-  await db.delete(tasks);
-  await db.delete(events);
+  const parsed = validateEnvelope(envelope);   // validate BEFORE destroying
+  if (!parsed.ok) return parsed;
+  await db.delete(tasks);
+  await db.delete(events);
```

Rules:
- **Never apply it without approval.** The diff in the report is the deliverable.
- Keep it minimal — fix the bug, not the neighbourhood.
- If the fix touches a shared module (`src/domain/`, `src/components/ui/`), say which screens are affected and which branch it belongs to per `AGENTS.md`.
- If the correct fix is a **design decision** (should Back discard a form, or ask?), stop at the question. Propose both options and ask.

---

## Audit UX

Only what you actually observed. Separate observation from idea, always.

### 1. Friksi (teramati)
Each entry: what the user must do, what it costs, and the evidence.

```markdown
- **F-01** Menambah tugas butuh 6 tap sebelum keyboard muncul (Tambah → sheet → Tugas → 2 field → ...).
  Biaya: ~4 detik per tugas; mahasiswa menambah beberapa tugas sekaligus.
  Bukti: rekaman `task-add.mp4`, 0:03–0:11.
```

Useful lenses: number of steps to the core action, dead ends (a screen with no exit), states with no feedback (loading/empty/error), destructive actions without confirmation, and places where the app **promises** something it does not do.

### 2. Quick wins (≤ 1 hari, tanpa mengubah desain)
Things that reduce friction without touching the visual language: a default value, a label, a confirmation, disabling a button while saving, keeping scroll position.

```markdown
- **QW-01** Tombol "Simpan" tetap aktif saat menyimpan → bisa dobel-simpan.
  Usul: disable + spinner kecil. File: `.../TaskFormView.tsx:...`
```

### 3. Ide fitur (2–3, diberi label hipotesis)
Tie each idea to a friction you observed. Never propose "add AI" or a feature the design does not support. State the assumption explicitly.

```markdown
- **I-01 (hipotesis)** "Tugas cepat" dari Home: satu baris input + enter.
  Alasan: F-01. Asumsi: mayoritas tugas dibuat saat di kelas, bukan saat merencanakan.
  Butuh keputusan desain dari pemilik — tidak diusulkan sebagai patch.
```

### 4. Kesesuaian desain
Compare against `design-refs/` in the priority order from `AGENTS.md` (Stitch code → SVG → screenshots → `DESIGN.md`). List **differences with numbers**, not impressions:

```markdown
| Elemen | Referensi | Implementasi | Selisih |
|---|---|---|---|
| Radius card | 12 (code/card.tsx) | 16 | +4 |
| Warna border | #111111 | #111 (tokens) | sama nilai |
```

If you did not check a screen, do not include a row for it.

---

## Rules of the report

1. **One finding per defect.** Don't bundle three issues under "beberapa masalah di form".
2. **Never say "sudah sama" / "looks correct"** without having listed what you compared. Say "tidak ada perbedaan yang saya temukan pada elemen X, Y, Z" instead.
3. **Known limitations get one line each** (alarm, backup encryption/cloud, dark mode, i18n), with the reference — not a fresh P0 every session.
4. **Blocked is a result.** List what you could not test and why. An honest gap beats a fake pass.
5. **No severity inflation.** If everything is S0, nothing is.
6. **Label every hypothesis.** The owner must be able to tell what you observed from what you suspect.
