import i18n from '../i18n/index.ts';

/**
 * Label penanda istirahat disimpan sebagai teks Indonesia (nilai lama di database).
 * Pilihan bawaan ditampilkan sesuai bahasa aktif; label kustom ditampilkan apa adanya.
 */
export const BREAK_PRESETS = [
  { stored: 'Jeda Istirahat Siang', key: 'breakCfg.presetLunch' },
  { stored: 'Istirahat & Ishoma', key: 'breakCfg.presetIshoma' },
  { stored: 'Istirahat Makan Siang', key: 'breakCfg.presetMeal' },
] as const;

export function isBreakPreset(label: string): boolean {
  return BREAK_PRESETS.some((p) => p.stored === label);
}

export function displayBreakLabel(label: string): string {
  const preset = BREAK_PRESETS.find((p) => p.stored === label);
  return preset ? i18n.t(preset.key) : label;
}