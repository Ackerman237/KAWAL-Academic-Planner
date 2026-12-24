import * as FileSystem from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { getProfile, saveProfile } from '../../data/repositories/profileRepo.ts';

export type PhotoSource = 'camera' | 'gallery';
export type PhotoResult = 'saved' | 'cancelled' | 'denied';

const OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  allowsEditing: true,
  aspect: [1, 1],
  quality: 0.7,
};

const discard = (uri: string) => (uri ? FileSystem.deleteAsync(uri, { idempotent: true }) : Promise.resolve());

/** Ambil atau pilih foto, lalu simpan salinannya di folder milik aplikasi. */
export async function choosePhoto(source: PhotoSource): Promise<PhotoResult> {
  if (source === 'camera') {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) return 'denied';
  }
  const result = await (source === 'camera'
    ? ImagePicker.launchCameraAsync(OPTIONS)
    : ImagePicker.launchImageLibraryAsync(OPTIONS));
  const picked = result.canceled ? undefined : result.assets[0]?.uri;
  if (!picked) return 'cancelled';

  // Nama baru tiap kali supaya gambar lama tidak diambil dari cache.
  const target = `${FileSystem.documentDirectory}avatar-${Date.now()}.jpg`;
  await FileSystem.copyAsync({ from: picked, to: target });
  const previous = getProfile().photoUri;
  saveProfile({ photoUri: target });
  await discard(previous);
  return 'saved';
}

export async function removePhoto(): Promise<void> {
  const previous = getProfile().photoUri;
  saveProfile({ photoUri: '' });
  await discard(previous);
}
