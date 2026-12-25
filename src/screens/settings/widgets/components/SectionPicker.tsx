import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { CalendarDays, CircleUserRound, CirclePlus, Flame, LayoutGrid, Layers, SquareCheck, type LucideIcon } from 'lucide-react-native';
import { Pressable } from '../../../../components/ui/KawalPressable.tsx';
import { WIDGET_SECTIONS, type WidgetSectionId } from '../../../../domain/widget.ts';
import { useTheme, useThemedStyles } from '../../../../theme/ThemeProvider.tsx';
import { createStyles } from '../widgets.styles.ts';

const ICONS: Record<WidgetSectionId, LucideIcon> = {
  schedule: CalendarDays,
  tasks: SquareCheck,
  profile: CircleUserRound,
  flame: Flame,
  add: CirclePlus,
  mix: Layers,
};
const TOTAL = WIDGET_SECTIONS.reduce((sum, { kinds }) => sum + kinds.length, 0);

interface SectionPickerProps {
  /** `null` = semua bagian. */
  selected: WidgetSectionId | null;
  onSelect: (id: WidgetSectionId | null) => void;
}

/** "Semua" selebar layar, lalu enam bagian dalam kotak 3 x 2 yang sama lebar. */
export function SectionPicker({ selected, onSelect }: SectionPickerProps) {
  const styles = useThemedStyles(createStyles);
  const { colors, widget } = useTheme().theme.kawal;
  const { t } = useTranslation();

  const option = (id: WidgetSectionId | null, Icon: LucideIcon, label: string, count: number) => {
    const on = selected === id;
    return (
      <Pressable
        key={id ?? 'all'}
        onPress={() => onSelect(id)}
        style={[styles.option, id === null ? styles.optionAll : styles.optionTile, on && styles.optionOn]}
        accessibilityRole="radio"
        accessibilityState={{ checked: on }}
        accessibilityLabel={`${label}, ${t('widget.count', { count })}`}
      >
        <Icon size={widget.icon} color={on ? colors.onPrimary : colors.primary} strokeWidth={2} />
        <Text style={[styles.optionText, on && styles.optionTextOn]}>{label}</Text>
        {id === null && <Text style={[styles.optionCount, on && styles.optionTextOn]}>{t('widget.count', { count })}</Text>}
      </Pressable>
    );
  };

  return (
    <View style={styles.picker}>
      {option(null, LayoutGrid, t('widget.all'), TOTAL)}
      {[0, 3].map((from) => (
        <View key={from} style={styles.optionRow}>
          {WIDGET_SECTIONS.slice(from, from + 3).map(({ id, kinds }) =>
            option(id, ICONS[id], t(`widget.section.${id}`), kinds.length)
          )}
        </View>
      ))}
    </View>
  );
}
