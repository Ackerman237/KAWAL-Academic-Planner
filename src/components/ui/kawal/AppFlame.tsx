import React, { useEffect, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { flameLook, type FlameLevel } from '../../../domain/flame.ts';
import { useMotion } from '../../../features/device/useMotion.ts';
import {
  AURA_BOX,
  AURA_LAYERS,
  BOLT_BOXES,
  FLAME_ICON_BOX,
  FRONT_BOX,
  HEAD_BOX,
  RING_BOX,
  SHADOW_BOX,
  SHIELD_BOX,
  SPARK_BOX,
  auraSvg,
  boltSvg,
  flameIconSvg,
  frontFlamesSvg,
  headSvg,
  ringSvg,
  shadowSvg,
  shieldSvg,
  sparkSvg,
  type ArtBox,
  type FlameTone,
} from '../../../theme/flameArt.ts';
import { kayoBox, type KayoMood } from '../../../theme/kayoArt.ts';
import { KAWAL_FLAME } from '../../../theme/tokens.ts';
import { AppKayo } from './AppKayo.tsx';

/** Ikon api kecil; `off` = belum menyala. */
export const AppFlameIcon = React.memo(function AppFlameIcon({ tone, height }: { tone: FlameTone; height: number }) {
  return <SvgXml xml={flameIconSvg(tone)} width={(height * FLAME_ICON_BOX.w) / FLAME_ICON_BOX.h} height={height} />;
});

const { stage, flickerMs, riseMs, happyMs } = KAWAL_FLAME;
const UNIT = stage.width / stage.w;
const FEET = 120;
const HOP = 26;
const SAMPLES = Array.from({ length: 13 }, (_, i) => i / 12);
const wave = (at: number, phase: number) => Math.sin((at + phase) * Math.PI * 2);
const sampled = (value: Animated.Value, of: (at: number) => number) =>
  value.interpolate({ inputRange: SAMPLES, outputRange: SAMPLES.map(of) });

/** Letak kotak gambar di panggung; `at` menggeser titik nolnya. */
const place = (box: ArtBox, atX = 0, atY = 0) =>
  ({
    position: 'absolute',
    left: (box.x + atX - stage.x) * UNIT,
    top: (box.y + atY - stage.y) * UNIT,
    width: box.w * UNIT,
    height: box.h * UNIT,
  }) as const;
const Art = React.memo(function Art({ xml, box }: { xml: string; box: ArtBox }) {
  return <SvgXml xml={xml} width={box.w * UNIT} height={box.h * UNIT} />;
});
/**
 * Melar dari titik nol gambarnya. Skala berporos di tengah kotak, jadi digeser balik; `transformOrigin`
 * membuat gambar hilang saat dianimasikan native.
 */
const pivotShift = (box: ArtBox, scale: number, base = 0) => (1 - scale) * (base - box.y - box.h / 2) * UNIT;

const SPARK_X = [-22, 122, -30, 130, 18, 86];
const KAYO_BOX = kayoBox('bust');

interface AppFlameKayoProps {
  days: number;
  /** Hitungan yang menentukan ruang di atas Kayo, supaya tingginya tidak berubah saat api menyala. */
  roomFor: number;
  level: FlameLevel;
  /** Berubah = perayaan: aura membesar dan Kayo melompat. */
  burst: number;
  /** Suasana Kayo saat api belum menyala. */
  idleMood: KayoMood;
  shield: boolean;
}

/** Bagian atas panggung yang tidak terpakai: aura tertinggi untuk hitungan itu, ditambah lompatannya. */
const spare = (days: number) => Math.max(0, FEET - 176 * flameLook(days, 3).height - HOP - stage.y) * UNIT;

/** Pasang ulang saat padam dan menyala, supaya lapisannya tidak disisipkan ke gambar yang sedang bergerak. */
export const AppFlameKayo = (props: AppFlameKayoProps) => (
  <FlameStage key={props.level === 0 ? 'off' : flameLook(props.days, props.level).spark ? 'spark' : 'on'} {...props} />
);

/** Kayo dan auranya. Di mode hemat gerak semuanya diam. */
function FlameStage({ days, roomFor, level, burst, idleMood, shield }: AppFlameKayoProps) {
  const motion = useMotion();
  const lit = level > 0;
  const { tone, bolts, sparks, height, spark } = flameLook(days, level);
  const [flicker] = useState(() => new Animated.Value(0));
  const [rise] = useState(() => new Animated.Value(0));
  const flaming = lit && !spark;
  // Dipasang saat perayaan: mulai dari kecil, supaya auranya tidak berkedip besar dulu.
  const [grow] = useState(() => new Animated.Value(burst > 0 && motion.enabled ? 0.3 : 1));
  const [hop] = useState(() => new Animated.Value(1));
  const [proud, setProud] = useState(burst > 0);

  useEffect(() => {
    if (!lit || !motion.enabled) return undefined;
    const loops = ([[flicker, flickerMs], [rise, riseMs]] as const).map(([value, duration]) =>
      Animated.loop(Animated.timing(value, { toValue: 1, duration, easing: Easing.linear, useNativeDriver: true }))
    );
    loops.forEach((loop) => loop.start());
    return () => {
      loops.forEach((loop) => loop.stop());
      flicker.setValue(0);
      rise.setValue(0);
    };
  }, [lit, motion.enabled]);

  useEffect(() => {
    if (burst === 0) return undefined;
    setProud(true);
    const id = setTimeout(() => setProud(false), happyMs);
    if (motion.enabled) {
      grow.setValue(0.3);
      hop.setValue(0);
      Animated.spring(grow, { toValue: 1, friction: 4.5, tension: 60, useNativeDriver: true }).start();
      Animated.timing(hop, { toValue: 1, duration: 700, easing: Easing.linear, useNativeDriver: true }).start();
    }
    return () => clearTimeout(id);
  }, [burst]);

  const growing = {
    transform: [
      { translateY: grow.interpolate({ inputRange: [0, 2], outputRange: [pivotShift(AURA_BOX, 0), pivotShift(AURA_BOX, 2)] }) },
      { scale: grow },
    ],
  };
  const jump = sampled(hop, (at) => (at < 0.7 ? -HOP * 4 * (at / 0.7) * (1 - at / 0.7) * UNIT : 0));

  return (
    <View
      collapsable={false}
      style={{ width: stage.width, height: stage.h * UNIT, marginTop: -spare(roomFor), alignSelf: 'center' }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View collapsable={false} style={place(SHADOW_BOX)}>
        <Art xml={shadowSvg(flaming ? tone : 'off')} box={SHADOW_BOX} />
      </View>
      {flaming && motion.enabled && burst > 0 && (
        <Animated.View
          style={[
            place(RING_BOX),
            {
              opacity: hop.interpolate({ inputRange: [0, 1], outputRange: [0.9, 0] }),
              transform: [{ scale: hop.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }],
            },
          ]}
        >
          <Art xml={ringSvg(tone)} box={RING_BOX} />
        </Animated.View>
      )}
      <Animated.View style={{ width: stage.width, height: stage.h * UNIT, transform: [{ translateY: jump }] }}>
        {flaming && (
          <Animated.View style={[place(AURA_BOX, 52, FEET), growing]}>
            {AURA_LAYERS.map((_, i) => {
              const tall = (at: number) => 1 + 0.035 * wave(at, i * 0.21);
              return (
                <Animated.View
                  key={i}
                  style={{
                    position: 'absolute',
                    transform: [
                      { translateX: sampled(flicker, (at) => 1.5 * wave(at, i * 0.27) * UNIT) },
                      { translateY: sampled(flicker, (at) => pivotShift(AURA_BOX, tall(at))) },
                      { scaleX: sampled(flicker, (at) => 1 + 0.02 * wave(at, 0.4 + i * 0.32)) },
                      { scaleY: sampled(flicker, tall) },
                    ],
                  }}
                >
                  <Art xml={auraSvg({ tone, height }, i)} box={AURA_BOX} />
                </Animated.View>
              );
            })}
          </Animated.View>
        )}
        {!flaming && (
          <View collapsable={false} style={place(HEAD_BOX)}>
            <Art xml={headSvg(lit ? 'spark' : days === 0 ? 'smoke' : 'off')} box={HEAD_BOX} />
          </View>
        )}
        <View collapsable={false} style={place(KAYO_BOX)}>
          <AppKayo width={KAYO_BOX.w * UNIT} frame="bust" mood={!lit ? idleMood : proud ? 'eager' : 'happy'} />
        </View>
        {flaming && (
          <Animated.View
            style={[
              place(FRONT_BOX),
              {
                transform: [
                  { translateY: sampled(flicker, (at) => pivotShift(FRONT_BOX, 1 + 0.1 * wave(at, 0.5), 121)) },
                  { scaleY: sampled(flicker, (at) => 1 + 0.1 * wave(at, 0.5)) },
                ],
              },
            ]}
          >
            <Art xml={frontFlamesSvg(tone)} box={FRONT_BOX} />
          </Animated.View>
        )}
        {lit &&
          SPARK_X.slice(0, sparks).map((x, i) => {
            const phase = (0.3 + i * 0.37) % 1;
            // Satu putaran bersama; tiap percik mulai dari titik yang berbeda lalu melompat ke bawah lagi.
            const up = (k: number) => -150 * height * k * UNIT;
            return (
              <Animated.View
                key={x}
                style={[
                  place(SPARK_BOX, x, 96),
                  {
                    opacity: sampled(rise, (at) => Math.sin(((at + phase) % 1) * Math.PI)),
                    transform: [
                      {
                        translateY: rise.interpolate({
                          inputRange: [0, 1 - phase, 1 - phase + 0.0001, 1],
                          outputRange: [up(phase), up(1), up(0), up(phase)],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <Art xml={sparkSvg(tone)} box={SPARK_BOX} />
              </Animated.View>
            );
          })}
        {flaming && bolts &&
          BOLT_BOXES.map((box, i) => (
            <Animated.View
              key={i}
              style={[
                place(box),
                {
                  opacity: motion.enabled
                    ? rise.interpolate({ inputRange: [0, 0.48, 0.5, 0.98, 1], outputRange: i === 0 ? [1, 1, 0, 0, 1] : [0, 0, 1, 1, 0] })
                    : 1,
                },
              ]}
            >
              <Art xml={boltSvg(tone, i)} box={box} />
            </Animated.View>
          ))}
      </Animated.View>
      {shield && (
        <View collapsable={false} style={place(SHIELD_BOX)}>
          <Art xml={shieldSvg()} box={SHIELD_BOX} />
        </View>
      )}
    </View>
  );
}
