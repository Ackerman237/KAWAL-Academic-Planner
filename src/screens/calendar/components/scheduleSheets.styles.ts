import { StyleSheet } from 'react-native';
import type { AppTheme } from '../../../theme/tokens.ts';

export const createStyles = ({ kawal }: AppTheme) => StyleSheet.create({
  head: { gap: kawal.space.s4 },
  kind: { ...kawal.text.chip, color: kawal.colors.textMuted },
  heading: { ...kawal.text.detailTitle, color: kawal.colors.text },
  when: { ...kawal.text.bodyMedium, color: kawal.colors.textMuted },
  divider: { height: kawal.border.thin, backgroundColor: kawal.colors.line },
  rows: { gap: kawal.space.s12 },
  detailRow: { flexDirection: 'row', gap: kawal.space.s12 },
  detailLabel: { ...kawal.text.bodyMedium, color: kawal.colors.textMuted, width: kawal.calendar.detailLabelWidth },
  detailValue: { ...kawal.text.buttonSmall, color: kawal.colors.text, flex: 1 },
  actions: { gap: 10 },
  linkButton: { alignItems: 'center', paddingTop: 6 },
  link: { ...kawal.text.buttonSmall, color: kawal.colors.textMuted },

  subtitle: { ...kawal.text.eyebrow, color: kawal.colors.textMuted },
  classCard: {
    gap: 6,
    padding: kawal.space.s16,
    borderRadius: kawal.radius.md,
    borderWidth: kawal.border.thin,
    borderColor: kawal.colors.line,
    backgroundColor: kawal.colors.surface,
  },
  classTitle: { ...kawal.text.agendaTitle, color: kawal.colors.text },
  classActions: { flexDirection: 'row', gap: kawal.space.s8 },
  moveButton: {
    flex: 1,
    height: kawal.calendar.actionHeight,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: kawal.radius.pill,
    backgroundColor: kawal.colors.primary,
  },
  moveButtonText: { ...kawal.text.chip, color: kawal.colors.onPrimary },
  dangerOutline: {
    flex: 1,
    height: kawal.calendar.actionHeight,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: kawal.radius.pill,
    borderWidth: kawal.border.thin,
    borderColor: kawal.colors.danger,
    backgroundColor: kawal.colors.surface,
  },
  dangerOutlineText: { ...kawal.text.chip, color: kawal.colors.danger },
});
