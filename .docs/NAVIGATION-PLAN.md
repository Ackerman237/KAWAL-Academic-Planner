# Rencana Arsitektur Navigasi & Penanganan Back Button Android

Dokumen ini mendefinisikan standar navigasi, hierarki stack, dan penanganan tombol Back (perangkat fisik/gesture) untuk aplikasi **{{APP_NAME}}**.

---

## 1. Hierarki Navigasi (Root Stack & Tabs)

Struktur perutean menggunakan **Expo Router** dengan pembagian hierarki:

```
app/
├── _layout.tsx                     # Root Native Stack Navigator
│   ├── (tabs)/                     # Tab Navigator Group
│   │   ├── _layout.tsx             # <Tabs backBehavior="firstRoute">
│   │   ├── index.tsx               # Tab 1: Home (First Route)
│   │   ├── calendar.tsx            # Tab 2: Kalender
│   │   ├── add.tsx                 # Tab 3: Tambah Cepat (FAB Center)
│   │   ├── tasks.tsx               # Tab 4: Tugas
│   │   └── courses.tsx             # Tab 5: Mata Kuliah
│   │
│   ├── settings/                   # Root Stack: Layar Pengaturan
│   │   ├── index.tsx               # Halaman Pengaturan Utama
│   │   └── backup.tsx              # Halaman Backup & Storage Google Drive
│   │
│   └── modals/                     # Modal Routes
│       └── conflict-warning.tsx    # presentation: 'transparentModal'
```

---

## 2. Aturan Teknis Penanganan Navigasi Back Android

### A. Tab Navigator: `backBehavior="firstRoute"`
- Properti `backBehavior="firstRoute"` dipasang langsung sebagai prop pada `<Tabs>`, **bukan** di `screenOptions`:
  ```tsx
  <Tabs backBehavior="firstRoute">
  ```
- Tab `index` (Home) wajib didaftarkan sebagai tab pertama dalam urutan, sehingga saat pengguna menekan tombol Back pada tab lain (Kalender, Tugas, Mata Kuliah), fokus navigasi selalu kembali ke tab **Home**.

### B. Layar Utama (Home): Double-Tap Back to Exit
- Menggunakan `BackHandler.addEventListener('hardwareBackPress', ...)` di dalam `useFocusEffect` (dari `expo-router` / `@react-navigation/native`).
- Status klik disimpan di `useRef<number>(0)` (bukan `useState`) untuk mencegah *stale closure*.
- Dibatasi secara eksplisit hanya untuk `Platform.OS === 'android'` dan mengembalikan `true`.

Contoh implementasi standar:
```tsx
useFocusEffect(
  useCallback(() => {
    if (Platform.OS !== 'android') return;

    let lastBackPress = 0;

    const onBackPress = () => {
      const now = Date.now();
      if (now - lastBackPress < 2000) {
        BackHandler.exitApp();
        return true;
      }
      lastBackPress = now;
      ToastAndroid.show('Tekan sekali lagi untuk keluar', ToastAndroid.SHORT);
      return true;
    };

    const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => subscription.remove();
  }, [])
);
```

### C. Penanganan Modal: Route Modal vs In-Screen Sheet
- **Route Modal** (`modals/conflict-warning.tsx`): Dikonfigurasi dengan `presentation: 'transparentModal'`. Expo Router secara otomatis menangani tombol Back HP untuk menutup modal via `router.back()`.
- **In-Screen Modal** (komponen `<Modal>` React Native): Cukup definisikan properti `onRequestClose={handleClose}`.

### D. Pencegahan Data Hilang: `usePreventRemove`
- Pada form pembuatan data dengan input yang belum disimpan (misal formulir tugas baru), gunakan `usePreventRemove` dari `@react-navigation/native` (atau event listener `beforeRemove`).
- Menangkap seluruh cara keluar: tombol Back fisik Android, tombol Back di header UI, dan gesture swipe layar.

```tsx
import { usePreventRemove } from '@react-navigation/native';

usePreventRemove(hasUnsavedChanges, ({ data }) => {
  Alert.alert(
    'Batalkan Perubahan?',
    'Data yang kamu isi belum disimpan.',
    [
      { text: 'Lanjut Mengisi', style: 'cancel' },
      { text: 'Buang', style: 'destructive', onPress: () => navigation.dispatch(data.action) },
    ]
  );
});
```

### E. Layar Onboarding & Anti-Flicker Splash
- Pada tahap integrasi storage nanti, pembacaan `hasCompletedOnboarding` dilakukan saat splash screen ditahan aktif via `SplashScreen.preventAutoHideAsync()`.
- Redirect dilakukan di level Root Layout sebelum splash screen disembunyikan via `SplashScreen.hideAsync()`, sehingga tidak terjadi *flicker* layar Home.

---

## 3. Rencana Eksekusi Bertahap

- **Step 1: Setup Root Stack Navigasi (`app/_layout.tsx`) & Pengaturan `backBehavior="firstRoute"` pada `app/(tabs)/_layout.tsx`**
- **Step 2: Layar Pengaturan (`src/screens/settings/`) & Backup Google Drive (`src/screens/backup/`)**
- **Step 3: Action Sheet Peringatan Bentrok (`src/screens/modals/`) dengan `transparentModal`**
- **Step 4: Layar Onboarding (`src/screens/onboarding/`) dengan `SplashScreen` gating**
