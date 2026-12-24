import React from 'react';
import { FlatList, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Plus } from 'lucide-react-native';
import { AppButton } from '../../components/ui/kawal/index.ts';
import { AppDetailBar } from '../../components/ui/kawal/AppDetailBar.tsx';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { EMPTY_CONTENT } from '../../data/repositories/meetingsRepo.ts';
import { EmptyMeetings } from './components/EmptyMeetings.tsx';
import { MeetingRow } from './components/MeetingRow.tsx';
import { useCourseMeetings, useGoBack } from './useMeeting.ts';
import { createStyles } from './meetings.styles.ts';

/** Daftar pertemuan satu mata kuliah (41:1279, kosong 41:1575). */
export function MeetingListScreen() {
  const styles = useThemedStyles(createStyles);
  const { colors, meeting: layout } = useTheme().theme.kawal;
  const { t } = useTranslation();
  const router = useRouter();
  const goBack = useGoBack();
  const { data } = useCourseMeetings();
  if (!data) return <SafeAreaView style={styles.screen} />;

  const { course, items, total, doneCount, contents } = data;
  return (
    <SafeAreaView style={styles.screen}>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <>
            <AppDetailBar title={t('meetings.listTitle')} onBack={goBack} backLabel={t('actions.back')} />
            <View style={[styles.head, styles.listHead]}>
              <Text style={styles.eyebrow}>{course.name}</Text>
              <Text style={styles.title} accessibilityRole="header">{t('meetings.title')}</Text>
              {items.length > 0 && <Text style={styles.subtitle}>{t('meetings.summary', { total, done: doneCount })}</Text>}
            </View>
          </>
        }
        ListEmptyComponent={<EmptyMeetings title={t('meetings.emptyTitle')} body={t('meetings.emptyBody')} />}
        ListFooterComponent={
          <AppButton
            title={t('meetings.add')}
            size="md"
            icon={<Plus size={layout.plus} strokeWidth={2} color={colors.onPrimary} />}
            onPress={() => router.push({ pathname: '/meeting/form', params: { courseId: course.id } })}
          />
        }
        renderItem={({ item }) => (
          <MeetingRow
            item={item}
            content={contents.get(item.id) ?? EMPTY_CONTENT}
            onPress={() => router.push({ pathname: '/meeting/[id]', params: { id: item.id, courseId: course.id } })}
          />
        )}
      />
    </SafeAreaView>
  );
}
