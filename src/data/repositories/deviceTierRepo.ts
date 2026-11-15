import { appStorage } from '../storage/appStorage.ts';
import {
  type DeviceTierPreference,
  type DeviceCapabilities,
  resolveDeviceCapabilities,
} from '../../domain/deviceTier.ts';

const DEVICE_TIER_PREF_KEY = 'app_device_tier_preference_v1';

export const deviceTierRepo = {
  getPreference(): DeviceTierPreference {
    const raw = appStorage.getString(DEVICE_TIER_PREF_KEY);
    if (raw === 'LOW_END' || raw === 'STANDARD' || raw === 'HIGH_END') {
      return raw;
    }
    return 'AUTO';
  },

  setPreference(pref: DeviceTierPreference): void {
    appStorage.setString(DEVICE_TIER_PREF_KEY, pref);
  },

  getCapabilities(): DeviceCapabilities {
    const pref = this.getPreference();
    return resolveDeviceCapabilities({}, pref);
  },
};
