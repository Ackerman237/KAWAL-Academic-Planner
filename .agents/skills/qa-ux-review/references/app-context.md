# KAWAL — App Context for QA

Facts you need before writing a single test case. Everything here is verifiable in the repo; file references are given so you can re-check instead of trusting this page.

---

## Identity

| Field | Value |
|---|---|
| App name | KAWAL — Academic Planner |
| Package / `applicationId` | `com.syukron.academicplanner` |
| SDK | min 24 · target 34 · compile 35 |
| Orientation | **portrait-only** (declared in the manifest) |
| `launchMode` | `singleTask` |
| Backup | `allowBackup="true"` |
| Source | `android/app/build.gradle`, `android/app/src/main/AndroidManifest.xml` |

Portrait-only means rotation tests are **not applicable** as written. Rotation scenarios become: multi-window / split-screen, foldable posture change, and keyboard-open layout. Say that explicitly instead of filing "rotation doesn't work".

## Stack

Expo SDK 52 · React Native 0.76.6 · Hermes · New Architecture **on** · TypeScript 5.3 · expo-router 4 · expo-sqlite 15 + Drizzle · MMKV 3 · i18next · `@gorhom/bottom-sheet` · reanimated · lucide · react-native-svg.

Implications for QA:
- **New Architecture + Hermes**: crashes surface as native `AndroidRuntime` fatals in logcat, not always as a red JS box. Always pull logcat.
- **SQLite via expo-sqlite on a native module**: a failed transaction leaves the JS layer alive. Silent data loss is the failure mode to hunt.
- **Reanimated / bottom-sheet**: gestural dismissal and layout after keyboard resize are high-yield bug areas.

## Routes (thin wrappers only)

```
app/_layout.tsx
app/(tabs)/_layout.tsx
app/(tabs)/index.tsx        → Beranda / Home
app/(tabs)/calendar.tsx     → Kalender
app/(tabs)/tasks.tsx        → Tugas
app/(tabs)/courses.tsx      → Mata Kuliah
app/(tabs)/add.tsx          → Tambah (action sheet: tugas / jadwal / ujian)
app/course/[id].tsx         → Detail mata kuliah
app/modals/conflict-warning.tsx
app/onboarding/index.tsx
app/settings/index.tsx
app/settings/backup.tsx
```

`app/` must stay thin (`export { default } from '../../src/screens/...'`). Implementations live in `src/screens/<feature>/`. If you find screen logic or `StyleSheet.create` inside `app/`, that is a **rule violation**, not a style preference — report it under *maintainability*, not *bug*.

## Domain rules that generate test cases

1. **Recurring schedule** — an event repeats by `weekday` + week interval, with per-date exceptions: `CANCELLED` and `MOVED`. The matrix must include: exception before the date, exception on the date, exception after the date, and an event whose series is edited after an exception exists.
2. **Conflict detection** — overlapping events on the same day/time raise `modals/conflict-warning`. Test: exact overlap, partial overlap, back-to-back (should **not** warn), overlap across different semesters (should **not** warn), and conflict with a `CANCELLED` exception (should **not** warn).
3. **Tasks** — status, priority, type, notes, urgency, and an **undo** on completion. Undo is a classic state bug: complete → navigate away → return, does undo still work?
4. **Semesters** — courses/events/tasks belong to a semester. Selection is local UI state, and a newly created semester is created **inactive**. This is a known weak point (`APP_ANALYSIS.md` §0.5); test that switching semesters actually changes the data shown **everywhere** (Home, Kalender, Tugas, Mata Kuliah), not just on the screen where you switched.
5. **Search** — searches courses, tasks, and events; blank/whitespace query must return empty, not everything.
6. **Alarm queue** — a rolling 14-day window, capacity 60. **Nothing schedules at the OS level.** Do not write "alarm tidak berbunyi" as a new bug; it is a known limitation.

## Data layer gotchas that change how you test

- Defaults: repositories fall back to `semesterId = 'sem-5'` when none is supplied. If you seed data through a path that forgets the semester, data can silently land in the wrong semester — that is a real bug class worth probing.
- `SCHEMA_VERSION = 4` with in-place migrations (`src/data/db/client.ts`).
- **DB init failure falls back to mock data silently.** A screen that looks populated may be showing mocks. If you suspect it, check logcat for the init error before writing any finding.
- Backup: plaintext JSON envelope (`.kbk`), `encrypted: false`, restore **deletes all tables first**, and the transaction uses a separate connection. Known limitation is the encryption/cloud part; the **restore-deletes-everything** behaviour is a legitimate finding if it can lose data the user did not expect to lose.

## Design truth

Visual expectations come from `design-refs/` (Stitch code first, then SVG, then screenshots), never from taste. Tokens live in `src/theme/tokens.ts`; screens must not hardcode colors/spacing/radius/font. A hardcoded value is a **drift finding** with a concrete file:line, and it belongs in the UX/maintainability section — not phrased as "looks off".

## Known baseline (verify, do not quote)

`APP_ANALYSIS.md` recorded a red gate earlier on 2026-11-20; by the time this skill was written the same gates were green (82/82 tests, clean typecheck). Treat `APP_ANALYSIS.md` as historical evidence and re-run the gates yourself.

## What QA is *not* covering here

- Release signing (release build uses the debug keystore) — distribution risk, out of QA scope; mention once if asked.
- Keystore, `.env`, `local.properties` — never opened.
- iOS — no iOS build in this repo.
