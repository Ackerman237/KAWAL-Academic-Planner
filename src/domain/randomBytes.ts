/**
 * Byte acak kriptografis. Node (tes) dan browser memakai globalThis.crypto;
 * Hermes/React Native memakai expo-crypto (dimuat malas agar tes Node tidak butuh modul native).
 */
export function randomBytes(length: number): Uint8Array {
  const webCrypto = (globalThis as { crypto?: { getRandomValues?: <T extends Uint8Array>(a: T) => T } }).crypto;
  if (webCrypto?.getRandomValues) {
    return webCrypto.getRandomValues(new Uint8Array(length));
  }
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { getRandomBytes } = require('expo-crypto');
  return getRandomBytes(length) as Uint8Array;
}
