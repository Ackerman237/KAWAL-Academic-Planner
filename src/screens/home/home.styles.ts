import { StyleSheet } from 'react-native';
import { THEME } from '../../theme/tokens.ts';

export const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: THEME.colors.paper,
  },
  scrollContent: {
    paddingHorizontal: THEME.spacing.lg,
    paddingTop: THEME.spacing.md,
    paddingBottom: THEME.spacing.bottomNavClearance,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: THEME.spacing.lg,
  },
  headerLeft: {
    flex: 1,
  },
  headerDate: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: THEME.typography.sizes.displayLg.fontSize,
    lineHeight: THEME.typography.sizes.displayLg.lineHeight,
    fontWeight: '700',
    color: THEME.colors.ink,
    letterSpacing: -0.5,
  },
  headerSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: THEME.spacing.xs,
    gap: THEME.spacing.sm,
  },
  headerSubtitle: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: THEME.typography.sizes.bodyMd.fontSize,
    color: THEME.colors.ink,
    opacity: 0.8,
    fontWeight: '500',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: THEME.spacing.sm,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: THEME.shapes.radius.card,
    backgroundColor: THEME.colors.surfacePure,
    borderWidth: THEME.shapes.border.width,
    borderColor: THEME.colors.ink,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 3,
    marginBottom: 3,
    // Native mechanical offset shadow
    shadowColor: THEME.colors.ink,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  overdueCard: {
    paddingVertical: THEME.spacing.md,
    paddingHorizontal: THEME.spacing.md,
    marginBottom: THEME.spacing.xl,
  },
  overdueContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  overdueLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: THEME.spacing.sm,
  },
  overdueText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 16,
    fontWeight: '700',
    color: THEME.colors.ink,
  },
  section: {
    marginBottom: THEME.spacing.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: THEME.spacing.md,
  },
  sectionTitle: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: THEME.typography.sizes.headlineMd.fontSize,
    lineHeight: THEME.typography.sizes.headlineMd.lineHeight,
    fontWeight: '700',
    color: THEME.colors.ink,
    letterSpacing: -0.25,
  },
  sectionSubtitle: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: THEME.typography.sizes.bodySm.fontSize,
    color: THEME.colors.ink,
    opacity: 0.7,
  },
  timelineList: {
    gap: THEME.spacing.md,
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  timeColumn: {
    width: 54,
    paddingTop: 4,
  },
  timeStart: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: THEME.typography.sizes.titleMd.fontSize,
    fontWeight: '700',
    color: THEME.colors.ink,
    fontVariant: ['tabular-nums'],
  },
  timeEnd: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: THEME.typography.sizes.bodySm.fontSize,
    fontWeight: '600',
    color: THEME.colors.ink,
    opacity: 0.7,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  cardColumn: {
    flex: 1,
  },
  classCard: {
    padding: THEME.spacing.md,
  },
  chipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: THEME.spacing.xs,
    marginBottom: THEME.spacing.xs,
  },
  classTitle: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: THEME.typography.sizes.titleSm.fontSize,
    fontWeight: '700',
    color: THEME.colors.ink,
    marginBottom: THEME.spacing.xs,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: THEME.spacing.xs,
  },
  locationText: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: THEME.typography.sizes.bodySm.fontSize,
    color: THEME.colors.ink,
    opacity: 0.8,
  },
  tasksList: {
    gap: THEME.spacing.sm,
  },
  taskCard: {
    padding: THEME.spacing.md,
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: THEME.spacing.md,
  },
  taskDetails: {
    flex: 1,
  },
  taskTitle: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: THEME.typography.sizes.titleSm.fontSize,
    fontWeight: '700',
    color: THEME.colors.ink,
    marginBottom: THEME.spacing.xs,
  },
  taskTitleDone: {
    textDecorationLine: 'line-through',
    opacity: 0.5,
  },
  taskMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: THEME.spacing.sm,
  },
  taskDueText: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: THEME.typography.sizes.bodySm.fontSize,
    color: THEME.colors.ink,
    opacity: 0.7,
  },
  weekCard: {
    padding: THEME.spacing.md,
  },
  weekHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: THEME.spacing.md,
  },
  weekHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: THEME.spacing.sm,
  },
  weekTitle: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: THEME.typography.sizes.titleSm.fontSize,
    fontWeight: '700',
    color: THEME.colors.ink,
  },
  weekRange: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: THEME.typography.sizes.bodySm.fontSize,
    color: THEME.colors.ink,
    opacity: 0.7,
  },
  daysRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  dayCol: {
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: THEME.shapes.radius.input,
  },
  dayColActive: {
    backgroundColor: THEME.colors.primary,
    borderWidth: THEME.shapes.border.width,
    borderColor: THEME.colors.ink,
  },
  dayLabel: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 10,
    fontWeight: '600',
    color: THEME.colors.ink,
    marginBottom: 2,
  },
  dayNum: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 14,
    fontWeight: '700',
    color: THEME.colors.ink,
    fontVariant: ['tabular-nums'],
  },
  dotsContainer: {
    flexDirection: 'row',
    gap: 2,
    marginTop: 4,
    height: 4,
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: THEME.colors.ink,
  },
});
