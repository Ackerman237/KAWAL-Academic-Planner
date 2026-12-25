import React from 'react';
import { StyleSheet, View } from 'react-native';
import { WORD } from '../../../domain/logoMark.ts';
import { GLYPH_PAD } from '../../../domain/logoWord.ts';
import { WordGlyph } from './WordGlyph.tsx';

/** Kata KAWAL utuh, hurufnya sama persis dengan yang di splash. */
export const Wordmark: React.FC<{ width: number; color: string }> = ({ width, color }) => {
  const height = (width * (WORD.capHeight + GLYPH_PAD * 2)) / WORD.width;
  return (
    <View style={{ width, height }} accessible accessibilityLabel="KAWAL">
      {WORD.letters.map((_, i) => (
        <View key={i} style={StyleSheet.absoluteFill}>
          <WordGlyph index={i} width={width} height={height} color={color} />
        </View>
      ))}
    </View>
  );
};
