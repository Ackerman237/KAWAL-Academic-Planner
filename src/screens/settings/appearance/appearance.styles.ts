import { StyleSheet } from 'react-native';
import type { AppTheme } from '../../../theme/tokens.ts';

export const createStyles = ({ kawal }: AppTheme) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: kawal.colors.bg },
    content: {
      paddingHorizontal: kawal.space.s20,
      paddingTop: kawal.space.s12,
      paddingBottom: kawal.space.s24,
      gap: kawal.settings.sectionGap,
    },
    label: { ...kawal.text.fieldLabel, color: kawal.colors.textMuted },
    modes: { flexDirection: 'row', gap: kawal.space.s8 },
    mode: { height: kawal.settings.modeHeight, paddingHorizontal: kawal.space.s4 },
    modeIdle: { color: kawal.colors.text },

    head: { flexDirection: 'row', justifyContent: 'space-between' },
    chosen: { ...kawal.text.fieldLabel, color: kawal.colors.text },
    grid: { flexDirection: 'row', gap: kawal.settings.swatchGap },
    section: { gap: kawal.settings.swatchGap },

    swatch: {
      flex: 1,
      height: kawal.settings.swatchHeight,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: kawal.settings.swatchRadius,
      borderWidth: kawal.border.thin,
      borderColor: kawal.colors.line,
    },
    fontTile: { height: kawal.settings.fontHeight, gap: 2, backgroundColor: kawal.colors.surface },
    fontTileOn: { backgroundColor: kawal.colors.primarySoft },
    picked: { borderWidth: kawal.settings.swatchBorder, borderColor: kawal.colors.primary },
    sample: { fontSize: kawal.settings.fontSample, color: kawal.colors.text },
    name: { ...kawal.text.label, color: kawal.colors.textMuted },

    navCard: {
      flex: 1,
      height: kawal.settings.navCard.height,
      padding: kawal.settings.navCard.padding,
      gap: kawal.settings.navCard.gap,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: kawal.radius.md,
      borderWidth: kawal.border.thin,
      borderColor: kawal.colors.line,
      backgroundColor: kawal.colors.surface,
    },
    navCardOn: {
      borderWidth: kawal.border.strong,
      borderColor: kawal.colors.primary,
      backgroundColor: kawal.colors.primarySoft,
    },
    preview: {
      alignSelf: 'stretch',
      height: kawal.settings.navCard.preview,
      borderRadius: kawal.radius.sm,
      overflow: 'hidden',
      backgroundColor: kawal.colors.bg,
    },
    previewFloating: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: kawal.settings.navCard.gapX,
    },
    previewLeft: { flexDirection: 'row-reverse' },
    previewMerged: { justifyContent: 'flex-end' },
    miniBar: {
      ...kawal.settings.navCard.bar,
      flexShrink: 1,
      borderRadius: kawal.radius.pill,
      borderWidth: kawal.border.thin,
      borderColor: kawal.colors.line,
      backgroundColor: kawal.colors.surface,
    },
    miniButton: {
      width: kawal.settings.navCard.button,
      height: kawal.settings.navCard.button,
      borderRadius: kawal.radius.pill,
      backgroundColor: kawal.colors.primary,
    },
    navName: { ...kawal.text.fieldLabel, color: kawal.colors.text },
    navNameOn: { color: kawal.colors.primary },
    side: { gap: kawal.settings.swatchGap, paddingTop: kawal.settings.swatchGap },
    locked: { opacity: kawal.nav.lockedOpacity },
    segment: { height: kawal.settings.segmentHeight },
  });
