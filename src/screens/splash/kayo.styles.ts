import { StyleSheet } from 'react-native';
import { EYES_BOX, KAYO_BODY } from '../../domain/kayo.ts';
import { LOGO } from '../../domain/logoMark.ts';
import { KAWAL_ALARM, KAWAL_STORY as S } from '../../theme/tokens.ts';

/** Mata digambar lebih besar lalu dikecilkan, supaya tetap tajam saat Kayo membesar. */
export const EYES_SHARP = 1.6;
const { card, rings } = LOGO;
const face = { position: 'absolute', left: 0, right: 0, borderRadius: card.r } as const;

/** Badan Kayo, seukuran logo. Dipakai splash dan layar Tentang. */
export const kayoStyles = StyleSheet.create({
  body: { position: 'absolute', left: 0, top: 0, width: KAYO_BODY.w, height: KAYO_BODY.h },
  ring: {
    position: 'absolute',
    top: rings[0].y,
    width: rings[0].w,
    height: rings[0].h + 3.5,
    borderRadius: rings[0].r,
    borderWidth: 3.75,
    borderColor: S.line,
    transformOrigin: '50% 88%',
  },
  shade: { ...face, top: card.y, bottom: 0, backgroundColor: S.lineShade },
  face: { ...face, top: card.y, bottom: KAYO_BODY.shade, backgroundColor: S.line },
  eyes: { position: 'absolute', left: EYES_BOX.x, top: EYES_BOX.y, width: EYES_BOX.w, height: EYES_BOX.h },
  eyesArt: {
    position: 'absolute',
    left: (EYES_BOX.w * (1 - EYES_SHARP)) / 2,
    top: (EYES_BOX.h * (1 - EYES_SHARP)) / 2,
    width: EYES_BOX.w * EYES_SHARP,
    height: EYES_BOX.h * EYES_SHARP,
    transform: [{ scale: 1 / EYES_SHARP }],
  },
});
export const EYE_COLOR = KAWAL_ALARM.screen.bg;
export const EYES_VIEW_BOX = `${EYES_BOX.x} ${EYES_BOX.y} ${EYES_BOX.w} ${EYES_BOX.h}`;
