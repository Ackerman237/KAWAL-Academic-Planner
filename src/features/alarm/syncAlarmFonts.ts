import { Asset } from 'expo-asset';
import { syncNativeAlarmFonts } from '../../services/nativeAlarm.ts';
import { KAWAL_FONT_FILES } from '../../theme/fontFiles.ts';
import type { KawalFontId } from '../../theme/look.ts';
import { KAWAL_FONT_SETS, kawalMinSizeFor } from '../../theme/tokens.ts';

/** Samakan font layar alarm Android dengan pilihan di Tampilan. Bawaan sudah ada di sisi Android. */
export async function syncAlarmFonts(font: KawalFontId): Promise<void> {
  const set = KAWAL_FONT_SETS[font];
  try {
    const uris = await Promise.all(
      [set.title, set.bodyMedium, set.bodySemiBold].map(async (family) => {
        const source = KAWAL_FONT_FILES[font][family];
        if (source === undefined) return '';
        const asset = await Asset.fromModule(source as number).downloadAsync();
        return asset.localUri ?? '';
      }),
    );
    await syncNativeAlarmFonts(uris[0]!, uris[1]!, uris[2]!, kawalMinSizeFor(font));
  } catch (error) {
    if (__DEV__) console.warn('[syncAlarmFonts] Layar alarm memakai font bawaan:', error);
  }
}
