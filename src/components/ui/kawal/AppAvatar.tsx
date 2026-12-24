import React from 'react';
import { Image, StyleSheet, Text } from 'react-native';
import { User } from 'lucide-react-native';
import type { AppTheme } from '../../../theme/tokens.ts';
import { useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { profileInitial, type Profile } from '../../../domain/profile.ts';

interface AppAvatarProps {
  profile: Profile;
  size: number;
  /** Warna huruf dan ikon di atas latar avatar. */
  color: string;
}

/** Isi avatar bulat: foto, huruf inisial, atau ikon orang bila nama belum diisi. */
export function AppAvatar({ profile, size, color }: AppAvatarProps) {
  const styles = useThemedStyles(createStyles);
  if (profile.photoUri) {
    return <Image source={{ uri: profile.photoUri }} style={{ width: size, height: size, borderRadius: size / 2 }} />;
  }
  const initial = profileInitial(profile);
  if (!initial) return <User size={size / 2} color={color} strokeWidth={2.1} />;
  return <Text style={[styles.initial, { color, fontSize: size * 0.4 }]}>{initial}</Text>;
}

const createStyles = ({ kawal }: AppTheme) => StyleSheet.create({
  initial: { fontFamily: kawal.fonts.title },
});
