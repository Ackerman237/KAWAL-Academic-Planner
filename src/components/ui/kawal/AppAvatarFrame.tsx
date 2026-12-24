import React, { useSyncExternalStore } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';
import { getRing, getSelectedFrame, subscribeAvatarFrame } from '../../../data/repositories/avatarFrameRepo.ts';
import type { FrameId } from '../../../domain/avatarFrame.ts';
import { KAWAL_FRAME } from '../../../theme/tokens.ts';

interface AppAvatarFrameProps {
  /** Garis tengah avatar bulat yang dibingkai. */
  size: number;
  /** Untuk contoh di layar pilihan; tanpa ini memakai bingkai yang dipilih. */
  frame?: FrameId;
  /** Foto dikecilkan sedikit supaya cincin tidak melebihi `size`. */
  compact?: boolean;
  children: React.ReactNode;
}

const { art, ring: RING, box, photo, ringWidth, compact: COMPACT } = KAWAL_FRAME;
const CENTER = box / 2;

const Leaf = ({ x, y, angle }: { x: number; y: number; angle: number }) => (
  <Ellipse cx={x} cy={y} rx={9} ry={4.5} fill={art.leaf} transform={`rotate(${angle} ${x} ${y})`} />
);

/** Hiasan per bingkai, digambar di bidang 120 x 120 dengan foto di tengah. */
const DECOR: Record<FrameId, React.ReactNode> = {
  plain: null,
  sprout: (
    <G>
      <Path d="M60 24v-8" stroke={art.leaf} strokeWidth={3} />
      <Leaf x={51} y={15} angle={30} />
      <Leaf x={69} y={15} angle={-30} />
    </G>
  ),
  cat: (
    <G>
      <Path d="M27 38L29 11L50 25z" fill={art.fur} />
      <Path d="M93 38L91 11L70 25z" fill={art.fur} />
      <Path
        d="M38 98q11-7 22 0q11-7 22 0v13q-11-7-22 0q-11-7-22 0z"
        fill={art.paper}
        stroke={art.ink}
        strokeWidth={2.5}
      />
    </G>
  ),
  owl: (
    <G>
      <Path d="M30 33L27 11L49 24zM90 33L93 11L71 24z" fill={art.feather} />
      <Circle cx={49} cy={22} r={10} fill={art.paper} stroke={art.feather} strokeWidth={3} />
      <Circle cx={71} cy={22} r={10} fill={art.paper} stroke={art.feather} strokeWidth={3} />
      <Circle cx={49} cy={22} r={4} fill={art.ink} />
      <Circle cx={71} cy={22} r={4} fill={art.ink} />
      <Path d="M60 27l-5 6h10z" fill={art.gold} />
    </G>
  ),
  toga: (
    <G>
      <Path d="M60 5L95 18L60 31L25 18z" fill={art.ink} stroke={art.gold} strokeWidth={1.5} />
      <Path d="M44 26v8q16 7 32 0v-8" fill={art.ink} />
      <Path d="M90 19v21" stroke={art.gold} strokeWidth={3} />
      <Circle cx={90} cy={42} r={4} fill={art.gold} />
    </G>
  ),
  diligent: (
    <G>
      <Leaf x={20} y={46} angle={100} />
      <Leaf x={16} y={64} angle={85} />
      <Leaf x={21} y={82} angle={60} />
      <Leaf x={100} y={46} angle={80} />
      <Leaf x={104} y={64} angle={95} />
      <Leaf x={99} y={82} angle={120} />
      <Path d="M60 90l4 9 10 1-8 6 3 10-9-6-9 6 3-10-8-6 10-1z" fill={art.gold} stroke={art.ink} strokeWidth={2} />
    </G>
  ),
};

/** Cincin dan hiasan di sekeliling avatar bulat; tidak menangkap sentuhan. */
export function AppAvatarFrame({ size, frame, compact = false, children }: AppAvatarFrameProps) {
  const selected = useSyncExternalStore(subscribeAvatarFrame, getSelectedFrame);
  const ring = useSyncExternalStore(subscribeAvatarFrame, getRing);
  const shape = frame ?? selected;
  const width = compact ? COMPACT.ringWidth : ringWidth;
  // Tanpa cincin dan hiasan, foto tetap penuh.
  const bare = ring === 'none' && shape === 'plain';
  const scale = compact && !bare ? photo / (photo + 2 * width) : 1;
  const drawn = (size * scale * box) / photo;
  const offset = (size - drawn) / 2;

  return (
    <View style={{ width: size, height: size }}>
      <View style={{ transform: [{ scale }] }}>{children}</View>
      <View pointerEvents="none" style={{ position: 'absolute', left: offset, top: offset }}>
        <Svg width={drawn} height={drawn} viewBox={`0 0 ${box} ${box}`}>
          {ring !== 'none' && (
            <Circle
              cx={CENTER}
              cy={CENTER}
              r={(photo + width) / 2}
              fill="none"
              stroke={RING[ring]}
              strokeWidth={width}
            />
          )}
          <G
            transform={compact ? `translate(${CENTER} ${CENTER}) scale(${COMPACT.decorScale}) translate(${-CENTER} ${-CENTER})` : undefined}
          >
            {DECOR[shape]}
          </G>
        </Svg>
      </View>
    </View>
  );
}
