# System Conditions

The app is offline-first, portrait-only, and has almost no runtime permissions. So the usual "mobile QA checklist" does not apply uniformly — some cases are the highest-value tests here, others are structurally impossible. This page says which is which instead of pretending all of them are equal.

Legend: **AKTIF** = run it. **OPSIONAL** = run only with owner approval. **DIBLOKIR** = cannot be run today; say so in the report.

---

## 1. Process death — **AKTIF** (highest value)

Android kills background processes on low memory. For an app that holds form state in JS, this is where data disappears.

```powershell
$ADB = "D:\Android\Sdk\platform-tools\adb.exe"
$PKG = "com.syukron.academicplanner"

# 1. open a form, type half a title, then background the app
& $ADB shell input keyevent KEYCODE_HOME
# 2. kill the process (works on a backgrounded app)
& $ADB shell am kill $PKG
# 3. confirm it is gone
& $ADB shell pidof $PKG
# 4. relaunch
& $ADB shell monkey -p $PKG -c android.intent.category.LAUNCHER 1
```

Expected: the app reopens to a coherent state; **unsaved form input is lost** (acceptable), but **saved data must still be there**.

Also force the harsh variant once:
```powershell
& $ADB shell am force-stop $PKG
```

Watch for: reopening on a broken route, an empty list that should have data, a white screen, or a migration re-run.

**Repeat after every write operation** (create course → kill → relaunch). Data that only exists in memory is a data-loss bug.

---

## 2. Offline and slow network — **AKTIF** (with a caveat)

The app is offline-first: almost everything should work with the radio off. There is no real backend — the "Drive" path is simulated locally (`src/services/driveService.ts`). So the interesting question is not "does it sync" but **"does any screen block, spin, or throw when the network is gone"**.

```powershell
& $ADB shell svc wifi disable
& $ADB shell svc data disable
# ... run the scenario ...
& $ADB shell svc wifi enable
& $ADB shell svc data enable
```

Slow network (emulator console only):
```powershell
& $ADB emu network speed gsm
& $ADB emu network delay 500
& $ADB emu network speed full
& $ADB emu network delay none
```

Caveat to state in the report: **no cloud call exists**, so a "pass" here only proves the app does not depend on connectivity. Do not write "sinkronisasi offline berhasil" — there is nothing to sync.

---

## 3. Permissions denied / revoked — **AKTIF, tapi ekspektasi rendah**

The manifest declares permissions but the app ships no receivers or services, and no obvious runtime permission flow. Test the ones that *could* be requested (storage for backup export/import on older API levels).

```powershell
& $ADB shell pm revoke $PKG android.permission.WRITE_EXTERNAL_STORAGE
& $ADB shell pm revoke $PKG android.permission.READ_EXTERNAL_STORAGE
```

Expected: a clear message, not a crash or a silent no-op.

If nothing in the app ever asks for a permission, **that itself is the finding**: the manifest declares capabilities the app never uses. File it once as *maintainability*, not per-permission.

---

## 4. Large font scale — **AKTIF**

```powershell
& $ADB shell settings put system font_scale 1.3
# or the harsher one:
& $ADB shell settings put system font_scale 2.0
& $ADB shell am force-stop $PKG
# revert
& $ADB shell settings put system font_scale 1.0
```

This is a real accessibility case, not a gimmick: 1.3× already breaks fixed-height rows. Check every screen you tested for clipped text, buttons pushed off-screen, and text overlapping the tab bar. Nice-to-have: `accessibilityLabel` still readable by TalkBack when text overflows.

If the owner says large text is out of scope, still run 1.3× once and record the result — it is cheap.

---

## 5. Dark mode — **AKTIF sebagai tes "apakah ini benar-benar mati"**

```powershell
& $ADB shell cmd uimode night yes
& $ADB shell cmd uimode night no
```

Known: `resolveActiveTheme` exists in `src/domain/theme.ts` but is never called, and no screen consumes the setting. Expectation: **the UI does not change even when the OS is in dark mode**, because the app is light-only.

So the correct report is: "dark mode tidak bereaksi (dikonfirmasi lagi di build ini)" under *known limitation*, plus — if you find a screen that half-reacts (system-colored status bar, native dialog turning dark) — **that** mismatch is a new, valid visual bug. Screenshot it.

---

## 6. Other locale — **AKTIF, hasil diramalkan**

```powershell
# per-app locale (API 33+)
& $ADB shell cmd locale set-app-locales $PKG --locales en-US
& $ADB shell cmd locale set-app-locales $PKG --locales ""
```
Or change the device language through Settings.

Known: i18next is configured but `useTranslation` appears **zero** times, so all copy is hardcoded Indonesian. Expect: no change, except possibly system dialogs and date formats.

Two things worth catching:
- **Date/number formatting** changing with locale (month names, `id-ID` vs `en-US`) — a real bug if the calendar suddenly says "November" vs "Nopember" inconsistently.
- Truncated layout when a longer system string appears in a native control.

---

## 7. Small screen / foldable — **AKTIF dengan simulasi**

```powershell
& $ADB shell wm size 320x568
& $ADB shell wm density 320
# revert
& $ADB shell wm size reset
& $ADB shell wm density reset
```

`wm size` is a simulation, not a real device — say so in the report. Look for: unreachable primary buttons, cards clipped at the fold, the action sheet taller than the screen, the tab bar covering the last list item.

Multi-window is the honest substitute for rotation (the app is portrait-only): drag the app into split-screen, resize, and check layout + focus + keyboard.

---

## 8. Storage full — **OPSIONAL, hanya dengan izin eksplisit**

My recommendation (and the default for this skill): **do not run this routinely.**

Why: filling `userdata` on the emulator can leave the AVD in a state where it boots into errors, and recovery is slow and noisy. The signal is low for an app whose writes are a handful of rows, and the failure mode (SQLite write error) is already reachable more safely by other means.

If the owner explicitly asks:

```powershell
# DESTRUKTIF untuk emulator. Jangan di perangkat fisik.
& $ADB shell df -h /data                 # catat ruang tersisa dulu
& $ADB shell dd if=/dev/zero of=/sdcard/fill.bin bs=1M count=1024
# ... lakukan operasi tulis di app, cek error handling ...
& $ADB shell rm /sdcard/fill.bin
& $ADB shell df -h /data
```

Never run this on a device that holds anything but dummy data. Report the pre/post free space either way.

---

## 9. Version upgrade with old data / DB migration — **DIBLOKIR hari ini**

`SCHEMA_VERSION = 4` with in-place migrations means an upgrade test is genuinely important and genuinely impossible right now: **there is no baseline APK built on schema v3.** Testing "upgrade" by reinstalling the same build proves nothing.

What you can do today:
```powershell
# reinstall over existing data (does NOT exercise a migration)
cd android
.\gradlew.bat installDebug
cd ..
& $ADB shell dumpsys package $PKG | Select-String "versionName|versionCode"
```

What to report instead:
> "Migrasi v3→v4 **tidak teruji**: butuh APK baseline berskema 3. Prasyarat: pemilik menyediakan build lama (atau commit sebelum `SCHEMA_VERSION` dinaikkan)."

That is a *blocked* item, not a pass. Never write "upgrade aman" because a reinstall kept the data.

---

## Summary

| Condition | Status | Notes |
|---|---|---|
| Process death (`am kill`) | **AKTIF** | Run after every write path |
| Offline / slow | **AKTIF** | No backend → prove independence, not sync |
| Permission revoked | **AKTIF** | Low expectation; unused manifest perms = finding |
| Font scale 1.3× / 2.0× | **AKTIF** | Cheap, high yield |
| Dark mode | **AKTIF** | Known dead; hunt the half-themed mismatch |
| Other locale | **AKTIF** | Known dead; hunt date/number formatting |
| Small screen / split-screen | **AKTIF** | Simulated; label it as simulated |
| Storage full | **OPSIONAL** | Emulator-destructive, low signal, needs approval |
| Upgrade with old data | **DIBLOKIR** | Needs a v3 baseline APK from the owner |
