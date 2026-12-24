import React from 'react';
import { useRouter } from 'expo-router';
import { SplashStory } from './components/SplashStory.tsx';

/** Putar ulang cerita pembuka dari layar Tentang. */
export default function StoryReplayScreen() {
  const router = useRouter();
  return <SplashStory replay onFinish={() => router.back()} />;
}
