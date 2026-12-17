/** Hanya folder tersembunyi aplikasi; tidak ada akses ke berkas Drive pribadi. */
export const DRIVE_APPDATA_SCOPE = 'https://www.googleapis.com/auth/drive.appdata';

export interface GoogleAccount {
  email: string;
}

// Modul native dimuat malas agar tes Node tidak butuh React Native.
function sdk() {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  return require('@react-native-google-signin/google-signin') as typeof import('@react-native-google-signin/google-signin');
}

/** Web Client ID belum diisi pada build ini. */
export class GoogleNotConfiguredError extends Error {
  constructor() {
    super('GOOGLE_WEB_CLIENT_ID belum diisi');
    this.name = 'GoogleNotConfiguredError';
  }
}

let configured = false;

function webClientId(): string {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const Constants = require('expo-constants').default as typeof import('expo-constants').default;
  const extra = Constants.expoConfig?.extra as { googleWebClientId?: string } | undefined;
  return extra?.googleWebClientId ?? '';
}

/** True bila Web Client ID tersedia (dibaca dari app.config.ts, bersumber dari .env saat build). */
export function isGoogleConfigured(): boolean {
  return webClientId().length > 0;
}

function ensureConfigured(): void {
  if (configured) return;
  const id = webClientId();
  if (!id) throw new GoogleNotConfiguredError();
  sdk().GoogleSignin.configure({ webClientId: id, scopes: [DRIVE_APPDATA_SCOPE], offlineAccess: false });
  configured = true;
}

function emailOf(user: { user: { email: string } } | null | undefined): GoogleAccount | null {
  return user ? { email: user.user.email } : null;
}

/** Dialog akun Google. Mengembalikan null bila pengguna membatalkan. */
export async function signIn(): Promise<GoogleAccount | null> {
  ensureConfigured();
  const { GoogleSignin } = sdk();
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  const res = await GoogleSignin.signIn();
  if (res.type !== 'success') return null;
  return emailOf(res.data);
}

/** Memulihkan sesi sebelumnya tanpa dialog; null bila belum pernah masuk. */
export async function signInSilently(): Promise<GoogleAccount | null> {
  if (!isGoogleConfigured()) return null;
  ensureConfigured();
  const res = await sdk().GoogleSignin.signInSilently();
  return res.type === 'success' ? emailOf(res.data) : null;
}

export async function signOut(): Promise<void> {
  if (!isGoogleConfigured()) return;
  ensureConfigured();
  await sdk().GoogleSignin.signOut();
}

export async function getAccessToken(): Promise<string> {
  ensureConfigured();
  const { accessToken } = await sdk().GoogleSignin.getTokens();
  return accessToken;
}

export async function invalidateAccessToken(token: string): Promise<void> {
  ensureConfigured();
  await sdk().GoogleSignin.clearCachedAccessToken(token);
}

/** True bila galat berarti pengguna membatalkan/menutup dialog. */
export function isCancelError(err: unknown): boolean {
  const code = (err as { code?: string } | null)?.code;
  return code === 'SIGN_IN_CANCELLED' || code === '12501';
}
