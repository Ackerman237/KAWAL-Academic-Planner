import React from 'react';
import { View } from 'react-native';
import { dailyStyles as styles } from '../dailySplash.styles.ts';

export const SplashCover: React.FC = () => <View pointerEvents="none" style={styles.cover} />;
