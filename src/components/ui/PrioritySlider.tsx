import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, PanResponder, View, Text, StyleSheet, type LayoutChangeEvent } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { AppTheme } from '../../theme/tokens.ts';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';
import type { TaskPriority } from '../../domain/types.ts';
import { pointerToPosition, positionToPriority } from '../../domain/prioritySlider.ts';

export interface PrioritySliderProps {
  value: TaskPriority;
  onChange: (next: TaskPriority) => void;
}

const THUMB_SIZE = 30;
const TRACK_HEIGHT = 14;
const EDGE_INSET = 28;
const LEVELS: TaskPriority[] = [0, 1, 2];
const LABEL_KEYS = ['priority.low', 'priority.medium', 'priority.high'] as const;

/**
 * Slider prioritas tiga posisi (kiri Rendah, tengah Sedang, kanan Tinggi).
 * Warna jempol dan isi trek berubah mulus hijau → kuning → merah saat digeser,
 * lalu jempol menempel ke posisi terdekat saat dilepas.
 */
export const PrioritySlider: React.FC<PrioritySliderProps> = ({ value, onChange }) => {
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();

  const position = useRef(new Animated.Value(value)).current;
  const [trackWidth, setTrackWidth] = useState(0);
  const [liveLevel, setLiveLevel] = useState<TaskPriority>(value);

  // Nilai terbaru untuk PanResponder (dibuat sekali) tanpa menutup state basi.
  const widthRef = useRef(0);
  const valueRef = useRef(value);
  const onChangeRef = useRef(onChange);
  const liveLevelRef = useRef<TaskPriority>(value);
  const draggingRef = useRef(false);
  valueRef.current = value;
  onChangeRef.current = onChange;

  const syncLiveLevel = (pos: number) => {
    const level = positionToPriority(pos);
    if (level !== liveLevelRef.current) {
      liveLevelRef.current = level;
      setLiveLevel(level);
    }
  };

  const snapTo = (level: TaskPriority) => {
    Animated.spring(position, {
      toValue: level,
      useNativeDriver: false,
      speed: 24,
      bounciness: 6,
    }).start();
  };

  // Ikuti perubahan dari luar (mis. form di-reset) selama tidak sedang digeser.
  useEffect(() => {
    if (draggingRef.current) return;
    liveLevelRef.current = value;
    setLiveLevel(value);
    snapTo(value);
  }, [value]);

  const panResponder = useMemo(() => {
    let grabX = 0;
    const moveTo = (x: number) => {
      const pos = pointerToPosition(x, widthRef.current, THUMB_SIZE);
      position.setValue(pos);
      syncLiveLevel(pos);
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (evt) => {
        draggingRef.current = true;
        position.stopAnimation();
        grabX = evt.nativeEvent.locationX;
        moveTo(grabX);
      },
      onPanResponderMove: (_evt, gesture) => moveTo(grabX + gesture.dx),
      onPanResponderRelease: (_evt, gesture) => {
        draggingRef.current = false;
        const pos = pointerToPosition(grabX + gesture.dx, widthRef.current, THUMB_SIZE);
        const level = positionToPriority(pos);
        liveLevelRef.current = level;
        setLiveLevel(level);
        snapTo(level);
        if (level !== valueRef.current) onChangeRef.current(level);
      },
      onPanResponderTerminate: () => {
        draggingRef.current = false;
        liveLevelRef.current = valueRef.current;
        setLiveLevel(valueRef.current);
        snapTo(valueRef.current);
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [position]);

  const onLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    widthRef.current = w;
    setTrackWidth(w);
  };

  const { priorityLow, priorityMid, priorityHigh } = THEME.colors;
  const color = position.interpolate({
    inputRange: [0, 1, 2],
    outputRange: [priorityLow, priorityMid, priorityHigh],
  });
  const usable = Math.max(0, trackWidth - THUMB_SIZE);
  const thumbLeft = position.interpolate({
    inputRange: [0, 2],
    outputRange: [0, usable],
    extrapolate: 'clamp',
  });
  const fillWidth = position.interpolate({
    inputRange: [0, 2],
    outputRange: [THUMB_SIZE / 2, THUMB_SIZE / 2 + usable],
    extrapolate: 'clamp',
  });

  const step = (delta: 1 | -1) => {
    const next = Math.min(2, Math.max(0, valueRef.current + delta)) as TaskPriority;
    if (next !== valueRef.current) onChangeRef.current(next);
  };

  return (
    <View style={styles.wrapper}>
      <View
        style={styles.touchArea}
        onLayout={onLayout}
        {...panResponder.panHandlers}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={t('taskForm.priority')}
        accessibilityValue={{ text: t(LABEL_KEYS[value]) }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => step(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
      >
        <View style={styles.track} pointerEvents="none">
          <Animated.View style={[styles.fill, { width: fillWidth, backgroundColor: color }]} />
        </View>
        {trackWidth > 0 &&
          LEVELS.map((level) => (
            <View
              key={level}
              pointerEvents="none"
              style={[styles.tick, { left: THUMB_SIZE / 2 + (usable * level) / 2 - 1 }]}
            />
          ))}
        <Animated.View
          pointerEvents="none"
          style={[styles.thumb, { left: thumbLeft, backgroundColor: color }]}
        />
      </View>

      <View style={styles.labelsRow} pointerEvents="none">
        {LEVELS.map((level) => (
          <Text
            key={level}
            style={[
              styles.label,
              level === 1 && styles.labelMid,
              level === 2 && styles.labelEnd,
              liveLevel === level && styles.labelActive,
            ]}
          >
            {t(LABEL_KEYS[level])}
          </Text>
        ))}
      </View>
    </View>
  );
};

const createStyles = (THEME: AppTheme) =>
  StyleSheet.create({
    // Jarak dari tepi layar agar menggeser ke ujung tidak memicu gestur kembali Android.
    wrapper: {
      gap: 6,
      paddingHorizontal: EDGE_INSET,
    },
    touchArea: {
      height: 44,
      justifyContent: 'center',
    },
    track: {
      height: TRACK_HEIGHT,
      borderWidth: THEME.shapes.border.width,
      borderColor: THEME.colors.line,
      borderRadius: TRACK_HEIGHT / 2,
      backgroundColor: THEME.colors.surfacePure,
      overflow: 'hidden',
    },
    fill: {
      height: '100%',
    },
    tick: {
      position: 'absolute',
      top: 11,
      width: 2,
      height: 22,
      backgroundColor: THEME.colors.line,
      opacity: 0.35,
    },
    thumb: {
      position: 'absolute',
      top: (44 - THUMB_SIZE) / 2,
      width: THUMB_SIZE,
      height: THUMB_SIZE,
      borderRadius: THUMB_SIZE / 2,
      borderWidth: THEME.shapes.border.width,
      borderColor: THEME.colors.line,
      shadowColor: THEME.colors.shadow,
      shadowOffset: { width: 2, height: 2 },
      shadowOpacity: 1,
      shadowRadius: 0,
      elevation: 2,
      boxShadow: THEME.shadows.sm.boxShadow,
    },
    labelsRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    label: {
      flex: 1,
      fontFamily: THEME.typography.fonts.headline,
      fontSize: 12,
      fontWeight: '600',
      color: THEME.colors.mutedStrong,
    },
    labelMid: {
      textAlign: 'center',
    },
    labelEnd: {
      textAlign: 'right',
    },
    labelActive: {
      fontWeight: '800',
      color: THEME.colors.ink,
    },
  });
