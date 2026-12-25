import React, { forwardRef, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View, type ScrollViewProps } from 'react-native';
import { EdgeFade } from './EdgeFade.tsx';

export interface FadeScrollViewProps extends ScrollViewProps {
  /** Warna latar di belakang area geser; bawaan warna latar layar. */
  fadeColor?: string;
  /** Pudarkan juga tepi akhir (bawah) pada gulir tegak, mis. di dalam lembar. Gulir mendatar selalu dua sisi. */
  fadeEnd?: boolean;
}

/** ScrollView yang tepinya memudar hanya selama masih ada isi tersembunyi di sisi itu. */
export const FadeScrollView = forwardRef<ScrollView, FadeScrollViewProps>(function FadeScrollView(
  { fadeColor, fadeEnd, style, horizontal, onScroll, onLayout, onContentSizeChange, ...props },
  ref,
) {
  const metrics = useRef({ offset: 0, view: 0, content: 0 });
  const [edges, setEdges] = useState({ start: false, end: false });

  const update = () => {
    const { offset, view, content } = metrics.current;
    const start = offset > 1;
    const end = view > 0 && offset + view < content - 1;
    setEdges((prev) => (prev.start === start && prev.end === end ? prev : { start, end }));
  };

  return (
    <View style={[styles.frame, style]}>
      <ScrollView
        {...props}
        ref={ref}
        horizontal={horizontal}
        style={styles.frame}
        scrollEventThrottle={props.scrollEventThrottle ?? 16}
        onScroll={(e) => {
          const { x, y } = e.nativeEvent.contentOffset;
          metrics.current.offset = horizontal ? x : y;
          update();
          onScroll?.(e);
        }}
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          metrics.current.view = horizontal ? width : height;
          update();
          onLayout?.(e);
        }}
        onContentSizeChange={(width, height) => {
          metrics.current.content = horizontal ? width : height;
          update();
          onContentSizeChange?.(width, height);
        }}
      />
      {edges.start && <EdgeFade edge={horizontal ? 'left' : 'top'} color={fadeColor} />}
      {edges.end && (horizontal || fadeEnd) && <EdgeFade edge={horizontal ? 'right' : 'bottom'} color={fadeColor} />}
    </View>
  );
});

// Sama dengan perilaku bawaan ScrollView, supaya membungkusnya tidak mengubah tata letak.
const styles = StyleSheet.create({
  frame: { flexGrow: 1, flexShrink: 1 },
});
