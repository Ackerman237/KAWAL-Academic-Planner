import { LayoutAnimation } from 'react-native';
import { deviceTierRepo } from '../../data/repositories/deviceTierRepo.ts';

export function modalAnimation(type: 'fade' | 'slide'): 'none' | 'fade' | 'slide' {
  return deviceTierRepo.getCapabilities().motionScale > 0 ? type : 'none';
}

export function isTactileEnabled(): boolean {
  return deviceTierRepo.getCapabilities().tactilePressEnabled;
}

export function layoutAnimateNext(): void {
  if (deviceTierRepo.getCapabilities().motionScale > 0) {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
  }
}
