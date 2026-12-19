import { StyleSheet } from 'react-native';
import type { AppTheme } from '../../../theme/tokens.ts';

export const createStorageCardStyles = (THEME: AppTheme) => StyleSheet.create({
  rowsBox: {
    backgroundColor: THEME.colors.surfaceAlt,
    borderRadius: THEME.shapes.radius.micro,
    borderWidth: THEME.shapes.border.width,
    borderColor: THEME.colors.line,
    marginBottom: THEME.spacing.lg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: THEME.spacing.md,
    padding: THEME.spacing.sm,
  },
  rowDivider: {
    borderTopWidth: THEME.shapes.border.width,
    borderTopColor: THEME.colors.line,
  },
  rowTextGroup: {
    flex: 1,
  },
  rowLabel: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 13,
    lineHeight: 18,
    color: THEME.colors.ink,
  },
  rowHint: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 12,
    lineHeight: 16,
    color: THEME.colors.stoneDeep,
  },
  rowValue: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 14,
    color: THEME.colors.ink,
    textAlign: 'right',
  },
  countsText: {
    flex: 1,
    fontFamily: THEME.typography.fonts.body,
    fontSize: 12,
    lineHeight: 18,
    color: THEME.colors.ink,
  },
});
