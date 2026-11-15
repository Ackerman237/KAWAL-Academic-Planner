import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { THEME } from '../../src/theme/tokens.ts';

export default function AddPlaceholderScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Tambah Cepat</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: THEME.colors.paper,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: THEME.colors.ink,
  },
});
