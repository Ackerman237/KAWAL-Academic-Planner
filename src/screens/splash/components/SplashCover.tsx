import React from 'react';
import { View } from 'react-native';
import { styles } from '../splash.styles.ts';

/**
 * Penutup gelap polos tepat di bawah lapisan splash animasi. Layar aplikasi (berlatar warna tema)
 * sudah tergambar lebih dulu daripada lapisan splash; tanpa penutup ini ia terlihat sebagai kedipan
 * terang. Dipasang selama splash belum mulai menyingkap beranda.
 */
export const SplashCover: React.FC = () => <View pointerEvents="none" style={styles.cover} />;
