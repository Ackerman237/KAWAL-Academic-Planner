import { useEffect } from 'react';
import { Keyboard, TextInput } from 'react-native';

/**
 * Android membiarkan kolom tetap terpilih setelah keyboard ditutup: kursornya terus berkedip dan
 * keyboard muncul lagi sendiri. Lepas fokusnya begitu keyboard tertutup.
 */
export function useBlurOnKeyboardHide() {
  useEffect(() => {
    const sub = Keyboard.addListener('keyboardDidHide', () => {
      TextInput.State.currentlyFocusedInput()?.blur();
    });
    return () => sub.remove();
  }, []);
}
