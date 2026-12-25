import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context';
import { KAYO_ART } from '../../theme/kayoArt.ts';
import { KAWAL_ONBOARDING } from '../../theme/tokens.ts';

const { choice, hero } = KAWAL_ONBOARDING;
const between = (low: number, value: number, high: number) => Math.max(low, Math.min(high, value));

/**
 * Kepala hijau di langkah 1. Dipakai juga oleh pembuka, supaya tirai dan kata KAWAL berhenti tepat di sini.
 * Di layar pendek kartu pilihan mengecil dulu, baru kepalanya, supaya tombol tidak menempel ke tepi bawah.
 * Kayo dan kata KAWAL ikut mengecil bersama kepalanya.
 */
export function useHeroBox() {
  const frame = useSafeAreaFrame();
  const insets = useSafeAreaInsets();
  const free = frame.height - insets.top - insets.bottom - hero.below;
  const choiceHeight = between(choice.minHeight, (free - hero.max) / 2, choice.maxHeight);
  const inner = between(hero.min, free - choiceHeight * 2, hero.max);
  const kayoHeight = Math.min(hero.kayoMax, inner - hero.kayoGap);
  return {
    height: insets.top + inner,
    choiceHeight,
    /** Tengah kata KAWAL, dari tepi atas layar. */
    wordY: insets.top + inner * hero.wordAt,
    wordWidth: Math.min(hero.wordWidth, inner * 1.1),
    kayoWidth: (kayoHeight * KAYO_ART.w) / (hero.kayoCut - KAYO_ART.y),
  };
}
