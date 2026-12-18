import { appStorage } from '../storage/appStorage.ts';
import { getHardwareSpecs } from '../device/hardwareSpecs.ts';
import {
  type DeviceTierPreference,
  type DeviceCapabilities,
  resolveDeviceCapabilities,
} from '../../domain/deviceTier.ts';

const DEVICE_TIER_PREF_KEY = 'app_device_tier_preference_v1';

type Listener = () => void;
const listeners = new Set<Listener>();
let cachedCapabilities: DeviceCapabilities | null = null;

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
    cachedCapabilities = null;
    listeners.forEach((listener) => listener());
  },

  getCapabilities(): DeviceCapabilities {
    // Dibaca sangat sering (setiap render kartu/modal), jadi di-cache sampai preferensi berubah.
    if (!cachedCapabilities) {
      cachedCapabilities = resolveDeviceCapabilities(getHardwareSpecs(), this.getPreference());
    }
    return cachedCapabilities;
  },

  /** Daftarkan pendengar perubahan preferensi; mengembalikan fungsi untuk berhenti. */
  subscribe(listener: Listener): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
