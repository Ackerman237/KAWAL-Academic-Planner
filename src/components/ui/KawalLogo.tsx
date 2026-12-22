import React from 'react';
import Svg, { Rect, G, Line, Polygon, Circle } from 'react-native-svg';

export interface KawalLogoProps {
  size?: number;
}

export const KawalLogo: React.FC<KawalLogoProps> = ({ size = 48 }) => (
  <Svg
    width={size}
    height={size}
    viewBox="0 0 1024 1024"
    accessibilityRole="image"
    accessibilityLabel="KAWAL App Logo"
  >
    
    <Rect x={98} y={98} width={844} height={844} rx={182} fill="#171717" />
    
    <Rect
      x={74}
      y={74}
      width={844}
      height={844}
      rx={182}
      fill="#B8C9FF"
      stroke="#171717"
      strokeWidth={20}
    />
    
    <G>
      <Rect
        x={240}
        y={206}
        width={140}
        height={580}
        rx={16}
        fill="#FFD84D"
        stroke="#171717"
        strokeWidth={20}
      />
      <G stroke="#171717" strokeWidth={14} strokeLinecap="round">
        <Line x1={274} y1={316} x2={346} y2={316} />
        <Line x1={274} y1={436} x2={346} y2={436} />
        <Line x1={274} y1={556} x2={346} y2={556} />
        <Line x1={274} y1={676} x2={346} y2={676} />
      </G>
    </G>
    
    <Polygon
      points="440,497 554,322 704,322 590,497 778,786 628,786"
      fill="#FFFFFF"
      stroke="#171717"
      strokeWidth={20}
      strokeLinejoin="round"
    />
    
    <Circle
      cx={662}
      cy={226}
      r={42}
      fill="#FF705D"
      stroke="#171717"
      strokeWidth={20}
    />
  </Svg>
);
