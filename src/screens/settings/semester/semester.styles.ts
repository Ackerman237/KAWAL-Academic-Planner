import { StyleSheet } from 'react-native';
import type { AppTheme } from '../../../theme/tokens.ts';

export const createStyles = (THEME: AppTheme) => StyleSheet.create({
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: THEME.spacing.md,
  },
  rowTextCol: {
    flex: 1,
  },
  semesterName: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 16,
    lineHeight: 22,
    color: THEME.colors.ink,
  },
  periodChip: {
    alignSelf: 'flex-start',
    marginTop: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: THEME.shapes.radius.micro,
    borderWidth: THEME.shapes.border.width,
    borderColor: THEME.colors.line,
    backgroundColor: THEME.colors.surfaceAlt,
  },
  periodText: {
    fontFamily: THEME.typography.fonts.bodyBold,
    fontSize: 12,
    color: THEME.colors.ink,
  },
  activeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: THEME.shapes.radius.micro,
    borderWidth: THEME.shapes.border.width,
    borderColor: THEME.colors.line,
    backgroundColor: THEME.colors.mint,
  },
  activeBadgeText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 12,
    color: THEME.colors.onMint,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: THEME.spacing.md,
    marginTop: THEME.spacing.md,
  },
  actionButton: {
    flex: 1,
  },
  formLabel: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 12,
    color: THEME.colors.stoneDeep,
    marginBottom: 6,
  },
  formTitle: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 16,
    lineHeight: 22,
    color: THEME.colors.ink,
    marginBottom: THEME.spacing.md,
  },
  periodRow: {
    flexDirection: 'row',
    gap: THEME.spacing.md,
  },
  periodEditor: {
    marginTop: THEME.spacing.md,
  },
  periodField: {
    flex: 1,
    gap: 6,
  },
  periodClearText: {
    fontFamily: THEME.typography.fonts.bodyBold,
    fontSize: 12,
    color: THEME.colors.stoneDeep,
    textAlign: 'center',
  },
  periodDateBtn: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: THEME.shapes.radius.micro,
    borderWidth: THEME.shapes.border.width,
    borderColor: THEME.colors.line,
    backgroundColor: THEME.colors.surfaceAlt,
  },
  periodDateLabel: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 11,
    color: THEME.colors.stoneDeep,
  },
  periodDateValue: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 14,
    color: THEME.colors.ink,
    marginTop: 2,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: THEME.spacing.md,
  },
  checkBox: {
    width: 22,
    height: 22,
    borderRadius: THEME.shapes.radius.micro,
    borderWidth: THEME.shapes.border.width,
    borderColor: THEME.colors.line,
    backgroundColor: THEME.colors.surfacePure,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBoxActive: {
    backgroundColor: THEME.colors.mint,
  },
  toggleText: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 13,
    color: THEME.colors.ink,
  },
  emptyText: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 13,
    color: THEME.colors.stoneDeep,
    textAlign: 'center',
  },
});
