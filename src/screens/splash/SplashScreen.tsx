import React from 'react';
import type { SplashVariant } from '../../domain/splashTimeline.ts';
import { SplashDaily } from './components/SplashDaily.tsx';
import { SplashOpening } from './components/SplashOpening.tsx';
import { SplashStory } from './components/SplashStory.tsx';
import type { SplashVariantProps } from './components/types.ts';

export interface SplashScreenProps extends SplashVariantProps {
  variant: SplashVariant;
}

const VARIANTS: Record<SplashVariant, React.FC<SplashVariantProps>> = {
  opening: SplashOpening,
  story: SplashStory,
  launch: SplashDaily,
};

export const SplashScreen: React.FC<SplashScreenProps> = ({ variant, onReveal, onFinish }) => {
  const Variant = VARIANTS[variant];
  return <Variant onReveal={onReveal} onFinish={onFinish} />;
};
