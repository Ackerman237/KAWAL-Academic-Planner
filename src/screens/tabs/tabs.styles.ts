import { StyleSheet } from 'react-native';
import { THEME } from '../../theme/tokens.ts';

export const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: THEME.colors.paper,
    borderTopWidth: THEME.shapes.border.width,
    borderTopColor: THEME.colors.ink,
    height: THEME.spacing.bottomNavHeight,
    paddingBottom: 6,
    paddingTop: 6,
    elevation: 0,
  },
  tabLabel: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 10,
    fontWeight: '700',
    color: THEME.colors.ink,
  },
  tabItem: {
    paddingHorizontal: 12,
    paddingVertical: 3,
    borderRadius: THEME.shapes.radius.pill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabItemActive: {
    backgroundColor: THEME.colors.primary,
    borderWidth: THEME.shapes.border.width,
    borderColor: THEME.colors.ink,
  },
  fabTabWrapper: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabContainer: {
    top: THEME.fab.offsetY, // Protrude above tab bar
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    width: THEME.fab.buttonSize,
    height: THEME.fab.buttonSize,
  },
  fabShadow: {
    position: 'absolute',
    top: THEME.fab.shadowOffset,
    left: THEME.fab.shadowOffset,
    width: THEME.fab.buttonSize,
    height: THEME.fab.buttonSize,
    borderRadius: THEME.shapes.radius.pill,
    backgroundColor: THEME.colors.ink,
  },
  fabButton: {
    width: THEME.fab.buttonSize,
    height: THEME.fab.buttonSize,
    borderRadius: THEME.shapes.radius.pill,
    backgroundColor: THEME.colors.primary,
    borderWidth: THEME.shapes.border.width,
    borderColor: THEME.colors.ink,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
