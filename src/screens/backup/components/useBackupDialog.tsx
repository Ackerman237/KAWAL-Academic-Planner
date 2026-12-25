import React, { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, Cloud, Link2, Trash2, TriangleAlert, Undo2 } from 'lucide-react-native';
import { AppButton } from '../../../components/ui/kawal/AppButton.tsx';
import { AppDialog } from '../../../components/ui/kawal/AppDialog.tsx';
import { useTheme } from '../../../theme/ThemeProvider.tsx';

const ICONS = { done: Check, alert: TriangleAlert, restore: Undo2, cloud: Cloud, link: Link2, trash: Trash2 };

export interface BackupDialogOptions {
  icon: keyof typeof ICONS;
  title: string;
  message: string;
  /** Ubin ikon dan tombol utama merah. */
  danger?: boolean;
  /** Ubin ikon merah tetapi tombol tetap hijau (kegagalan). */
  failed?: boolean;
  confirmLabel: string;
  /** Jika diisi, muncul tombol batal di bawah tombol utama. */
  cancelLabel?: string;
  onConfirm?: () => void;
  /** Hanya untuk tombol batal, bukan ketukan di luar dialog. */
  onCancel?: () => void;
  /** Dialog ditutup lewat ketukan di luar atau tombol kembali. */
  onDismiss?: () => void;
}

export type ShowBackupDialog = (options: BackupDialogOptions) => void;

export function useBackupDialog() {
  const [options, setOptions] = useState<BackupDialogOptions | null>(null);
  const [visible, setVisible] = useState(false);
  const { theme } = useTheme();
  const { colors, backup } = theme.kawal;
  const { t } = useTranslation();

  const show = useCallback<ShowBackupDialog>((next) => {
    setOptions(next);
    setVisible(true);
  }, []);
  // Isi dibiarkan selama animasi menutup supaya dialog tidak berkedip kosong.
  const close = () => setVisible(false);

  const Icon = ICONS[options?.icon ?? 'done'];
  const tone = options?.danger || options?.failed ? 'danger' : options?.icon === 'done' ? 'success' : 'primary';
  const dialog = (
    <AppDialog
      visible={visible}
      onClose={() => {
        close();
        options?.onDismiss?.();
      }}
      closeLabel={options?.cancelLabel ?? t('backup.close')}
      title={options?.title ?? ''}
      message={options?.message ?? ''}
      tone={tone}
      icon={<Icon size={backup.dialogIcon} color={colors[tone]} />}
    >
      <AppButton
        title={options?.confirmLabel ?? ''}
        variant={options?.danger ? 'danger' : 'primary'}
        size="md"
        onPress={() => {
          close();
          options?.onConfirm?.();
        }}
      />
      {options?.cancelLabel !== undefined && (
        <AppButton
          title={options.cancelLabel}
          variant="secondary"
          size="sm"
          onPress={() => {
            close();
            options.onCancel?.();
          }}
        />
      )}
    </AppDialog>
  );

  return { show, dialog };
}
