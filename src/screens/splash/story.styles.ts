import { StyleSheet } from 'react-native';
import { FLOOR_Y } from '../../domain/kayo.ts';
import { ROW, STORY_LAYOUT as L, rowY } from '../../domain/splashStory.ts';
import { SPLASH_FRAME } from '../../domain/splashTimeline.ts';
import { KAWAL_ALARM, KAWAL_SPACE, KAWAL_STORY as S, type AppTheme } from '../../theme/tokens.ts';

export const storyStyles = StyleSheet.create({
  root: { ...StyleSheet.absoluteFillObject, zIndex: 1000, elevation: 1000, overflow: 'hidden' },
  fill: StyleSheet.absoluteFillObject,
  page: { ...StyleSheet.absoluteFillObject, backgroundColor: KAWAL_ALARM.screen.bg },
  /** Halaman hijau pembuka, terangkat menyingkap layar isian. */
  curtain: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    overflow: 'hidden',
    backgroundColor: KAWAL_ALARM.screen.bg,
  },
  edge: { position: 'absolute', top: 0, bottom: 0 },
  topLink: { position: 'absolute', right: KAWAL_SPACE.s20 },
  skip: { height: S.skipHeight, justifyContent: 'center' },
});

const BUTTON_TOP = L.button.centerY - L.button.height / 2;
/** Lebar lapis pemotong kaki Kayo; cukup lebar supaya ia bisa masuk dari luar layar. */
const PEEK_SIDE = 200;
const PEEK_TOP = 300;
const GROUND = 1800;

/** Isi panggung, semuanya dalam satuan bingkai. */
export const stageStyles = StyleSheet.create({
  stage: { position: 'absolute', width: SPLASH_FRAME.w, height: SPLASH_FRAME.h },
  fill: StyleSheet.absoluteFillObject,
  absolute: { position: 'absolute' },
  anchor: { position: 'absolute', left: 0, top: 0, width: 0, height: 0 },
  peek: {
    position: 'absolute',
    left: -PEEK_SIDE,
    top: -PEEK_TOP,
    width: SPLASH_FRAME.w + PEEK_SIDE * 2,
    height: PEEK_TOP + L.peekClip,
    overflow: 'hidden',
  },
  peekInner: { position: 'absolute', left: PEEK_SIDE, top: PEEK_TOP },

  ground: {
    position: 'absolute',
    left: (SPLASH_FRAME.w - GROUND) / 2,
    width: GROUND,
    height: GROUND,
    borderRadius: GROUND / 2,
    backgroundColor: S.ground,
    transform: [{ scaleX: 5 / 3 }],
  },
  floorShadow: {
    position: 'absolute',
    left: -7,
    top: FLOOR_Y - 4,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: S.shadow,
  },
  mote: { position: 'absolute', left: 0, top: 0, opacity: 0 },
  star: { position: 'absolute', left: -12, top: -12, width: 24, height: 24 },
  blast: { position: 'absolute', borderColor: S.line },
  confetti: { position: 'absolute', left: -5, top: -4 },

  bubble: { position: 'absolute', width: SPLASH_FRAME.w, alignItems: 'center' },
  bubbleShade: { paddingBottom: 4, borderRadius: 22, backgroundColor: S.paperShade },
  bubbleFace: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    height: 58,
    paddingHorizontal: 20,
    borderRadius: 22,
    backgroundColor: S.paper,
  },
  bubbleMark: {
    position: 'absolute',
    left: -6,
    right: -6,
    top: -1,
    bottom: -1,
    borderRadius: 9,
    backgroundColor: S.line,
    transformOrigin: 'left',
  },
  bubbleTail: { position: 'absolute', left: SPLASH_FRAME.w / 2 - 15, top: 51 },

  clock: { position: 'absolute', left: 19, top: 254, width: 352, height: 352 },
  hand: { position: 'absolute', left: 176, bottom: 176, backgroundColor: S.clock.mark },

  rail: { position: 'absolute', left: ROW.railX - 2, top: rowY(0), width: 4, height: rowY(4) - rowY(0) },
  railTrack: { borderRadius: 2, backgroundColor: S.rail, transformOrigin: 'top' },
  railDone: { borderRadius: 2, backgroundColor: S.line, transformOrigin: 'top' },
  railDot: { position: 'absolute', left: ROW.railX - 9, width: 18, height: 18, borderRadius: 9 },
  railTime: { position: 'absolute', left: ROW.timeX - 40, width: 80, height: 24, alignItems: 'center', justifyContent: 'center' },

  blockBox: { position: 'absolute' },
  blockFace: { position: 'absolute', left: 0, right: 0, top: 0 },
  blockIcon: { position: 'absolute', left: 0, top: -14, width: 28, height: 28, transformOrigin: 'left' },
  blockCheck: { position: 'absolute', left: 0, top: -15, width: 30, height: 30 },
  blockLabel: { position: 'absolute', left: 0, top: -20, width: 260, height: 40, justifyContent: 'center', transformOrigin: 'left' },
  blockRow: { flexDirection: 'row' },
  blockStrike: { position: 'absolute', left: -2, top: 19, height: 2.6, borderRadius: 1.3, backgroundColor: S.ink, transformOrigin: 'left' },
  streaks: { position: 'absolute', height: 136, transformOrigin: 'bottom' },
  alert: { position: 'absolute', left: -60, width: 120, height: 40 },
  alertLine: { position: 'absolute', width: 4, height: 13, borderRadius: 2, backgroundColor: S.line },

  caption: {
    position: 'absolute',
    top: L.captionTop,
    left: KAWAL_SPACE.s12,
    right: KAWAL_SPACE.s12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    columnGap: S.captionGap,
  },
  tagline: { position: 'absolute', left: 0, right: 0, top: L.taglineTop, alignItems: 'center' },
  buttonBox: {
    position: 'absolute',
    left: (SPLASH_FRAME.w - L.button.width) / 2,
    top: BUTTON_TOP,
    width: L.button.width,
    alignItems: 'center',
    gap: L.replayGap,
  },
  button: {
    width: L.button.width,
    height: L.button.height + L.button.shade,
    paddingBottom: L.button.shade,
    borderRadius: L.button.height / 2 + 2,
    backgroundColor: S.lineShade,
  },
  buttonFace: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: L.button.height / 2,
    backgroundColor: S.line,
  },
});

/** Teks cerita mengikuti pilihan font di Tampilan. */
export const createStoryTextStyles = ({ kawal }: AppTheme) => StyleSheet.create({
  skipText: { ...kawal.text.buttonSmall, color: S.text, opacity: S.skipOpacity },
  caption: { fontFamily: kawal.fonts.title, fontSize: S.captionSize, lineHeight: S.captionLine, color: S.text },
  bubble: { fontFamily: kawal.fonts.title, fontSize: S.bubbleSize, color: S.ink },
  block: { fontFamily: kawal.fonts.bodySemiBold, fontSize: S.blockTextSize, color: S.ink },
  time: { fontFamily: kawal.fonts.bodySemiBold, fontSize: S.timeSize, color: S.text },
  tagline: { fontFamily: kawal.fonts.bodyMedium, fontSize: S.taglineSize, color: S.text },
  button: { fontFamily: kawal.fonts.bodySemiBold, fontSize: S.buttonSize, color: S.ink },
  link: { fontFamily: kawal.fonts.bodyMedium, fontSize: S.linkSize, color: S.text, opacity: S.skipOpacity },
});
