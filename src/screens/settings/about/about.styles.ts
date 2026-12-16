import { StyleSheet } from 'react-native';
import { THEME } from '../../../theme/tokens.ts';

export const styles = StyleSheet.create({
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: THEME.spacing.md,
    marginBottom: THEME.spacing.md,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: THEME.shapes.radius.micro,
    backgroundColor: THEME.colors.primary,
    borderWidth: THEME.shapes.border.width,
    borderColor: THEME.colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 18,
    lineHeight: 24,
    color: THEME.colors.ink,
  },
  tagline: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 12,
    lineHeight: 16,
    color: THEME.colors.stoneDeep,
    marginTop: 2,
  },
  description: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 13,
    lineHeight: 20,
    color: THEME.colors.ink,
  },
  infoRow: {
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
  infoLabel: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 13,
    color: THEME.colors.ink,
  },
  infoValue: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 13,
    color: THEME.colors.stoneDeep,
  },
});
