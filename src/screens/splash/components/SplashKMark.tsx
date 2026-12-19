import React from 'react';
import Svg, { Circle, G, Line, Polygon, Rect } from 'react-native-svg';
import { K_MARK } from '../../../domain/splashDaily.ts';
import { SPLASH_COLORS as C } from '../splash.styles.ts';

/** Geometri K penggaris (design-refs/svg/kawal-k-penggaris.svg). */
export const K_STEM = { x: 210, y: 220, w: 150, h: 580, rx: 18 } as const;
export const K_TICKS = [330, 450, 570, 690] as const;
export const K_ARMS = '360,430 480,220 660,220 520,500 720,800 540,800 360,580';
export const K_DOT = { cx: 750, cy: 250, r: 46 } as const;
/** Tebal garis tepi logo; di splash garis tepi berwarna sama dengan isi, supaya siluet sama dengan logo resmi. */
const K_OUTLINE = 22;

export interface SplashKMarkProps {
  width: number;
  height: number;
  /**
   * stem: batang kuning dengan garis ukur; arms: lengan kuning; ink: seluruh logo menjadi hitam
   * dengan bentuk yang sama persis (garis ukur tampak krem); dot: hanya titik merah.
   */
  tone: 'stem' | 'arms' | 'ink' | 'dot';
}

/**
 * Logo K penggaris untuk splash buka harian. Siluetnya sama dengan logo resmi (batang bersudut bulat,
 * lengan bersambung membulat) pada semua warna, jadi saat berganti warna bentuknya tidak berubah.
 */
export const SplashKMark: React.FC<SplashKMarkProps> = ({ width, height, tone }) => {
  const fill = tone === 'ink' ? C.ink : C.primary;
  const tick = tone === 'ink' ? C.paper : C.ink;
  return (
    <Svg width={width} height={height} viewBox={K_MARK.viewBox}>
      {tone === 'dot' ? (
        <Circle cx={K_DOT.cx} cy={K_DOT.cy} r={K_DOT.r} fill={C.coral} />
      ) : (
        <G>
          {tone !== 'arms' && (
            <>
              <Rect
                x={K_STEM.x}
                y={K_STEM.y}
                width={K_STEM.w}
                height={K_STEM.h}
                rx={K_STEM.rx}
                fill={fill}
                stroke={fill}
                strokeWidth={K_OUTLINE}
              />
              <G stroke={tick} strokeWidth={16} strokeLinecap="round">
                {K_TICKS.map((y) => (
                  <Line key={y} x1={242} y1={y} x2={306} y2={y} />
                ))}
              </G>
            </>
          )}
          {tone !== 'stem' && (
            <Polygon
              points={K_ARMS}
              fill={fill}
              stroke={fill}
              strokeWidth={K_OUTLINE}
              strokeLinejoin="round"
            />
          )}
        </G>
      )}
    </Svg>
  );
};
