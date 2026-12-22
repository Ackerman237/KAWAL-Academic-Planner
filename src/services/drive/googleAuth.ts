export const DRIVE_APPDATA_SCOPE = 'https://www.googleapis.com/auth/drive.appdata';

export interface GoogleAccount {
  email: string;
}

function sdk() {
  return require('@react-native-google-signin/google-signin') as typeof import('@react-native-google-signin/google-signin');
}

export class GoogleNotConfiguredError extends Error {
  constructor() {
    super('GOOGLE_WEB_CLIENT_ID belum diisi');
    this.name = 'GoogleNotConfiguredError';
  }
}

let configured = false;

function webClientId(): string {
  const Constants = require('expo-constants').default as typeof import('expo-constants').default;
  const extra = Constants.expoConfig?.extra as { googleWebClientId?: string } | undefined;
  return extra?.googleWebClientId ?? '';
}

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

export async function signIn(): Promise<GoogleAccount | null> {
  ensureConfigured();
  const { GoogleSignin } = sdk();
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  const res = await GoogleSignin.signIn();
  if (res.type !== 'success') return null;
  return emailOf(res.data);
}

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

export function isCancelError(err: unknown): boolean {
  const code = (err as { code?: string } | null)?.code;
  return code === 'SIGN_IN_CANCELLED' || code === '12501';
}
