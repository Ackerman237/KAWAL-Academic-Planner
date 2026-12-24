import React, { useEffect, useState } from 'react';
import { Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppButton } from '../../../components/ui/kawal/AppButton.tsx';
import { AppField } from '../../../components/ui/kawal/AppField.tsx';
import { AppSheet } from '../../../components/ui/kawal/AppSheet.tsx';
import { useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { createStyles } from '../backup.styles.ts';

interface PasswordSheetProps {
  visible: boolean;
  errorMessage?: string;
  busy?: boolean;
  onSubmit: (password: string) => void;
  onClose: () => void;
}

/** Hanya untuk memulihkan cadangan lama yang dikunci kata sandi; cadangan baru tidak dikunci. */
export const PasswordSheet: React.FC<PasswordSheetProps> = ({
  visible,
  errorMessage,
  busy = false,
  onSubmit,
  onClose,
}) => {
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();
  const [password, setPassword] = useState('');

  useEffect(() => {
    if (!visible) setPassword('');
  }, [visible]);

  return (
    <AppSheet
      visible={visible}
      onClose={busy ? () => undefined : onClose}
      title={t('backup.pwdUnlockTitle')}
      closeLabel={t('backup.close')}
    >
      <Text style={styles.sheetHint}>{t('backup.pwdUnlockHint')}</Text>
      <AppField
        label={t('backup.pwdField')}
        value={password}
        onChangeText={setPassword}
        placeholder={t('backup.pwdFieldPlaceholder')}
        error={errorMessage}
        secureTextEntry
        autoCapitalize="none"
      />
      <AppButton
        title={t('backup.pwdUnlockAction')}
        disabled={busy || password.length === 0}
        onPress={() => onSubmit(password)}
      />
    </AppSheet>
  );
};
