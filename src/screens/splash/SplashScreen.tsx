import React from 'react';
import type { SplashVariant } from '../../domain/splashTimeline.ts';
import { SplashDaily } from './components/SplashDaily.tsx';
import { SplashStory } from './components/SplashStory.tsx';
import type { SplashVariantProps } from './components/types.ts';

export interface SplashScreenProps extends SplashVariantProps {
  variant: SplashVariant;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ variant, onReveal, onFinish }) =>
  variant === 'first' ? (
    <SplashStory onReveal={onReveal} onFinish={onFinish} />
  ) : (
    <SplashDaily onReveal={onReveal} onFinish={onFinish} />
  );
