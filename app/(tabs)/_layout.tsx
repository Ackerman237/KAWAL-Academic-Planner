import React from 'react';
import { Tabs, useRouter } from 'expo-router';
import { View, StyleSheet, Text, Pressable } from 'react-native';
import { Home, Calendar as CalendarIcon, CheckSquare, BookOpen, Plus } from 'lucide-react-native';
import { THEME } from '../../src/theme/tokens.ts';

export default function TabsLayout() {
  const router = useRouter();

  return (
    <Tabs
      backBehavior="firstRoute"
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: true,
        tabBarStyle: styles.tabBar,
        tabBarActiveTintColor: THEME.colors.ink,
        tabBarInactiveTintColor: THEME.colors.ink,
        tabBarLabelStyle: styles.tabLabel,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Beranda',
          tabBarIcon: ({ color, focused }: { color: string; focused: boolean }) => (
            <View style={[styles.tabItem, focused && styles.tabItemActive]}>
              <Home size={20} color={color} strokeWidth={2.5} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="calendar"
        options={{
          title: 'Kalender',
          tabBarIcon: ({ color, focused }: { color: string; focused: boolean }) => (
            <View style={[styles.tabItem, focused && styles.tabItemActive]}>
              <CalendarIcon size={20} color={color} strokeWidth={2.5} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="add"
        options={{
          title: '',
          tabBarButton: () => (
            <View style={styles.fabContainer}>
              {/* Hard Shadow for FAB */}
              <View style={styles.fabShadow} />
              <Pressable
                onPress={() => {
                  router.push('/(tabs)/add');
                }}
                style={styles.fabButton}
                accessibilityLabel="Tambah Baru"
              >
                <Plus size={28} color={THEME.colors.ink} strokeWidth={3} />
              </Pressable>
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="tasks"
        options={{
          title: 'Tugas',
          tabBarIcon: ({ color, focused }: { color: string; focused: boolean }) => (
            <View style={[styles.tabItem, focused && styles.tabItemActive]}>
              <CheckSquare size={20} color={color} strokeWidth={2.5} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="courses"
        options={{
          title: 'Mata Kuliah',
          tabBarIcon: ({ color, focused }: { color: string; focused: boolean }) => (
            <View style={[styles.tabItem, focused && styles.tabItemActive]}>
              <BookOpen size={20} color={color} strokeWidth={2.5} />
            </View>
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: THEME.colors.paper,
    borderTopWidth: THEME.shapes.border.width,
    borderTopColor: THEME.colors.ink,
    height: THEME.spacing.bottomNavHeight,
    paddingBottom: 6,
    paddingTop: 6,
    elevation: 0,
  },
  tabLabel: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 10,
    fontWeight: '700',
    color: THEME.colors.ink,
  },
  tabItem: {
    paddingHorizontal: 12,
    paddingVertical: 3,
    borderRadius: THEME.shapes.radius.pill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabItemActive: {
    backgroundColor: THEME.colors.primary,
    borderWidth: THEME.shapes.border.width,
    borderColor: THEME.colors.ink,
  },
  fabContainer: {
    top: -16, // Protrude above tab bar
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    width: 56,
    height: 56,
  },
  fabShadow: {
    position: 'absolute',
    top: 4,
    left: 4,
    width: 52,
    height: 52,
    borderRadius: THEME.shapes.radius.pill,
    backgroundColor: THEME.colors.ink,
  },
  fabButton: {
    width: 52,
    height: 52,
    borderRadius: THEME.shapes.radius.pill,
    backgroundColor: THEME.colors.primary,
    borderWidth: THEME.shapes.border.width,
    borderColor: THEME.colors.ink,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
