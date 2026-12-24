import { StyleSheet } from 'react-native';
import type { AppTheme } from '../../theme/tokens.ts';

export const createStyles = ({ kawal }: AppTheme) => StyleSheet.create({
  // Selebar layar supaya kartu bergeser penuh; jarak tepinya dipindah ke tiap halaman.
  carousel: { marginHorizontal: -kawal.space.s20, gap: kawal.space.s12 },
  page: { paddingHorizontal: kawal.space.s20 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
  dot: {
    width: kawal.home.dot,
    height: kawal.home.dot,
    borderRadius: kawal.radius.pill,
    backgroundColor: kawal.colors.primarySoft,
  },
  dotActive: { width: kawal.home.dotActive, backgroundColor: kawal.colors.primary },

  card: {
    flex: 1,
    minHeight: kawal.home.cardMinHeight,
    borderRadius: kawal.radius.lg,
    borderWidth: kawal.border.thin,
    borderColor: kawal.colors.line,
    backgroundColor: kawal.colors.surface,
    overflow: 'hidden',
  },
  body: { flex: 1, padding: kawal.space.s16, gap: 6, justifyContent: 'center' },
  label: { ...kawal.text.label, color: kawal.colors.textMuted },
  title: { ...kawal.text.sheetTitle, color: kawal.colors.text },
  meta: { ...kawal.text.bodySmall, color: kawal.colors.textMuted, flexShrink: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  pill: {
    alignSelf: 'flex-start',
    marginTop: kawal.space.s4,
    paddingHorizontal: kawal.space.s12,
    paddingVertical: 6,
    borderRadius: kawal.radius.pill,
    backgroundColor: kawal.colors.primarySoft,
  },
  pillDanger: { backgroundColor: kawal.colors.dangerSoft },
  pillText: { ...kawal.text.label, color: kawal.colors.primary },
  pillTextDanger: { color: kawal.colors.danger },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },

  ticket: { flexDirection: 'row' },
  side: {
    width: kawal.home.ticketSide,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    backgroundColor: kawal.alarm.screen.accent,
  },
  sideLater: { backgroundColor: kawal.colors.primarySoft },
  sideLate: { backgroundColor: kawal.colors.dangerSoft },
  sideBig: { ...kawal.text.sectionTitle, color: kawal.alarm.screen.bg },
  sideSmall: { ...kawal.text.label, color: kawal.alarm.screen.bg },
  sideTextLater: { color: kawal.colors.text },
  sideTextLate: { color: kawal.colors.danger },

  ringRow: { flexDirection: 'row', alignItems: 'center', gap: kawal.space.s16, padding: kawal.space.s16, flex: 1 },
  ringCenter: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  ringText: { ...kawal.text.sectionTitle, color: kawal.colors.text },
  ringBody: { flex: 1, gap: 4 },

  chart: { flexDirection: 'row', justifyContent: 'space-between', marginTop: kawal.space.s4 },
  column: { alignItems: 'center', justifyContent: 'flex-end', gap: 4 },
  bar: { width: kawal.home.barWidth, borderRadius: 6, backgroundColor: kawal.colors.primarySoft },
  barToday: { backgroundColor: kawal.colors.primary },
  day: { ...kawal.text.label, color: kawal.colors.textMuted },
  dayToday: { color: kawal.colors.text },

  track: { height: 8, borderRadius: kawal.radius.pill, backgroundColor: kawal.colors.primarySoft, marginTop: 6 },
  fill: { height: 8, borderRadius: kawal.radius.pill, backgroundColor: kawal.colors.primary },
});
