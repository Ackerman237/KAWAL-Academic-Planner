import React from 'react';
import { Image, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Check } from 'lucide-react-native';
import { AppButton } from '../../../../components/ui/kawal/AppButton.tsx';
import { WIDGET_CELLS, type WidgetKind } from '../../../../domain/widget.ts';
import { useTheme, useThemedStyles } from '../../../../theme/ThemeProvider.tsx';
import { createStyles } from '../widgets.styles.ts';

interface WidgetCardProps {
  kind: WidgetKind;
  /** Alamat gambar contoh; kosong selama digambar. */
  preview?: string;
  placed: boolean;
  /** Tidak ada bila HP tidak mendukung pasang langsung. */
  onAdd?: () => void;
}

/** Widget dua kolom ditaruh di samping keterangannya, yang empat kolom di atasnya. */
export function WidgetCard({ kind, preview, placed, onAdd }: WidgetCardProps) {
  const styles = useThemedStyles(createStyles);
  const { colors, widget } = useTheme().theme.kawal;
  const { t } = useTranslation();
  const [columns, rows] = WIDGET_CELLS[kind];
  const small = columns === 2;
  const name = t(`widget.kind.${kind}.name`);

  return (
    <View style={[styles.card, small && styles.cardSmall]}>
      <View style={[styles.stage, small && styles.stageSmall]}>
        <Image
          source={preview ? { uri: preview } : undefined}
          style={{ width: '100%', aspectRatio: small ? 1 : widget.aspect[rows] }}
          resizeMode="contain"
          accessibilityLabel={t('widget.preview', { name })}
        />
      </View>
      <View style={[styles.info, small && styles.infoSmall]}>
        <View style={!small && styles.infoText}>
          <View style={styles.nameRow}>
            <Text style={styles.name}>{name}</Text>
            <Text style={styles.cells}>{`${columns}×${rows}`}</Text>
          </View>
          <Text style={styles.sub}>{t(`widget.kind.${kind}.sub`)}</Text>
          {placed && (
            <View style={styles.placed}>
              <Check size={widget.check} color={colors.success} strokeWidth={2.4} />
              <Text style={styles.placedText}>{t('widget.placed')}</Text>
            </View>
          )}
        </View>
        {onAdd && <AppButton title={t('widget.add')} size="sm" onPress={onAdd} style={styles.add} />}
      </View>
    </View>
  );
}
