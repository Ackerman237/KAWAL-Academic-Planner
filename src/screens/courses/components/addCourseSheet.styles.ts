import { StyleSheet } from 'react-native';
import type { AppTheme } from '../../../theme/tokens.ts';

export const createStyles = (THEME: AppTheme) => StyleSheet.create({
  inputGroup: {
  },
  inputLabel: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 11,
    fontWeight: '600',
    color: THEME.colors.ink,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  input: {
    backgroundColor: THEME.colors.surface,
    borderWidth: THEME.shapes.border.width,
    borderColor: THEME.colors.line,
    borderRadius: THEME.shapes.radius.input,
    paddingVertical: 9,
    paddingHorizontal: THEME.spacing.md,
    fontFamily: THEME.typography.fonts.body,
    fontSize: 14,
    color: THEME.colors.ink,
  },
  sksRow: {
    flexDirection: 'row',
    gap: 8,
  },
  sksChip: {
    flex: 1,
    paddingVertical: 7,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: THEME.shapes.radius.input,
    borderWidth: 2,
    borderColor: THEME.colors.line,
    backgroundColor: THEME.colors.surfacePure,
  },
  sksChipActive: {
    backgroundColor: THEME.colors.primary,
  },
  sksChipText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 13,
    fontWeight: '600',
    color: THEME.colors.ink,
  },
  sksChipTextActive: {
    color: THEME.colors.onPrimary,
    fontWeight: '800',
  },
  colorRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  colorCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: THEME.colors.line,
  },
  colorCircleSelected: {
    borderWidth: 3,
    transform: [{ scale: 1.15 }],
  },

  // Jadwal kuliah
  scheduleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  scheduleHeaderLabel: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 11,
    fontWeight: '600',
    color: THEME.colors.ink,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  scheduleBox: {
    borderWidth: THEME.shapes.border.width,
    borderColor: THEME.colors.line,
    borderRadius: THEME.shapes.radius.input,
    backgroundColor: THEME.colors.surface,
    padding: 10,
    gap: 8,
    marginBottom: 12,
  },
  dayRow: {
    flexDirection: 'row',
    gap: 4,
  },
  dayChip: {
    flex: 1,
    paddingVertical: 6,
    alignItems: 'center',
    borderRadius: THEME.shapes.radius.micro,
    borderWidth: 1.5,
    borderColor: THEME.colors.line,
    backgroundColor: THEME.colors.surfacePure,
  },
  dayChipActive: {
    backgroundColor: THEME.colors.primary,
  },
  dayChipText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 11,
    fontWeight: '600',
    color: THEME.colors.ink,
  },
  dayChipTextActive: {
    color: THEME.colors.onPrimary,
  },
  timeRows: {
    flexDirection: 'row',
    gap: 8,
  },
  timeField: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: THEME.shapes.radius.micro,
    borderWidth: 1.5,
    borderColor: THEME.colors.line,
    backgroundColor: THEME.colors.surfacePure,
  },
  timeFieldStatic: {
    backgroundColor: THEME.colors.surfaceSunken,
  },
  timeLabel: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 10,
    color: THEME.colors.mutedStrong,
  },
  timeValue: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 14,
    fontWeight: '600',
    color: THEME.colors.ink,
  },
  scheduleError: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 11,
    color: THEME.colors.coralInk,
  },
  scheduleHint: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 10,
    color: THEME.colors.muted,
  },

  saveButtonContainer: {
    position: 'relative',
    marginTop: 10,
  },
  saveButtonShadow: {
    position: 'absolute',
    top: THEME.shadows.card.height,
    left: THEME.shadows.card.width,
    right: -THEME.shadows.card.width,
    bottom: -THEME.shadows.card.height,
    backgroundColor: THEME.colors.shadow,
    borderRadius: THEME.shapes.radius.card,
  },
  saveButton: {
    width: '100%',
    paddingVertical: 12,
    backgroundColor: THEME.colors.primary,
    borderRadius: THEME.shapes.radius.card,
    borderWidth: THEME.shapes.border.width,
    borderColor: THEME.colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonDisabled: {
    backgroundColor: THEME.colors.course.stone,
    borderColor: THEME.overlay.tint(0.4),
  },
  saveButtonText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 13,
    fontWeight: '600',
    color: THEME.colors.onPrimary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  saveButtonTextDisabled: {
    color: THEME.overlay.tint(0.4),
  },
});
