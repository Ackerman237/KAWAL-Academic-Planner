import { StyleSheet } from 'react-native';
import type { AppTheme } from '../../../theme/tokens.ts';

export const createStyles = (THEME: AppTheme) => StyleSheet.create({
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  sectionTitle: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 16,
    lineHeight: 22,
    color: THEME.colors.ink,
  },
  sectionDesc: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 12,
    lineHeight: 18,
    color: THEME.colors.stoneDeep,
    marginBottom: THEME.spacing.md,
  },
  queueInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: THEME.colors.surfaceAlt,
    borderWidth: THEME.shapes.border.width,
    borderColor: THEME.colors.line,
    borderRadius: THEME.shapes.radius.micro,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  queueInfoText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 13,
    color: THEME.colors.ink,
  },
  queueBadge: {
    backgroundColor: THEME.colors.primary,
    borderWidth: THEME.shapes.border.width,
    borderColor: THEME.colors.line,
    borderRadius: THEME.shapes.radius.micro,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  queueBadgeText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 12,
    color: THEME.colors.onPrimary,
  },
  actionRow: {
    gap: 8,
    marginBottom: THEME.spacing.md,
  },
  brandList: {
    gap: 8,
  },
  brandItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: THEME.colors.surfaceAlt,
    borderWidth: THEME.shapes.border.width,
    borderColor: THEME.colors.line,
    borderRadius: THEME.shapes.radius.micro,
    padding: 10,
  },
  brandDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: THEME.colors.coral,
    borderWidth: 1,
    borderColor: THEME.colors.line,
    marginTop: 5,
  },
  brandTextGroup: {
    flex: 1,
  },
  brandName: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 13,
    color: THEME.colors.ink,
  },
  brandTip: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 12,
    lineHeight: 17,
    color: THEME.colors.stoneDeep,
    marginTop: 2,
  },
});
