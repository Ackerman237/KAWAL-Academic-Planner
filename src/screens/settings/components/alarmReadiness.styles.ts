import { StyleSheet } from 'react-native';
import type { AppTheme } from '../../../theme/tokens.ts';

export const createStyles = (THEME: AppTheme) => StyleSheet.create({
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  title: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 16,
    lineHeight: 22,
    color: THEME.colors.ink,
  },
  desc: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 12,
    lineHeight: 18,
    color: THEME.colors.stoneDeep,
    marginBottom: THEME.spacing.md,
  },
  list: {
    gap: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    backgroundColor: THEME.colors.surfaceAlt,
    borderWidth: THEME.shapes.border.width,
    borderColor: THEME.colors.line,
    borderRadius: THEME.shapes.radius.micro,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  rowText: {
    flex: 1,
  },
  rowLabel: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 13,
    color: THEME.colors.ink,
  },
  rowHint: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 12,
    lineHeight: 17,
    color: THEME.colors.stoneDeep,
    marginTop: 2,
  },
  rowAction: {
    alignItems: 'flex-end',
    gap: 6,
  },
});
