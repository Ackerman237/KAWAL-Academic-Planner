import React, { memo } from 'react';
import { Animated, Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import { KAYO_IDLE, kayoEyes } from '../../../../domain/kayo.ts';
import { LOGO } from '../../../../domain/logoMark.ts';
import { useMotion } from '../../../../features/device/useMotion.ts';
import { useTheme, useThemedStyles } from '../../../../theme/ThemeProvider.tsx';
import { EYES_VIEW_BOX, EYE_COLOR, kayoStyles } from '../../../splash/kayo.styles.ts';
import { DIZZY_EYE, createStyles } from '../about.styles.ts';
import { HOLD_MS, useKayoPetting } from './useKayoPetting.ts';

const OPEN = kayoEyes(KAYO_IDLE);
const SMILE = kayoEyes({ ...KAYO_IDLE, happy: 1 });
const SHUT: [string, number] = ['M27 65Q36 75 45 65M59 65Q68 75 77 65', 6];
/** Pusaran kiri dan kanan digambar terpisah supaya masing-masing berputar di tempatnya. */
const [SPIRALS, SPIRAL_WIDTH] = kayoEyes({ ...KAYO_IDLE, dizzy: 1 });
const DIZZY = SPIRALS.split('M').slice(1).map((d, i) => ({ d: `M${d}`, left: (DIZZY_EYE.x[i] ?? 0) - DIZZY_EYE.size / 2 }));

const Eyes: React.FC<{ art: [string, number] }> = ({ art }) => (
  <View style={kayoStyles.eyesArt}>
    <Svg width="100%" height="100%" viewBox={EYES_VIEW_BOX}>
      <Path d={art[0]} strokeWidth={art[1]} stroke={EYE_COLOR} strokeLinecap="round" fill="none" />
    </Svg>
  </View>
);

/** Kayo di layar Tentang: diketuk melompat, dielus keenakan, ditahan gepeng, didiamkan mengantuk. */
export const KayoHello = memo(function KayoHello() {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const { kayo } = useTheme().theme.kawal.about;
  const on = useMotion().enabled;
  const { move, pet } = useKayoPetting(on);
  const eyes = [kayoStyles.eyes, styles.kayoEyes];

  return (
    <View {...pet.rubHandlers} style={styles.kayoStage}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('about.kayoLabel')}
        onPress={pet.tap}
        onLongPress={pet.hold}
        onPressOut={pet.letGo}
        delayLongPress={HOLD_MS}
        style={styles.kayoFill}
      >
        <Animated.View style={[styles.kayoShadow, on && move.shadow]} />
        <View style={styles.kayoFloor}>
          <Animated.View style={[kayoStyles.body, styles.kayoBody, on && move.body]}>
            {LOGO.rings.map((r, i) => (
              <Animated.View key={r.x} style={[kayoStyles.ring, { left: r.x }, on && move.ears[i]]} />
            ))}
            <View style={kayoStyles.shade} />
            <View style={kayoStyles.face} />
            <Animated.View style={[eyes, move.faces.open]}>
              <Animated.View style={[styles.kayoFill, on && move.glance]}>
                <Eyes art={OPEN} />
              </Animated.View>
            </Animated.View>
            <Animated.View style={[eyes, move.faces.smile]}>
              <Eyes art={SMILE} />
            </Animated.View>
            <Animated.View style={[eyes, move.faces.joy, on && move.follow]}>
              <Eyes art={SMILE} />
            </Animated.View>
            <Animated.View style={[eyes, move.faces.shut]}>
              <Eyes art={SHUT} />
            </Animated.View>
            <Animated.View style={[styles.kayoFill, move.faces.dizzy]}>
              {DIZZY.map(({ d, left }) => (
                <Animated.View key={d} style={[styles.kayoDizzy, { left }, on && move.spin]}>
                  <Svg
                    width="100%"
                    height="100%"
                    viewBox={`${left} ${DIZZY_EYE.y - DIZZY_EYE.size / 2} ${DIZZY_EYE.size} ${DIZZY_EYE.size}`}
                  >
                    <Path d={d} strokeWidth={SPIRAL_WIDTH} stroke={EYE_COLOR} strokeLinecap="round" fill="none" />
                  </Svg>
                </Animated.View>
              ))}
            </Animated.View>
          </Animated.View>
          {on &&
            move.hearts.map((style, i) => (
              <Animated.View key={i} pointerEvents="none" style={[styles.kayoHeart, style]}>
                <Svg width="100%" height="100%" viewBox="-8 -9 16 16">
                  <Path d="M0 5C-9-3-5-10 0-5C5-10 9-3 0 5Z" fill={kayo.heartColor} />
                </Svg>
              </Animated.View>
            ))}
          {on &&
            move.snooze.map((style, i) => (
              <Animated.View key={i} pointerEvents="none" style={[styles.kayoSnooze, style]}>
                <Svg width="100%" height="100%" viewBox="-3 -3 16 16">
                  <Path d="M0 0H10L0 10H10" stroke={kayo.snoozeColor} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" fill="none" />
                </Svg>
              </Animated.View>
            ))}
        </View>
      </Pressable>
    </View>
  );
});
