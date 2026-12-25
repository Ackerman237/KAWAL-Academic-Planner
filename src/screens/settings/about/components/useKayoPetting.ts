import { useEffect, useState } from 'react';
import { Animated, Easing, PanResponder } from 'react-native';
import { clamp01, ring, smooth } from '../../../../domain/kayo.ts';
import { NOT_PETTED, PETTING, countTap, fadeJoy, joyLeftMs, rub } from '../../../../domain/kayoPetting.ts';

/** Animated bawaan, bukan Reanimated: layar ini punya Modal (lihat `heroDrop.ts`). */
const HOP = 1.25;
const IDLE = 4.8;
const DIZZY = 2.6;
const DIZZY_FROM = 0.45;
const DOZE = 3.6;
const HEART = 1.5;
const SLEEP_AFTER_MS = 6000;
/** Tekan selama ini terhitung menahan, bukan mengetuk. */
export const HOLD_MS = 280;

const STEPS = Array.from({ length: 76 }, (_, i) => i / 75);
const along = (value: Animated.Value, seconds: number, f: (s: number) => number) =>
  value.interpolate({ inputRange: STEPS, outputRange: STEPS.map((q) => f(q * seconds)) });
const degrees = (value: Animated.Value, seconds: number, f: (s: number) => number) =>
  value.interpolate({ inputRange: STEPS, outputRange: STEPS.map((q) => `${f(q * seconds).toFixed(2)}deg`) });

// Melompat menyapa
const jump = (s: number) => clamp01(s / 0.45);
const land = (s: number) => (s < HOP ? ring(s - 0.41, 19, 7) : 0);
const lift = (s: number) => -136 * jump(s) * (1 - jump(s));
const wave = (s: number) => smooth((s - 0.45) / 0.1) * (1 - smooth((s - 0.95) / 0.15));
const ears = (s: number) => (s < 1.1 ? 0.8 * Math.sin(s * 17) * (1 - smooth((s - 0.9) / 0.2)) : 0) + 0.8 * land(s);
const smiling = (s: number) => (s > 0.02 && s < 1.12 ? 1 : 0);
// Diam
const breath = (s: number) => 0.015 * Math.sin((s / IDLE) * Math.PI * 4);
const blink = (s: number) => ((s > 0.4 && s < 0.52) || (s > 3.9 && s < 4.02) ? 0.12 : 1);
const glance = (s: number) =>
  -9 * smooth((s - 1.55) / 0.1) * (1 - smooth((s - 2.35) / 0.1)) + 9 * smooth((s - 2.4) / 0.1) * (1 - smooth((s - 3.15) / 0.1));
// Pusing
const sway = (s: number) => 7 * Math.sin((s - DIZZY_FROM) * 7) * smooth((s - DIZZY_FROM) / 0.2) * (1 - smooth((s - 2.2) / 0.4));

/** Hati: [geser X, besar]. Jumlahnya tetap dan dipakai bergantian. */
const HEARTS = [[-38, 0.8], [26, 1.1], [-10, 0.9], [48, 1], [6, 1.2]] as const;
/** Huruf z: [mulai pada putaran, besar]. */
const SNOOZE = [[0, 0.7], [0.25, 0.9], [0.5, 1.1]] as const;

const FACES = { calm: 0, joy: 1, shut: 2, dizzy: 3, asleep: 4 } as const;
type Face = keyof typeof FACES;

const createValues = () => {
  const value = (from = 0) => new Animated.Value(from);
  return {
    hop: value(1), idle: value(), dizzy: value(1), doze: value(), lean: value(), swing: value(), squash: value(),
    face: value(FACES.calm), hearts: HEARTS.map(([x, size]) => ({ x, size, value: value(1) })),
  };
};
type Values = ReturnType<typeof createValues>;

/** Semua gaya bergerak; ekspresinya diganti lewat `face` supaya layarnya tidak digambar ulang. */
function createMoves(v: Values) {
  const when = (face: Face) => {
    const n = FACES[face];
    return v.face.interpolate({ inputRange: [n - 0.1, n, n + 0.1], outputRange: [0, 1, 0], extrapolate: 'clamp' });
  };
  const byLean = (at: (lean: number) => number) => {
    const range = [-1.5, -1, -0.5, 0, 0.5, 1, 1.5].map((q) => q * PETTING.leanMax);
    return v.lean.interpolate({ inputRange: range, outputRange: range.map(at) });
  };
  const scale = (hop: (s: number) => number, idle: (s: number) => number, squash: number) =>
    Animated.multiply(
      Animated.multiply(along(v.hop, HOP, hop), along(v.idle, IDLE, idle)),
      v.squash.interpolate({ inputRange: [-1, 1], outputRange: [1 - squash, 1 + squash] }),
    );
  return {
    body: {
      transform: [
        { translateY: along(v.hop, HOP, lift) },
        // Miring bertumpu di tengah telapak; diangkat supaya sudutnya tidak menembus lantai.
        { translateY: byLean((d) => -44 * Math.abs(Math.sin((d * Math.PI) / 180))) },
        { translateX: byLean((d) => d * 0.9) },
        { rotate: v.lean.interpolate({ inputRange: [-90, 90], outputRange: ['-90deg', '90deg'] }) },
        { rotate: degrees(v.dizzy, DIZZY, sway) },
        { rotate: degrees(v.hop, HOP, (s) => 7 * Math.sin(s * 8) * wave(s)) },
        { scaleX: scale((s) => 1 + 0.14 * land(s), (s) => 1 + breath(s), 0.75) },
        { scaleY: scale((s) => 1 - 0.18 * land(s), (s) => 1 - breath(s), -1) },
      ],
    },
    ears: [-9, 9].map((side) => ({
      transform: [
        { rotate: degrees(v.hop, HOP, (s) => ears(s) * side) },
        { rotate: v.swing.interpolate({ inputRange: [-1, 1], outputRange: ['-14deg', '14deg'] }) },
      ],
    })),
    shadow: {
      transform: [
        {
          scaleX: Animated.multiply(
            along(v.hop, HOP, (s) => 1 + lift(s) / 100 + 0.12 * land(s)),
            v.squash.interpolate({ inputRange: [-1, 1], outputRange: [0.5, 1.5] }),
          ),
        },
      ],
    },
    glance: { transform: [{ translateX: along(v.idle, IDLE, glance) }, { scaleY: along(v.idle, IDLE, blink) }] },
    follow: { transform: [{ translateX: byLean((d) => d * 0.35) }] },
    spin: { transform: [{ rotate: degrees(v.dizzy, DIZZY, (s) => s * 286) }] },
    faces: {
      open: { opacity: Animated.multiply(along(v.hop, HOP, (s) => 1 - smiling(s)), when('calm')) },
      smile: { opacity: Animated.multiply(along(v.hop, HOP, smiling), when('calm')) },
      joy: { opacity: when('joy') },
      shut: { opacity: Animated.add(when('shut'), when('asleep')) },
      dizzy: { opacity: when('dizzy') },
    },
    hearts: v.hearts.map(({ x, size, value }) => ({
      opacity: along(value, 1, (k) => (k <= 0 ? 0 : 1 - smooth((k - 0.6) / 0.4))),
      transform: [
        { translateX: along(value, 1, (k) => x + 8 * Math.sin(k * 7 + x)) },
        { translateY: along(value, 1, (k) => -80 * k) },
        { scale: along(value, 1, (k) => size * Math.min(1, 0.2 + k * 5)) },
      ],
    })),
    snooze: SNOOZE.map(([from, size]) => {
      const at = (f: (k: number) => number) => along(v.doze, 1, (q) => f(clamp01((q - from) / 0.5)));
      return {
        // Diikat ke ekspresinya: menghentikan putaran saja menyisakan huruf terakhir di layar.
        opacity: Animated.multiply(at((k) => Math.sin(k * Math.PI)), when('asleep')),
        transform: [{ translateX: at((k) => 34 * k) }, { translateY: at((k) => -62 * k) }, { scale: at((k) => size * (0.7 + 0.5 * k)) }],
      };
    }),
  };
}

const play = (value: Animated.Value, seconds: number) =>
  Animated.timing(value, { toValue: 1, duration: seconds * 1000, easing: Easing.linear, useNativeDriver: true });
const springTo = (value: Animated.Value, toValue: number, tension: number, friction: number) =>
  Animated.spring(value, { toValue, tension, friction, useNativeDriver: true });

/** Ketuk, elus, tahan, dan mengantuk. `alive` salah = hemat gerak: hanya ekspresinya yang berganti. */
function createPetting(v: Values, live: { alive: boolean }) {
  let pet = NOT_PETTED;
  let lastRub = 0;
  let lastX = 0;
  let side = 0;
  let nextHeart = 0;
  let taps: number[] = [];
  let dizzyUntil = 0;
  let holding = false;
  let faceTimer: ReturnType<typeof setTimeout> | undefined;
  let sleepTimer: ReturnType<typeof setTimeout> | undefined;
  let doze: Animated.CompositeAnimation | undefined;

  const show = (face: Face, thenCalmMs?: number) => {
    clearTimeout(faceTimer);
    v.face.setValue(FACES[face]);
    if (thenCalmMs !== undefined) faceTimer = setTimeout(() => v.face.setValue(FACES.calm), thenCalmMs);
  };
  const wake = () => {
    clearTimeout(sleepTimer);
    doze?.stop();
    doze = undefined;
  };
  const rest = () => {
    clearTimeout(sleepTimer);
    if (!live.alive) return;
    sleepTimer = setTimeout(() => {
      show('asleep');
      v.doze.setValue(0);
      doze = Animated.loop(play(v.doze, DOZE));
      doze.start();
    }, SLEEP_AFTER_MS);
  };
  const isDizzy = () => Date.now() < dizzyUntil;

  const greet = () => {
    wake();
    if (!isDizzy()) show('calm');
    v.hop.setValue(0);
    play(v.hop, HOP).start();
    rest();
  };

  const tap = () => {
    greet();
    if (isDizzy()) return;
    const counted = countTap(taps, Date.now());
    taps = counted.taps;
    if (!counted.dizzy) return;
    dizzyUntil = Date.now() + DIZZY * 1000;
    faceTimer = setTimeout(() => show('dizzy', (DIZZY - DIZZY_FROM) * 1000), DIZZY_FROM * 1000);
    if (!live.alive) return;
    v.dizzy.setValue(0);
    play(v.dizzy, DIZZY).start();
  };

  const hold = () => {
    wake();
    holding = true;
    if (!isDizzy()) show('shut');
    if (live.alive) springTo(v.squash, 0.3, 130, 9).start();
  };
  const letGo = () => {
    if (!holding) return;
    holding = false;
    if (!isDizzy()) show('calm');
    if (live.alive) springTo(v.squash, 0, 170, 3.5).start();
    rest();
  };

  const rubStart = (x: number) => {
    wake();
    if (!isDizzy()) show('calm');
    pet = { ...pet, joy: fadeJoy(pet.joy, (Date.now() - lastRub) / 1000), lean: 0 };
    lastRub = Date.now();
    lastX = x;
    side = 0;
    v.lean.stopAnimation((lean) => {
      pet = { ...pet, lean: pet.lean + lean };
    });
  };
  const rubMove = (x: number) => {
    const now = Date.now();
    const dx = x - lastX;
    const before = pet.joy;
    const { heart, ...next } = rub(pet, dx, (now - lastRub) / 1000);
    pet = next;
    lastRub = now;
    lastX = x;
    if (!isDizzy() && (pet.joy > PETTING.joyAt) !== (before > PETTING.joyAt)) show(pet.joy > PETTING.joyAt ? 'joy' : 'calm');
    if (!live.alive) return;
    v.lean.setValue(pet.lean);
    if (Math.abs(dx) > 1 && Math.sign(dx) !== side) {
      side = Math.sign(dx);
      springTo(v.swing, -side, 180, 4).start();
    }
    if (heart) {
      const next = v.hearts[nextHeart % v.hearts.length];
      nextHeart += 1;
      next?.value.setValue(0);
      if (next) play(next.value, HEART).start();
    }
  };
  const rubEnd = () => {
    if (!isDizzy()) show(pet.joy > PETTING.joyAt ? 'joy' : 'calm', joyLeftMs(pet.joy));
    if (live.alive) {
      springTo(v.swing, 0, 160, 3).start();
      // Nilai akhirnya disamakan di sisi JS, supaya tidak miring lagi bila layar digambar ulang.
      springTo(v.lean, 0, 90, 4).start(({ finished }) => finished && v.lean.setValue(0));
    }
    rest();
  };

  // Hanya geseran mendatar yang diambil; geser tegak tetap menggulir layar.
  const pan = PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dx) > 6 && Math.abs(g.dx) > Math.abs(g.dy),
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: (e) => rubStart(e.nativeEvent.pageX),
    onPanResponderMove: (e) => rubMove(e.nativeEvent.pageX),
    onPanResponderRelease: rubEnd,
    onPanResponderTerminate: rubEnd,
  });

  const stop = () => {
    clearTimeout(faceTimer);
    wake();
  };
  return { greet, tap, hold, letGo, stop, rubHandlers: pan.panHandlers };
}

export function useKayoPetting(alive: boolean) {
  const [kayo] = useState(() => {
    const values = createValues();
    const live = { alive };
    return { values, live, move: createMoves(values), pet: createPetting(values, live) };
  });

  useEffect(() => {
    const { values, live, pet } = kayo;
    live.alive = alive;
    // Ekspresi disiapkan di sisi native sejak awal; kalau baru saat disentuh, matanya sempat kosong.
    Animated.timing(values.face, { toValue: FACES.calm, duration: 0, useNativeDriver: true }).start();
    if (!alive) return pet.stop;
    const loop = Animated.loop(play(values.idle, IDLE));
    loop.start();
    const hello = setTimeout(pet.greet, 450);
    return () => {
      clearTimeout(hello);
      loop.stop();
      values.idle.setValue(0);
      pet.stop();
    };
  }, [alive, kayo]);

  return kayo;
}
