import React, { useEffect, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, type StyleProp, type ViewStyle } from 'react-native';

interface AppKeyboardViewProps {
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

/**
 * Menyisakan ruang untuk keyboard. Hanya aktif selama keyboard terbuka: saat ditutup, hitungan
 * bawaannya ikut memasukkan bilah sistem dan menyisakan celah di bawah tombol.
 */
export const AppKeyboardView: React.FC<AppKeyboardViewProps> = ({ style, children }) => {
  const [open, setOpen] = useState(() => Keyboard.isVisible());
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setOpen(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return (
    <KeyboardAvoidingView style={style} behavior="padding" enabled={open}>
      {children}
    </KeyboardAvoidingView>
  );
};
