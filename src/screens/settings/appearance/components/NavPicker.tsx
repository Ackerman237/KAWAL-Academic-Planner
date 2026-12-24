import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Svg, { Circle, Path } from 'react-native-svg';
import { AppChip } from '../../../../components/ui/kawal/AppChip.tsx';
import { Pressable } from '../../../../components/ui/KawalPressable.tsx';
import { notchEdge } from '../../../../domain/navShape.ts';
import { ADD_SIDE_IDS, NAV_STYLE_IDS, type NavStyleId } from '../../../../theme/look.ts';
import { useTheme, useThemedStyles } from '../../../../theme/ThemeProvider.tsx';
import { createStyles } from '../appearance.styles.ts';

/** Gambar kecil tiap gaya; yang melayang mengikuti letak tombol tambah (44:3400, 44:4494). */
function Preview({ id }: { id: NavStyleId }) {
  const styles = useThemedStyles(createStyles);
  const { theme, look } = useTheme();
  const { colors } = theme.kawal;
  if (id === 'FLOATING') {
    return (
      <View style={[styles.preview, styles.previewFloating, look.addSide === 'LEFT' && styles.previewLeft]}>
        <View style={styles.miniBar} />
        <View style={styles.miniButton} />
      </View>
    );
  }
  const edge = notchEdge(146, 73, 12, 20 / 58);
  return (
    <View style={[styles.preview, styles.previewMerged]}>
      <Svg width="100%" height={36} viewBox="0 0 146 36" preserveAspectRatio="xMidYMax slice">
        <Path d={`${edge} V36 H0 Z`} fill={colors.surface} />
        <Path d={edge} stroke={colors.line} strokeWidth={1} fill="none" />
        <Circle cx={73} cy={12} r={10} fill={colors.primary} />
      </Svg>
    </View>
  );
}

/** Gaya navigasi dan letak tombol tambah (44:3396). */
export function NavPicker() {
  const styles = useThemedStyles(createStyles);
  const { look, setLook } = useTheme();
  const { t } = useTranslation();
  const sideLocked = look.navStyle !== 'FLOATING';
  return (
    <View style={styles.section}>
      <Text style={styles.label}>{t('look.nav')}</Text>
      <View style={styles.grid} accessibilityRole="radiogroup">
        {NAV_STYLE_IDS.map((id) => {
          const selected = look.navStyle === id;
          return (
            <Pressable
              key={id}
              onPress={() => setLook({ navStyle: id })}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              accessibilityLabel={t(`look.navs.${id}`)}
              style={[styles.navCard, selected && styles.navCardOn]}
            >
              <Preview id={id} />
              <Text style={[styles.navName, selected && styles.navNameOn]}>{t(`look.navs.${id}`)}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={styles.name}>{t('look.navNote')}</Text>
      <View
        style={[styles.side, sideLocked && styles.locked]}
        pointerEvents={sideLocked ? 'none' : 'auto'}
        importantForAccessibility={sideLocked ? 'no-hide-descendants' : 'auto'}
      >
        <Text style={styles.label}>{t('look.side')}</Text>
        <View style={styles.modes}>
          {ADD_SIDE_IDS.map((id) => (
            <AppChip
              key={id}
              label={t(`look.sides.${id}`)}
              selected={look.addSide === id}
              onPress={() => setLook({ addSide: id })}
              fill
              style={styles.segment}
              labelStyle={look.addSide === id ? undefined : styles.modeIdle}
            />
          ))}
        </View>
      </View>
    </View>
  );
}
