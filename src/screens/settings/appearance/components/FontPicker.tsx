import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useFonts } from 'expo-font';
import { Pressable } from '../../../../components/ui/KawalPressable.tsx';
import { ALL_KAWAL_FONT_FILES } from '../../../../theme/fontFiles.ts';
import { KAWAL_FONT_IDS } from '../../../../theme/look.ts';
import { KAWAL_FONT_SETS } from '../../../../theme/tokens.ts';
import { useTheme, useThemedStyles } from '../../../../theme/ThemeProvider.tsx';
import { createStyles } from '../appearance.styles.ts';

const ROWS = [KAWAL_FONT_IDS.slice(0, 3), KAWAL_FONT_IDS.slice(3)];

/** Enam pilihan font (20:4161). Font lain baru dimuat di sini, jadi membuka app tidak terbebani. */
export function FontPicker() {
  const styles = useThemedStyles(createStyles);
  const { look, setLook } = useTheme();
  const { t } = useTranslation();
  const [loaded] = useFonts(ALL_KAWAL_FONT_FILES);
  return (
    <View style={styles.section}>
      <View style={styles.head}>
        <Text style={styles.label}>{t('look.font')}</Text>
        <Text style={styles.chosen}>{t(`look.fonts.${look.font}`)}</Text>
      </View>
      {ROWS.map((ids) => (
        <View key={ids[0]} style={styles.grid} accessibilityRole="radiogroup">
          {ids.map((id) => {
            const selected = look.font === id;
            return (
              <Pressable
                key={id}
                disabled={!loaded}
                onPress={() => setLook({ font: id })}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                accessibilityLabel={t(`look.fonts.${id}`)}
                style={[styles.swatch, styles.fontTile, selected && styles.fontTileOn, selected && styles.picked]}
              >
                <Text style={[styles.sample, loaded && { fontFamily: KAWAL_FONT_SETS[id].title }]}>Aa</Text>
                <Text style={styles.name} numberOfLines={1}>{t(`look.fonts.${id}`)}</Text>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}
