import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, View, type StyleProp, type ViewStyle } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { useMotion } from '../../../features/device/useMotion.ts';
import { KAYO_ART, kayoBox, kayoSvg, type KayoLook } from '../../../theme/kayoArt.ts';
import { KAWAL_KAYO } from '../../../theme/tokens.ts';

/** Kayo diam; `width` lebar seluruh bidang gambar, badannya setengahnya (kecuali `frame="bust"`). */
export const AppKayo = React.memo(function AppKayo({ width, mood, item, lookX, lookY, tilt, frame }: KayoLook & { width: number }) {
  const xml = useMemo(() => kayoSvg({ mood, item, lookX, lookY, tilt, frame }), [mood, item, lookX, lookY, tilt, frame]);
  const box = kayoBox(frame, item);
  return <SvgXml xml={xml} width={width} height={(width * box.h) / box.w} />;
});

interface AppKayoPeekProps extends KayoLook {
  width: number;
  /** Bagian Kayo yang terlihat dari atas, dalam satuan gambar; bawaan sampai telapak kaki. */
  cut?: number;
  /** `duck`: sembunyi dulu lalu muncul dengan benda baru. `hop`: ganti di tempat sambil melompat. */
  change?: 'duck' | 'hop';
  /** Berubah = Kayo melompat senang. */
  cheer?: string;
  visible?: boolean;
  /** Berdiri di tepi atas induknya. */
  onTop?: boolean;
  /** Jeda sebelum muncul pertama kali. */
  delay?: number;
  /** Badannya tepat di tengah induk, bukan bidang gambarnya. */
  centered?: boolean;
  style?: StyleProp<ViewStyle>;
}

const { headroom, hop: HOP, duckMs, hopMs, smileMs } = KAWAL_KAYO;
/** Satu lompatan: melayang di 60% pertama, lalu gepeng sedikit saat mendarat. Awal dan akhirnya sama-sama diam. */
const HOP_AT = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.85, 1];
const HOP_SCALE = HOP_AT.map((at) => (at === 0.7 ? 0.9 : at === 0.85 ? 1.04 : 1));
/** Jarak tengah gambar ke telapak kaki. */
const FEET_BELOW_CENTER = KAYO_ART.feet - KAYO_ART.y - KAYO_ART.h / 2;
/** Skala berporos di tengah; `transformOrigin` membuat gambar hilang saat dianimasikan native, jadi kakinya digeser balik. */
const hopShift = (unit: number) =>
  HOP_AT.map((at, i) => (at < 0.6 ? -HOP * (1 - (at / 0.3 - 1) ** 2) : 0) + (1 - (HOP_SCALE[i] ?? 1)) * FEET_BELOW_CENTER * unit);

/**
 * Kayo yang muncul dari balik tepi bawah kotaknya. Hiasan saja: tidak menangkap sentuhan dan tidak dibaca.
 * Memakai `Animated` bawaan karena layar pemakainya punya Modal.
 */
export function AppKayoPeek({
  width, cut = KAYO_ART.feet, change = 'duck', cheer, visible = true, delay = 0, centered, onTop, style, ...look
}: AppKayoPeekProps) {
  const motion = useMotion();
  const [shown, setShown] = useState<KayoLook>(look);
  const [smiling, setSmiling] = useState(false);
  const [rise] = useState(() => new Animated.Value(0));
  const [jump] = useState(() => new Animated.Value(0));
  const height = headroom + ((cut - KAYO_ART.y) * width) / KAYO_ART.w;
  const pose = `${look.mood}|${look.item}|${look.tilt}|${look.lookX}|${look.lookY}`;

  const cheerUp = () => {
    jump.setValue(0);
    Animated.timing(jump, { toValue: 1, duration: hopMs, easing: Easing.linear, useNativeDriver: true }).start();
  };

  // Nilai di sisi JS tidak ikut berubah selama animasi native; tanpa disamakan, gambar ulang berikutnya
  // mengembalikan Kayo ke posisi awal.
  const settle = (value: number) => ({ finished }: { finished: boolean }) => finished && rise.setValue(value);
  const appear = (after = 0) =>
    Animated.spring(rise, { toValue: 1, friction: 6, tension: 70, delay: after, useNativeDriver: true });
  const hide = () =>
    Animated.timing(rise, { toValue: 0, duration: duckMs, easing: Easing.in(Easing.quad), useNativeDriver: true });

  useEffect(() => {
    if (!motion.enabled) {
      rise.setValue(visible ? 1 : 0);
      return undefined;
    }
    const animation = visible ? appear(delay) : hide();
    animation.start(settle(visible ? 1 : 0));
    return () => animation.stop();
  }, [visible, motion.enabled]);

  // Ganti pose terpisah dari muncul, supaya memilih saat Kayo baru muncul tidak menyembunyikannya lagi.
  const lastPose = useRef(pose);
  useEffect(() => {
    if (lastPose.current === pose) return undefined;
    lastPose.current = pose;
    if (!motion.enabled || !visible || change === 'hop') {
      setShown(look);
      if (motion.enabled && visible) cheerUp();
      return undefined;
    }
    const rising = appear();
    const hiding = hide();
    hiding.start(({ finished }) => {
      setSmiling(false);
      setShown(look);
      if (finished) rising.start(settle(1));
    });
    return () => {
      hiding.stop();
      rising.stop();
    };
    // `pose` mewakili isi `look`, yang objeknya baru di tiap gambar ulang.
  }, [pose]);

  const lastCheer = useRef(cheer);
  useEffect(() => {
    if (lastCheer.current === cheer) return undefined;
    lastCheer.current = cheer;
    setSmiling(true);
    if (motion.enabled) cheerUp();
    const id = setTimeout(() => setSmiling(false), smileMs);
    return () => clearTimeout(id);
  }, [cheer, motion.enabled]);

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        { width, height, overflow: 'hidden' },
        // Bukan bottom 100%: persen dihitung tanpa ruang dalam induknya.
        onTop && { position: 'absolute', top: -height },
        centered && { marginLeft: (KAYO_ART.offCenter * 2 * width) / KAYO_ART.w },
        style,
      ]}
    >
      <Animated.View
        style={{
          position: 'absolute',
          top: headroom,
          transform: [
            { translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [height, 0] }) },
            { translateY: jump.interpolate({ inputRange: HOP_AT, outputRange: hopShift(width / KAYO_ART.w) }) },
            { scaleY: jump.interpolate({ inputRange: HOP_AT, outputRange: HOP_SCALE }) },
          ],
        }}
      >
        <AppKayo width={width} {...shown} mood={smiling ? 'happy' : shown.mood} />
      </Animated.View>
    </View>
  );
}

/** Kayo di kartu "belum ada isinya". */
export function AppKayoEmpty(look: KayoLook) {
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <AppKayo {...look} width={KAWAL_KAYO.emptyWidth} frame="snug" />
    </View>
  );
}

/** Tinggi Kayo dari telapak kaki sampai gantungannya, untuk menaruhnya di atas tepi sebuah kartu. */
export const kayoStandHeight = (width: number) => (KAYO_ART.feet * width) / KAYO_ART.w;
