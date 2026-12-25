import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import { useMotion } from '../../../features/device/useMotion.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { createStyles } from '../backup.styles.ts';

/** Bilah progres tanpa persentase: Drive tidak melaporkan kemajuan unggahan. */
export const SyncBar: React.FC = () => {
  const styles = useThemedStyles(createStyles);
  const { barFill, barMs } = useTheme().theme.kawal.backup;
  const motion = useMotion();
  const [width, setWidth] = useState(0);
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!motion.enabled || width === 0) return;
    progress.setValue(0);
    const loop = Animated.loop(
      Animated.timing(progress, { toValue: 1, duration: barMs, easing: Easing.inOut(Easing.ease), useNativeDriver: true })
    );
    loop.start();
    return () => loop.stop();
  }, [motion.enabled, width, progress, barMs]);

  const fill = width * barFill;
  return (
    <View style={styles.barTrack} onLayout={(e) => setWidth(e.nativeEvent.layout.width)} accessibilityRole="progressbar">
      <Animated.View
        style={[
          styles.barFill,
          { width: fill },
          motion.enabled && { transform: [{ translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [-fill, width] }) }] },
        ]}
      />
    </View>
  );
};
