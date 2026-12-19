import { StyleSheet } from 'react-native';
import type { AppTheme } from '../../theme/tokens.ts';

export const createStyles = (THEME: AppTheme) => StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: THEME.colors.paper,
  },
  scrollContent: {
    paddingHorizontal: THEME.spacing.lg,
    paddingTop: THEME.spacing.lg,
    paddingBottom: THEME.spacing.xxl * 1.5,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: THEME.spacing.md,
    marginBottom: THEME.spacing.xl,
  },
  backButtonContainer: {
    width: 40,
    height: 40,
    position: 'relative',
  },
  backButtonShadow: {
    position: 'absolute',
    top: 3,
    left: 3,
    width: 40,
    height: 40,
    backgroundColor: THEME.colors.shadow,
    borderRadius: THEME.shapes.radius.card,
  },
  backButton: {
    width: 40,
    height: 40,
    backgroundColor: THEME.colors.surfacePure,
    borderRadius: THEME.shapes.radius.card,
    borderWidth: THEME.shapes.border.width,
    borderColor: THEME.colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 24,
    lineHeight: 30,
    color: THEME.colors.ink,
    textTransform: 'uppercase',
    letterSpacing: -0.5,
  },
  sectionsWrap: {
    gap: THEME.spacing.xl,
  },
  sectionBlock: {
    gap: THEME.spacing.sm,
  },
  sectionLabel: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 12,
    lineHeight: 16,
    color: THEME.colors.stoneDeep,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginLeft: 2,
  },
  menuList: {
    flexDirection: 'column',
    gap: THEME.spacing.md,
  },
  menuItemCard: {
    padding: THEME.spacing.lg,
  },
  menuItemInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    flex: 1,
  },
  menuIconBox: {
    width: 40,
    height: 40,
    borderRadius: THEME.shapes.radius.micro,
    backgroundColor: THEME.colors.surfaceAlt,
    borderWidth: THEME.shapes.border.width,
    borderColor: THEME.colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuTextContainer: {
    flex: 1,
  },
  menuItemTitle: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 16,
    lineHeight: 22,
    color: THEME.colors.ink,
  },
  menuItemSubtitle: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 12,
    lineHeight: 16,
    color: THEME.colors.stoneDeep,
    marginTop: 2,
  },
  versionContainer: {
    marginTop: 48,
    alignItems: 'center',
  },
  versionText: {
    fontFamily: THEME.typography.fonts.headlineMedium,
    fontSize: 12,
    color: THEME.colors.stoneMid,
    letterSpacing: 1,
  },
});
