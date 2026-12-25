import React from 'react';
import Svg, { Path } from 'react-native-svg';
import { WORD } from '../../../domain/logoMark.ts';
import { GLYPH_PAD } from '../../../domain/logoWord.ts';

export interface WordGlyphProps {
  index: number;
  width: number;
  height: number;
  color: string;
}

/** Satu huruf kata KAWAL, seluas seluruh kata supaya bisa ditumpuk. */
export const WordGlyph: React.FC<WordGlyphProps> = ({ index, width, height, color }) => {
  const letter = WORD.letters[index]!;
  return (
    <Svg width={width} height={height} viewBox={`0 ${-GLYPH_PAD} ${WORD.width} ${WORD.capHeight + GLYPH_PAD * 2}`}>
      <Path
        d={letter.path}
        x={letter.x}
        fill={color}
        stroke={color}
        strokeWidth={WORD.soften}
        strokeLinejoin="round"
      />
    </Svg>
  );
};
