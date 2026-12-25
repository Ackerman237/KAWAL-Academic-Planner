import React, { useSyncExternalStore } from 'react';
import { View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { getRing, getSelectedFrame, subscribeAvatarFrame } from '../../../data/repositories/avatarFrameRepo.ts';
import type { FrameId } from '../../../domain/avatarFrame.ts';
import { compactScale, frameReach, frameSvg, type FrameReach } from '../../../theme/frameArt.ts';
import { KAWAL_FRAME } from '../../../theme/tokens.ts';

interface AppAvatarFrameProps {
  /** Garis tengah avatar bulat yang dibingkai. */
  size: number;
  /** Untuk contoh di layar pilihan; tanpa ini memakai bingkai yang dipilih. */
  frame?: FrameId;
  /** Foto dan bingkai dikecilkan supaya cincinnya tidak melebihi `size`. */
  compact?: boolean;
  children: React.ReactNode;
}

const { box, photo, ringWidth } = KAWAL_FRAME;

/** Ruang yang dipakai bingkai terpilih di luar avatar, supaya isi di sekitarnya bisa menyesuaikan. */
export function useFrameReach(size: number, compact = false): FrameReach {
  const selected = useSyncExternalStore(subscribeAvatarFrame, getSelectedFrame);
  const ring = useSyncExternalStore(subscribeAvatarFrame, getRing);
  return frameReach(selected, ring, size, compact);
}

/** Bingkai di belakang dan di depan avatar bulat; tidak menangkap sentuhan. */
export function AppAvatarFrame({ size, frame, compact = false, children }: AppAvatarFrameProps) {
  const selected = useSyncExternalStore(subscribeAvatarFrame, getSelectedFrame);
  const ring = useSyncExternalStore(subscribeAvatarFrame, getRing);
  const shape = frame ?? selected;
  const scale = compact ? compactScale(shape, ring) : 1;
  const drawn = (size * scale * box) / photo;
  const offset = (size - drawn) / 2;

  const layer = (name: 'back' | 'front') => {
    const xml = frameSvg(shape, name, ring, ringWidth);
    return (
      xml && (
        <View pointerEvents="none" style={{ position: 'absolute', left: offset, top: offset }}>
          <SvgXml xml={xml} width={drawn} height={drawn} />
        </View>
      )
    );
  };

  return (
    <View style={{ width: size, height: size }}>
      {layer('back')}
      <View style={{ transform: [{ scale }] }}>{children}</View>
      {layer('front')}
    </View>
  );
}
