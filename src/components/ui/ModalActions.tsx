import React from 'react';
import { View, StyleSheet } from 'react-native';

/** Baris tombol aksi bersama: tombol sama lebar, jarak seragam. Letakkan di `footer` sheet/dialog. */
export const ModalActions: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <View style={styles.row}>{children}</View>
);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 10,
  },
});
