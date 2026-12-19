import { useCallback, useState } from 'react';
import { useWindowDimensions, type LayoutChangeEvent } from 'react-native';

/**
 * Ukuran nyata lapisan splash. Di Android tinggi jendela (useWindowDimensions) bisa lebih pendek
 * dari layar karena bilah navigasi, sehingga lapisan yang memakai ukuran itu tidak menutup
 * bagian bawah. Ukuran dari onLayout lapisan akar dipakai begitu tersedia.
 */
export function useSplashSize(): { width: number; height: number; onLayout: (e: LayoutChangeEvent) => void } {
  const win = useWindowDimensions();
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const onLayout = useCallback((e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setSize((prev) => (prev && prev.width === width && prev.height === height ? prev : { width, height }));
  }, []);
  return { width: size?.width ?? win.width, height: size?.height ?? win.height, onLayout };
}
