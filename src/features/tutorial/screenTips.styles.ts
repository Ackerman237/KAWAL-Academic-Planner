import { StyleSheet } from 'react-native';
import type { AppTheme } from '../../theme/tokens.ts';

export const createStyles = ({ kawal }: AppTheme) => {
  const { tour, alarm, shadows } = kawal;
  const { handle } = tour.tip;
  return StyleSheet.create({
    layer: { ...StyleSheet.absoluteFillObject, zIndex: 40 },
    bubble: { position: 'absolute' },
    handleArea: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
    handlePulse: {
      width: handle.pulseWidth,
      height: handle.pulseHeight,
      borderRadius: handle.pulseHeight / 2,
      borderWidth: tour.pulse,
      borderColor: handle.pulseColor,
      alignItems: 'center',
      justifyContent: 'center',
    },
    handle: {
      width: handle.width,
      height: handle.height,
      borderRadius: handle.height / 2,
      backgroundColor: alarm.screen.accent,
      ...shadows.tipHandle,
    },
  });
};
