import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Svg, { Path } from 'react-native-svg';
import { Pressable } from '../../../../components/ui/KawalPressable.tsx';
import { KAWAL_PALETTE_IDS } from '../../../../theme/look.ts';
import { KAWAL_PALETTES } from '../../../../theme/tokens.ts';
import { useTheme, useThemedStyles } from '../../../../theme/ThemeProvider.tsx';
import { createStyles } from '../appearance.styles.ts';

const ROWS = [KAWAL_PALETTE_IDS.slice(0, 4), KAWAL_PALETTE_IDS.slice(4)];

/** Delapan palet warna, tiap contoh dibagi tiga: utama, lembut, dan nada tengah (20:3631). */
export function PalettePicker() {
  const styles = useThemedStyles(createStyles);
  const { theme, look, setLook, scheme } = useTheme();
  const { t } = useTranslation();
  const { colors, settings } = theme.kawal;
  return (
    <>
      <View style={styles.head}>
        <Text style={styles.label}>{t('look.palette')}</Text>
        <Text style={styles.chosen}>
          {look.palette === 'HUTAN' ? t('look.defaultName', { name: t('look.palettes.HUTAN') }) : t(`look.palettes.${look.palette}`)}
        </Text>
      </View>
      {ROWS.map((ids) => (
        <View key={ids[0]} style={styles.grid} accessibilityRole="radiogroup">
          {ids.map((id) => {
            const palette = KAWAL_PALETTES[id][scheme];
            const selected = look.palette === id;
            return (
              <Pressable
                key={id}
                onPress={() => setLook({ palette: id })}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                accessibilityLabel={t(`look.palettes.${id}`)}
                style={[
                  styles.swatch,
                  { backgroundColor: scheme === 'dark' ? colors.noteBg : palette.bg },
                  selected && styles.picked,
                ]}
              >
                <Svg width={settings.swatchSize} height={settings.swatchSize} viewBox="0 0 44 44">
                  <Path d="M0 22 A22 22 0 0 1 44 22 Z" fill={palette.primary} />
                  <Path d="M0 22 A22 22 0 0 0 22 44 V22 Z" fill={palette.primarySoft} />
                  <Path d="M44 22 A22 22 0 0 1 22 44 V22 Z" fill={KAWAL_PALETTES[id].mid[scheme]} />
                </Svg>
              </Pressable>
            );
          })}
        </View>
      ))}
    </>
  );
}
