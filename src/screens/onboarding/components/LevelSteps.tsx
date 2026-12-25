import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { BookOpen, Check, GraduationCap } from 'lucide-react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { SCHOOL_STAGES, gradesFor, type OnboardingDraft } from '../../../domain/onboarding.ts';
import { useHeroBox } from '../heroBox.ts';
import { createStyles } from '../onboarding.styles.ts';

interface StepProps {
  draft: OnboardingDraft;
  onChange: (patch: Partial<OnboardingDraft>) => void;
}

const KINDS = [
  { kind: 'school', icon: BookOpen },
  { kind: 'college', icon: GraduationCap },
] as const;

/** Langkah 1: pelajar atau mahasiswa (22:6317). */
export function KindStep({ draft, onChange }: StepProps) {
  const styles = useThemedStyles(createStyles);
  const { colors, onboarding } = useTheme().theme.kawal;
  const { t } = useTranslation();
  const { choiceHeight } = useHeroBox();
  return (
    <View style={styles.choices}>
      {KINDS.map(({ kind, icon: Icon }) => {
        const selected = draft.kind === kind;
        return (
          <Pressable
            key={kind}
            onPress={() => !selected && onChange({ kind, grade: null })}
            style={[styles.choice, { minHeight: choiceHeight }, selected && styles.selected]}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
          >
            <View style={[styles.choiceTile, selected && styles.choiceTileSelected]}>
              <Icon size={onboarding.choice.icon} color={colors.primary} strokeWidth={2} />
            </View>
            <View style={styles.choiceText}>
              <Text style={styles.choiceTitle}>{t(`onboarding.${kind}`)}</Text>
              <Text style={styles.choiceHint}>{t(`onboarding.${kind}Hint`)}</Text>
            </View>
            {selected && (
              <View style={styles.choiceCheck}>
                <Check size={onboarding.choice.checkIcon} color={colors.onPrimary} strokeWidth={2.6} />
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

/** Langkah 2: jenjang dan kelas (22:6349), atau semester (22:6383). */
export function GradeStep({ draft, onChange }: StepProps) {
  const styles = useThemedStyles(createStyles);
  const { onboarding } = useTheme().theme.kawal;
  const { t } = useTranslation();
  const school = draft.kind === 'school';
  const stage = school ? draft.school : 'college';
  const columns = school ? onboarding.gradeColumns : onboarding.semester.columns;

  return (
    <View>
      {school && (
        <View style={styles.stages}>
          {SCHOOL_STAGES.map((item) => {
            const selected = draft.school === item;
            return (
              <Pressable
                key={item}
                onPress={() => !selected && onChange({ school: item as OnboardingDraft['school'], grade: null })}
                style={[styles.tile, styles.stage, selected && styles.selected]}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
              >
                <Text style={styles.tileText}>{item.toUpperCase()}</Text>
              </Pressable>
            );
          })}
        </View>
      )}
      {school && stage && <Text style={styles.gridLabel}>{t('onboarding.gradeLabel')}</Text>}
      {stage && (
        <View style={styles.grid}>
          {gradesFor(stage).map((grade) => {
            const selected = draft.grade === grade;
            return (
              <View key={grade} style={[styles.cell, { width: `${100 / columns}%` }]}>
                <Pressable
                  onPress={() => onChange({ grade })}
                  style={[styles.tile, school ? styles.gradeTile : styles.semesterTile, selected && styles.selected]}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                >
                  <Text style={styles.tileText}>{grade}</Text>
                </Pressable>
              </View>
            );
          })}
        </View>
      )}
      <Text style={styles.note}>{t('onboarding.changeLater')}</Text>
    </View>
  );
}
