import { StyleSheet } from 'react-native';
import type { AppTheme } from '../../../theme/tokens.ts';

export const createStyles = (THEME: AppTheme) => StyleSheet.create({
  previewCard: {
    padding: THEME.spacing.lg,
    alignItems: 'center',
  },
  previewTime: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 44,
    lineHeight: 52,
    fontWeight: '800',
    color: THEME.colors.ink,
  },
  previewInner: {
    alignSelf: 'stretch',
    marginTop: THEME.spacing.md,
    backgroundColor: THEME.colors.surfacePure,
    borderWidth: THEME.shapes.border.width,
    borderColor: THEME.colors.line,
    borderRadius: THEME.shapes.radius.micro,
    padding: THEME.spacing.md,
  },
  previewTitle: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 15,
    lineHeight: 20,
    color: THEME.colors.ink,
  },
  previewHint: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 12,
    lineHeight: 17,
    color: THEME.colors.stoneDeep,
    marginTop: THEME.spacing.md,
    textAlign: 'center',
  },
  sectionLabel: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 14,
    lineHeight: 20,
    color: THEME.colors.ink,
  },
  group: {
    gap: THEME.spacing.md,
  },
});
