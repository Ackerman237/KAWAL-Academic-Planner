import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { KawalSheet } from '../../../components/ui/KawalSheet.tsx';
import { Button } from '../../../components/ui/Button.tsx';
import { Input } from '../../../components/ui/Input.tsx';
import { validatePassword } from '../../../domain/validation.ts';
import { useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { createPasswordSheetStyles } from './passwordSheet.styles.ts';

export type PasswordSheetMode = 'create' | 'unlock';

interface PasswordSheetProps {
  visible: boolean;
  mode: PasswordSheetMode;
  /** Pesan galat dari percobaan sebelumnya (mis. password salah). */
  errorMessage?: string;
  busy?: boolean;
  onSubmit: (password: string) => void;
  onClose: () => void;
}

/**
 * Sheet password cadangan, memakai KawalSheet.
 * create: password baru + konfirmasi (min. 8 karakter), untuk mengenkripsi cadangan.
 * unlock: satu field, untuk membuka cadangan terenkripsi saat pemulihan.
 */
export const PasswordSheet: React.FC<PasswordSheetProps> = ({
  visible,
  mode,
  errorMessage,
  busy = false,
  onSubmit,
  onClose,
}) => {
  const styles = useThemedStyles(createPasswordSheetStyles);
  const { t } = useTranslation();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');

  useEffect(() => {
    if (!visible) {
      setPassword('');
      setConfirm('');
    }
  }, [visible]);

  const isCreate = mode === 'create';
  const validation = validatePassword(password, confirm);
  const canSubmit = !busy && (isCreate ? validation.isValid : password.length > 0);
  const showValidationError = isCreate && (password.length > 0 || confirm.length > 0) && !validation.isValid;

  return (
    <KawalSheet
      visible={visible}
      onClose={busy ? () => undefined : onClose}
      title={isCreate ? t('backup.pwdCreateTitle') : t('backup.pwdUnlockTitle')}
      closeLabel={t('backup.close')}
      footer={
        <Button
          title={isCreate ? t('backup.pwdCreateAction') : t('backup.pwdUnlockAction')}
          onPress={() => onSubmit(password)}
          disabled={!canSubmit}
        />
      }
    >
      <Text style={styles.hintText}>
        {isCreate ? t('backup.pwdCreateHint') : t('backup.pwdUnlockHint')}
      </Text>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>{isCreate ? t('backup.newPwd') : t('backup.pwdField')}</Text>
        <Input
          value={password}
          onChangeText={setPassword}
          placeholder={isCreate ? t('backup.newPwdPlaceholder') : t('backup.pwdFieldPlaceholder')}
          secureTextEntry
          autoCapitalize="none"
        />
      </View>

      {isCreate && (
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>{t('backup.confirmPwd')}</Text>
          <Input
            value={confirm}
            onChangeText={setConfirm}
            placeholder={t('backup.confirmPwdPlaceholder')}
            secureTextEntry
            autoCapitalize="none"
          />
        </View>
      )}

      {showValidationError && validation.error ? (
        <Text style={styles.errorText}>{validation.error}</Text>
      ) : null}
      {errorMessage ? <Text style={styles.errorText}>{errorMessage}</Text> : null}
    </KawalSheet>
  );
};
