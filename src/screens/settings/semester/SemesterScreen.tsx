import React, { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { Check, Plus, Trash2 } from 'lucide-react-native';
import { THEME } from '../../../theme/tokens.ts';
import { Card } from '../../../components/ui/Card.tsx';
import { Button } from '../../../components/ui/Button.tsx';
import { Input } from '../../../components/ui/Input.tsx';
import { SettingsPage } from '../../../components/ui/SettingsPage.tsx';
import { KawalConfirmModal } from '../../../components/ui/KawalConfirmModal.tsx';
import { KawalDatePickerModal } from '../../../components/ui/KawalDatePickerModal.tsx';
import type { Semester } from '../../../domain/types.ts';
import {
  validateSemesterName,
  validateSemesterPeriod,
  SEMESTER_NAME_MAX_LENGTH,
} from '../../../domain/validation.ts';
import { formatDateIndoMedium, localTodayStr } from '../../../domain/time.ts';
import {
  getSemestersFromDb,
  createSemesterInDb,
  setActiveSemesterInDb,
  deleteSemesterFromDb,
  getSemesterStats,
  updateSemesterPeriodInDb,
} from '../../../data/repositories/semestersRepo.ts';
import { styles } from './semester.styles.ts';

export default function SemesterScreen() {
  const [semesters, setSemesters] = useState<Semester[]>(() => getSemestersFromDb());
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [newName, setNewName] = useState('');
  const [makeActive, setMakeActive] = useState(true);
  const [editingPeriodId, setEditingPeriodId] = useState<string | null>(null);
  const [periodStart, setPeriodStart] = useState('');
  const [periodEnd, setPeriodEnd] = useState('');
  const [datePickerTarget, setDatePickerTarget] = useState<'start' | 'end' | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string; msg: string } | null>(
    null
  );
  const [warning, setWarning] = useState<string | null>(null);

  const refresh = () => setSemesters(getSemestersFromDb());

  const openPeriodEditor = (sem: Semester) => {
    const today = localTodayStr(Date.now());
    setPeriodStart(sem.startDate ?? today);
    setPeriodEnd(sem.endDate ?? today);
    setEditingPeriodId(sem.id);
    setIsAddingNew(false);
  };

  const handleSavePeriod = () => {
    if (!editingPeriodId) return;
    const validation = validateSemesterPeriod(periodStart, periodEnd);
    if (!validation.isValid) {
      setWarning(validation.error ?? 'Periode semester tidak valid.');
      return;
    }
    try {
      updateSemesterPeriodInDb(editingPeriodId, periodStart, periodEnd);
      setEditingPeriodId(null);
      refresh();
    } catch {
      setWarning('Tidak dapat menyimpan periode semester. Silakan coba lagi.');
    }
  };

  const handleCreate = () => {
    const validation = validateSemesterName(
      newName,
      semesters.map((s) => s.name)
    );
    if (!validation.isValid || !validation.name) {
      setWarning(validation.error ?? 'Nama semester tidak valid.');
      return;
    }
    const now = Date.now();
    const sem: Semester = {
      id: `sem-${now.toString(36)}`,
      name: validation.name,
      isActive: makeActive,
      createdAt: now,
      updatedAt: now,
    };
    try {
      createSemesterInDb(sem, makeActive);
      setNewName('');
      setIsAddingNew(false);
      refresh();
    } catch {
      setWarning('Tidak dapat menyimpan semester. Silakan coba lagi.');
    }
  };

  const handleDelete = (sem: Semester) => {
    const stats = getSemesterStats(sem.id);
    const detail =
      stats.courseCount > 0 || stats.taskCount > 0
        ? `Semester ini memiliki ${stats.courseCount} mata kuliah dan ${stats.taskCount} tugas. Seluruh data tersebut akan dihapus secara permanen.`
        : 'Semester ini belum memiliki data mata kuliah atau tugas.';
    setDeleteTarget({
      id: sem.id,
      name: sem.name,
      msg: `${detail}\n\nApakah Anda yakin ingin menghapus semester ini?`,
    });
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    try {
      deleteSemesterFromDb(deleteTarget.id);
      refresh();
    } finally {
      setDeleteTarget(null);
    }
  };

  const overlay = (
    <>
      <KawalDatePickerModal
        visible={datePickerTarget !== null}
        value={datePickerTarget === 'end' ? periodEnd : periodStart}
        onChange={(dateStr) => {
          if (datePickerTarget === 'end') setPeriodEnd(dateStr);
          else setPeriodStart(dateStr);
          setDatePickerTarget(null);
        }}
        onClose={() => setDatePickerTarget(null)}
      />
      <KawalConfirmModal
        visible={deleteTarget !== null}
        title={`Hapus ${deleteTarget?.name ?? 'Semester'}?`}
        message={deleteTarget?.msg ?? ''}
        variant="danger"
        confirmLabel="Hapus"
        cancelLabel="Batal"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
      <KawalConfirmModal
        visible={warning !== null}
        title="Perhatian"
        message={warning ?? ''}
        variant="warning"
        confirmLabel="Mengerti"
        onCancel={() => setWarning(null)}
      />
    </>
  );

  return (
    <SettingsPage title="Semester" subtitle="Kelola semester dan periodenya" overlay={overlay}>
      {semesters.length === 0 && <Text style={styles.emptyText}>Belum ada semester.</Text>}

      {semesters.map((sem) => (
        <Card
          key={sem.id}
          backgroundColor={sem.isActive ? THEME.colors.tintYellow : THEME.colors.surfacePure}
        >
          <View style={styles.rowTop}>
            <View style={styles.rowTextCol}>
              <Text style={styles.semesterName}>{sem.name}</Text>
              <Pressable
                style={styles.periodChip}
                onPress={() => openPeriodEditor(sem)}
                accessibilityRole="button"
                accessibilityLabel={`Ubah periode ${sem.name}`}
              >
                <Text style={styles.periodText}>
                  {sem.startDate && sem.endDate
                    ? `${formatDateIndoMedium(sem.startDate)} – ${formatDateIndoMedium(sem.endDate)}`
                    : 'Atur periode'}
                </Text>
              </Pressable>
            </View>
            {sem.isActive && (
              <View style={styles.activeBadge}>
                <Text style={styles.activeBadgeText}>Aktif</Text>
              </View>
            )}
          </View>

          {!sem.isActive && (
            <View style={styles.actionsRow}>
              <Button
                title="Jadikan Aktif"
                variant="secondary"
                size="sm"
                style={styles.actionButton}
                onPress={() => {
                  setActiveSemesterInDb(sem.id);
                  refresh();
                }}
              />
              <Button
                title="Hapus"
                variant="danger"
                size="sm"
                style={styles.actionButton}
                leftIcon={<Trash2 size={14} color={THEME.colors.ink} strokeWidth={2.5} />}
                onPress={() => handleDelete(sem)}
              />
            </View>
          )}

          {editingPeriodId === sem.id && (
            <View style={{ marginTop: THEME.spacing.md }}>
              <Text style={styles.formLabel}>PERIODE SEMESTER</Text>
              <View style={styles.periodRow}>
                <Pressable
                  style={styles.periodDateBtn}
                  onPress={() => setDatePickerTarget('start')}
                  accessibilityLabel="Pilih tanggal mulai semester"
                >
                  <Text style={styles.periodDateLabel}>MULAI</Text>
                  <Text style={styles.periodDateValue}>{formatDateIndoMedium(periodStart)}</Text>
                </Pressable>
                <Pressable
                  style={styles.periodDateBtn}
                  onPress={() => setDatePickerTarget('end')}
                  accessibilityLabel="Pilih tanggal selesai semester"
                >
                  <Text style={styles.periodDateLabel}>SELESAI</Text>
                  <Text style={styles.periodDateValue}>{formatDateIndoMedium(periodEnd)}</Text>
                </Pressable>
              </View>
              <View style={styles.actionsRow}>
                <Button
                  title="Batal"
                  variant="secondary"
                  size="sm"
                  style={styles.actionButton}
                  onPress={() => setEditingPeriodId(null)}
                />
                <Button
                  title="Simpan"
                  size="sm"
                  style={styles.actionButton}
                  onPress={handleSavePeriod}
                />
              </View>
            </View>
          )}
        </Card>
      ))}

      {isAddingNew ? (
        <Card backgroundColor={THEME.colors.surfacePure}>
          <Text style={styles.formTitle}>Semester Baru</Text>
          <Text style={styles.formLabel}>NAMA SEMESTER</Text>
          <Input
            value={newName}
            onChangeText={setNewName}
            placeholder="Contoh: Semester 6 atau Semester Antara"
            maxLength={SEMESTER_NAME_MAX_LENGTH}
            accessibilityLabel="Nama semester baru"
          />
          <Pressable style={styles.toggleRow} onPress={() => setMakeActive((prev) => !prev)}>
            <View style={[styles.checkBox, makeActive && styles.checkBoxActive]}>
              {makeActive && <Check size={14} color={THEME.colors.ink} strokeWidth={3} />}
            </View>
            <Text style={styles.toggleText}>Jadikan semester aktif saat ini</Text>
          </Pressable>
          <View style={styles.actionsRow}>
            <Button
              title="Batal"
              variant="secondary"
              size="sm"
              style={styles.actionButton}
              onPress={() => {
                setIsAddingNew(false);
                setNewName('');
              }}
            />
            <Button title="Simpan" size="sm" style={styles.actionButton} onPress={handleCreate} />
          </View>
        </Card>
      ) : (
        <Button
          title="Tambah Semester Baru"
          leftIcon={<Plus size={18} color={THEME.colors.ink} strokeWidth={2.5} />}
          onPress={() => {
            setEditingPeriodId(null);
            setIsAddingNew(true);
          }}
        />
      )}
    </SettingsPage>
  );
}
