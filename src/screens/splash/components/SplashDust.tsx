import React from 'react';
import Animated, { useAnimatedStyle, useDerivedValue, type SharedValue } from 'react-native-reanimated';
import { DUST_TIME, dustPose, dustRadius, type DustBurst } from '../../../domain/kayo.ts';
import { KAWAL_STORY as S } from '../../../theme/tokens.ts';
import { stageStyles as styles } from '../story.styles.ts';

const TONES = S.dust;

const Grain: React.FC<{ index: number; bursts: readonly DustBurst[]; active: SharedValue<number> }> = ({
  index,
  bursts,
  active,
}) => {
  const r = dustRadius(index);
  const animated = useAnimatedStyle(() => {
    if (active.value < 0) return { opacity: 0 };
    const n = Math.floor(active.value);
    const burst = bursts[n]!;
    if (index >= burst.count) return { opacity: 0 };
    const p = dustPose(burst, index, active.value - n);
    return {
      opacity: p[3],
      backgroundColor: TONES[burst.tone],
      transform: [{ translateX: p[0] - r }, { translateY: p[1] - r }, { scale: p[2] }],
    };
  });
  return <Animated.View style={[styles.mote, { width: r * 2, height: r * 2, borderRadius: r }, animated]} />;
};

/** Butir debunya dipakai bergantian oleh semburan yang tidak tumpang tindih. */
const Pool: React.FC<{ time: SharedValue<number>; bursts: readonly DustBurst[] }> = ({ time, bursts }) => {
  // Bagian bulat = semburan ke berapa, sisanya = detik sejak menyembur; -1 = tidak ada.
  const active = useDerivedValue(() => {
    for (let i = 0; i < bursts.length; i++) {
      const since = time.value - bursts[i]!.at;
      if (since >= 0 && since < DUST_TIME) return i + since;
    }
    return -1;
  });
  const count = Math.max(...bursts.map((b) => b.count));
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <Grain key={i} index={i} bursts={bursts} active={active} />
      ))}
    </>
  );
};

/** Debu di lantai tiap kali ada yang mendarat. */
export const SplashDust: React.FC<{ time: SharedValue<number>; bursts: readonly DustBurst[] }> = ({ time, bursts }) => {
  const [even] = React.useState(() => bursts.filter((_, i) => i % 2 === 0));
  const [odd] = React.useState(() => bursts.filter((_, i) => i % 2 === 1));
  return (
    <>
      <Pool time={time} bursts={even} />
      <Pool time={time} bursts={odd} />
    </>
  );
};
