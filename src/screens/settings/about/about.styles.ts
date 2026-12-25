import { StyleSheet } from 'react-native';
import { KAYO_BODY } from '../../../domain/kayo.ts';
import { KAWAL_STORY, type AppTheme } from '../../../theme/tokens.ts';

/** Titik tengah kedua pusaran mata di badan Kayo, sama dengan `kayoEyes`. */
export const DIZZY_EYE = { x: [33, 71], y: 63, size: 34 } as const;

export const createStyles = ({ kawal }: AppTheme) => {
  const { colors, radius, border, space, about, text } = kawal;
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.bg },
    content: {
      paddingHorizontal: space.s20,
      paddingTop: about.top,
      paddingBottom: about.bottom,
      gap: about.gap,
    },
    identity: { alignItems: 'center', gap: about.identityGap, paddingVertical: about.identityPadding },
    name: { ...text.cardTitle, color: colors.text },
    tagline: { ...text.bodyMedium, color: colors.textMuted },
    card: {
      padding: about.cardPadding,
      gap: about.cardGap,
      borderRadius: radius.card,
      borderWidth: border.thin,
      borderColor: colors.line,
      backgroundColor: colors.surface,
    },
    // Paragraf panjang rata kiri kanan; judul dan teks pendek tidak.
    description: { ...text.bodyMedium, color: colors.text, textAlign: 'justify' },
    cardTitle: { ...text.itemTitle, color: colors.text },
    cardBody: { ...text.bodySmall, color: colors.textMuted, textAlign: 'justify' },
    supportHead: { flexDirection: 'row', alignItems: 'center', gap: about.cardGap },
    supportBody: { ...text.bodySmall, color: colors.textMuted, textAlign: 'justify', marginBottom: about.cardGap },
    kayoTitle: { ...text.cardTitle, color: colors.text, textAlign: 'center' },
    kayoSub: { ...text.bodySmall, color: colors.textMuted, textAlign: 'center' },
    kayoStage: { alignSelf: 'center', width: about.kayo.width, height: about.kayo.height },
    /** Titik di lantai; badan Kayo berdiri tepat di atasnya. */
    kayoFloor: {
      position: 'absolute',
      left: about.kayo.width / 2,
      bottom: about.kayo.floor,
      transform: [{ scale: about.kayo.scale }],
    },
    kayoBody: { left: -KAYO_BODY.w / 2, top: -KAYO_BODY.h, transformOrigin: 'bottom' },
    kayoEyes: { marginTop: -KAYO_BODY.shade / 2 },
    kayoDizzy: { position: 'absolute', top: DIZZY_EYE.y - DIZZY_EYE.size / 2 - KAYO_BODY.shade / 2, width: DIZZY_EYE.size, height: DIZZY_EYE.size },
    kayoHeart: { position: 'absolute', left: -about.kayo.heart / 2, top: -KAYO_BODY.h - about.kayo.heart / 2, width: about.kayo.heart, height: about.kayo.heart },
    kayoSnooze: { position: 'absolute', left: KAYO_BODY.w / 2 - 6, top: -KAYO_BODY.h + 6, width: about.kayo.snooze, height: about.kayo.snooze },
    kayoFill: StyleSheet.absoluteFillObject,
    kayoShadow: {
      position: 'absolute',
      left: (about.kayo.width - about.kayo.shadowWidth) / 2,
      bottom: about.kayo.floor - about.kayo.shadowHeight / 2,
      width: about.kayo.shadowWidth,
      height: about.kayo.shadowHeight,
      borderRadius: about.kayo.shadowHeight / 2,
      backgroundColor: KAWAL_STORY.shadowOnLight,
    },
    version: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: about.cardPadding,
      paddingVertical: about.versionPaddingY,
      borderRadius: radius.md,
      borderWidth: border.thin,
      borderColor: colors.line,
      backgroundColor: colors.surface,
    },
    versionLabel: { ...text.buttonSmall, color: colors.textMuted },
    versionValue: { ...text.buttonSmall, color: colors.text },
    devMessage: { ...text.bodySmall, color: colors.textMuted, textAlign: 'center' },
  });
};
