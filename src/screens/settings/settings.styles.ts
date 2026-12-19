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
    marginBottom: THEME.spacing.lg,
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
    gap: THEME.spacing.lg,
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
  groupCard: {
    padding: 0,
    overflow: 'hidden',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: THEME.spacing.md,
    paddingVertical: THEME.spacing.md,
    paddingHorizontal: THEME.spacing.md,
  },
  menuRowDivider: {
    borderTopWidth: THEME.shapes.border.width,
    borderTopColor: THEME.colors.line,
  },
  menuRowPressed: {
    backgroundColor: THEME.colors.surfaceAlt,
  },
  menuIconBox: {
    width: 36,
    height: 36,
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
    fontSize: 15,
    lineHeight: 20,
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
    marginTop: THEME.spacing.xl,
    alignItems: 'center',
  },
  versionText: {
    fontFamily: THEME.typography.fonts.headlineMedium,
    fontSize: 12,
    color: THEME.colors.stoneMid,
    letterSpacing: 1,
  },
});
