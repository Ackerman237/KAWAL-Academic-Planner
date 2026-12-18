import { useState, useCallback, useEffect } from 'react';
import { deviceTierRepo } from '../../data/repositories/deviceTierRepo.ts';
import type { DeviceCapabilities, DeviceTierPreference } from '../../domain/deviceTier.ts';

/**
 * Preferensi dan kapabilitas performa. Berlangganan perubahan sehingga semua
 * layar yang sedang terpasang ikut berubah begitu pengguna mengganti mode.
 */
export function useDeviceTier(): {
  capabilities: DeviceCapabilities;
  preference: DeviceTierPreference;
  setPreference: (pref: DeviceTierPreference) => void;
} {
  const [preference, setPreferenceState] = useState<DeviceTierPreference>(() =>
    deviceTierRepo.getPreference()
  );
  const [capabilities, setCapabilities] = useState<DeviceCapabilities>(() =>
    deviceTierRepo.getCapabilities()
  );

  useEffect(() => {
    const sync = () => {
      setPreferenceState(deviceTierRepo.getPreference());
      setCapabilities(deviceTierRepo.getCapabilities());
    };
    sync();
    return deviceTierRepo.subscribe(sync);
  }, []);

  const updatePreference = useCallback((newPref: DeviceTierPreference) => {
    deviceTierRepo.setPreference(newPref);
  }, []);

  return {
    capabilities,
    preference,
    setPreference: updatePreference,
  };
}
