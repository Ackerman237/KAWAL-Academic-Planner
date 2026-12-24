import React from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { STORY_LAYOUT } from '../../../domain/splashStory.ts';
import { KAWAL_ALARM, KAWAL_STORY as S } from '../../../theme/tokens.ts';
import { storyStyles as styles } from '../story.styles.ts';

export interface StoryExitProps {
  u: number;
}

/**
 * Tepi kiri halaman hijau yang bergelombang dengan benang kuning. Saat keluar, seluruh halaman
 * ditarik ke kanan sehingga layar tujuan terlihat langsung di belakangnya.
 */
export const StoryExit: React.FC<StoryExitProps> = ({ u }) => {
  const reach = STORY_LAYOUT.exitWave.reach * u;
  // Digambar di kotak 100 x 100 lalu diregangkan setinggi halaman, apa pun ukuran layarnya.
  const x = (v: number) => (100 * v).toFixed(1);
  const y = x;
  const edge =
    `M${x(0.6)} 0` +
    `C${x(0.05)} ${y(0.22)} ${x(1)} ${y(0.38)} ${x(0.45)} ${y(0.57)}` +
    `C${x(0)} ${y(0.75)} ${x(0.85)} ${y(0.86)} ${x(0.6)} ${y(1)}`;

  return (
    <View pointerEvents="none" style={[styles.edge, { left: -reach, width: reach + 1 }]}>
      <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
        <Path d={`${edge}L101 100L101 0Z`} fill={KAWAL_ALARM.screen.bg} />
        <Path
          d={edge}
          stroke={S.line}
          strokeWidth={STORY_LAYOUT.exitWave.width * u}
          vectorEffect="non-scaling-stroke"
          fill="none"
        />
      </Svg>
    </View>
  );
};
