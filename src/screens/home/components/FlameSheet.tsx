import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SvgXml } from 'react-native-svg';
import { AppButton } from '../../../components/ui/kawal/AppButton.tsx';
import { AppFlameKayo } from '../../../components/ui/kawal/AppFlame.tsx';
import { AppSheet } from '../../../components/ui/kawal/AppSheet.tsx';
import { FLAME_BORN_DAY, flameLook, type FlameCell, type FlameLevel, type FlameNote, type FlameView } from '../../../domain/flame.ts';
import { useMotion } from '../../../features/device/useMotion.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { CELL_BOX, cellSvg, type CellArt } from '../../../theme/flameArt.ts';
import type { KayoMood } from '../../../theme/kayoArt.ts';
import { KAWAL_FLAME } from '../../../theme/tokens.ts';
import { createStyles } from './flameSheet.styles.ts';

/** Api yang baru menyala atau naik tingkat; `from` = tingkat sebelumnya. */
export interface FlameBurst {
  id: number;
  from: FlameLevel;
}

interface FlameSheetProps {
  visible: boolean;
  flame: FlameView;
  burst: FlameBurst | null;
  onClose: () => void;
  onClosed: () => void;
  onTasks: () => void;
  onCheck: () => void;
}

const CELL: Record<FlameCell, CellArt> = {
  lit: 'lit', spark: 'spark', rest: 'rest', shield: 'shield', missed: 'missed', today: 'open', future: 'open', none: 'missed',
};
const IDLE_MOOD: Partial<Record<FlameNote, KayoMood>> = { shield: 'calm', out: 'calm', dimmed: 'calm', fresh: 'calm' };

/** Lembar Api Kayo: hitungan, tujuh hari, rekor, dan Pelindung. */
export function FlameSheet({ visible, flame, burst, onClose, onClosed, onTasks, onCheck }: FlameSheetProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme().theme.kawal;
  const { t } = useTranslation();
  const motion = useMotion();
  const [played, setPlayed] = useState(0);
  const { note, lit, rest, best, shields, tomorrowClasses } = flame;

  // Keadaan lama terlihat sebentar, lalu apinya menyala. Hemat gerak: langsung keadaan baru.
  const waiting = burst !== null && burst.id !== played && motion.enabled;
  useEffect(() => {
    if (!visible || !burst || burst.id === played) return undefined;
    const id = setTimeout(() => setPlayed(burst.id), motion.enabled ? KAWAL_FLAME.burstDelayMs : 0);
    return () => clearTimeout(id);
  }, [visible, burst, played, motion.enabled]);
  const level = waiting ? burst.from : flame.level;
  const count = waiting && burst.from === 0 ? flame.count - 1 : flame.count;

  const days = t('flame.weekdays', { returnObjects: true }) as unknown as string[];
  const { tone } = flameLook(count, level);
  const today = flame.week.lastIndexOf('future') === -1 ? 6 : flame.week.indexOf('future') - 1;
  const free = rest && !lit;

  return (
    <AppSheet visible={visible} onClose={onClose} onClosed={onClosed} closeLabel={t('flame.close')}>
      <AppFlameKayo
        days={count}
        roomFor={flame.count}
        level={level}
        burst={burst && burst.id === played ? burst.id : 0}
        idleMood={IDLE_MOOD[note] ?? 'sleepy'}
        shield={note === 'shield'}
      />
      <Text style={styles.count}>{t('flame.days', { count })}</Text>
      <View style={styles.texts}>
        <Text style={styles.title} accessibilityRole="header">{t(`flame.title.${note}`)}</Text>
        <Text style={styles.body}>
          {note === 'tomorrow' && tomorrowClasses > 0
            ? t('flame.tomorrowClasses', { count: tomorrowClasses })
            : t(`flame.body.${note}`, { count: note === 'spark' ? FLAME_BORN_DAY - flame.count : best })}
        </Text>
      </View>
      {!lit && !rest && (
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${flame.progress * 100}%` }]} />
        </View>
      )}
      <View style={styles.week}>
        {flame.week.map((cell, i) => {
          const kind = (cell === 'lit' || cell === 'spark') && i === today && waiting && burst.from === 0 ? 'open' : CELL[cell];
          return (
            <View key={i} style={styles.cell} accessible accessibilityLabel={t(`flame.cell.${cell}`, { day: days[i] })}>
              <Text style={[styles.cellLabel, i === today && styles.cellToday]}>{days[i]}</Text>
              <View collapsable={false} style={(cell === 'future' || cell === 'none') && styles.cellFuture}>
                <SvgXml
                  xml={cellSvg(kind, i === today ? tone : 'orange', colors.textMuted)}
                  width={KAWAL_FLAME.cell}
                  height={(KAWAL_FLAME.cell * CELL_BOX.h) / CELL_BOX.w}
                />
              </View>
            </View>
          );
        })}
      </View>
      <View style={styles.facts}>
        <Text style={styles.fact}>{t('flame.best', { count: best })}</Text>
        <Text style={styles.fact}>{t('flame.shields', { count: shields })}</Text>
      </View>
      <AppButton
        title={t(free ? 'flame.checkTomorrow' : lit ? 'flame.next' : 'flame.seeTasks')}
        onPress={free ? onCheck : lit ? onClose : onTasks}
      />
    </AppSheet>
  );
}
