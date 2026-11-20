import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  ScrollView,
  TextInput,
  Alert,
  StyleSheet,
  TouchableWithoutFeedback,
} from 'react-native';
import { X, Check, Plus, Calendar, Layers, Trash2 } from 'lucide-react-native';
import { THEME } from '../../../theme/tokens.ts';
import { KawalConfirmModal } from '../../../components/ui/KawalConfirmModal.tsx';
import type { Semester } from '../../../domain/types.ts';
import { normalizeSemesterName } from '../../../domain/sanitizer.ts';
import {
  getSemestersFromDb,
  upsertSemesterToDb,
  setActiveSemesterInDb,
  deleteSemesterFromDb,
  getSemesterStats,
} from '../../../data/repositories/semestersRepo.ts';

export interface KawalSemesterModalProps {
  visible: boolean;
  selectedSemesterId?: string;
  onSelectSemester: (semesterId: string) => void;
  onClose: () => void;
}

export const KawalSemesterModal: React.FC<KawalSemesterModalProps> = ({
  visible,
  selectedSemesterId,
  onSelectSemester,
  onClose,
}) => {
  const [semesters, setSemesters] = useState<Semester[]>(() => getSemestersFromDb());
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [newSemesterName, setNewSemesterName] = useState('');
  const [setAsActiveImmediately, setSetAsActiveImmediately] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string; msg: string } | null>(null);
  const [warningMessage, setWarningMessage] = useState<string | null>(null);

  const refreshList = () => {
    setSemesters(getSemestersFromDb());
  };

  const handleCreateSemester = () => {
    const normalized = normalizeSemesterName(newSemesterName);
    if (!normalized) {
      setWarningMessage('Nama semester tidak boleh kosong.');
      return;
    }

    const now = Date.now();
    const newId = `sem-${Date.now().toString(36)}`;
    const newSem: Semester = {
      id: newId,
      name: normalized,
      isActive: setAsActiveImmediately,
      createdAt: now,
      updatedAt: now,
    };

    try {
      upsertSemesterToDb(newSem);
      if (setAsActiveImmediately) {
        setActiveSemesterInDb(newId);
      }
      setNewSemesterName('');
      setIsAddingNew(false);
      refreshList();
      onSelectSemester(newId);
    } catch (err: any) {
      setWarningMessage(err?.message || 'Tidak dapat membuat semester baru.');
    }
  };

  const handleDeleteSemester = (semId: string, semName: string) => {
    const stats = getSemesterStats(semId);
    const detailMsg =
      stats.courseCount > 0 || stats.taskCount > 0
        ? `Semester ini memiliki ${stats.courseCount} mata kuliah dan ${stats.taskCount} tugas. Seluruh data tersebut akan dihapus secara permanen.`
        : 'Semester ini belum memiliki data mata kuliah atau tugas.';

    setDeleteTarget({
      id: semId,
      name: semName,
      msg: `${detailMsg}\n\nApakah Anda yakin ingin menghapus semester ini?`,
    });
  };

  const confirmDeleteSemester = () => {
    if (!deleteTarget) return;
    try {
      deleteSemesterFromDb(deleteTarget.id);
      refreshList();
      if (deleteTarget.id === selectedSemesterId) {
        const remaining = getSemestersFromDb();
        const active = remaining.find((s) => s.isActive);
        if (active) onSelectSemester(active.id);
      }
      setDeleteTarget(null);
    } catch {
      setDeleteTarget(null);
    }
  };

  return (
    <>
      <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View style={styles.card}>
              {/* Header */}
              <View style={styles.header}>
                <View style={styles.headerTitleRow}>
                  <Layers size={18} color={THEME.colors.ink} strokeWidth={2.5} />
                  <Text style={styles.headerTitle}>Pilih Semester</Text>
                </View>
                <Pressable
                  style={styles.closeBtn}
                  onPress={onClose}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Tutup dialog semester"
                >
                  <X size={16} color={THEME.colors.ink} strokeWidth={2.5} />
                </Pressable>
              </View>

              {/* Semester List */}
              <ScrollView style={styles.scrollList} showsVerticalScrollIndicator={false}>
                <View style={styles.listContainer}>
                  {semesters.map((sem) => {
                    const isSelected = (selectedSemesterId ?? '') === sem.id;
                    return (
                      <Pressable
                        key={sem.id}
                        style={[
                          styles.semesterRowCard,
                          isSelected && styles.semesterRowCardSelected,
                        ]}
                        onPress={() => {
                          onSelectSemester(sem.id);
                          onClose();
                        }}
                        accessibilityRole="button"
                        accessibilityState={{ selected: isSelected }}
                      >
                        <View style={styles.semesterRowLeft}>
                          <View
                            style={[
                              styles.radioCircle,
                              isSelected && styles.radioCircleSelected,
                            ]}
                          >
                            {isSelected && (
                              <Check size={11} color={THEME.colors.ink} strokeWidth={3} />
                            )}
                          </View>
                          <View>
                            <Text
                              style={[
                                styles.semesterNameText,
                                isSelected && styles.semesterNameTextSelected,
                              ]}
                            >
                              {sem.name}
                            </Text>
                            {sem.startDate && sem.endDate && (
                              <Text style={styles.semesterDateText}>
                                {sem.startDate} s.d. {sem.endDate}
                              </Text>
                            )}
                          </View>
                        </View>
                        {sem.isActive ? (
                          <View style={styles.activeBadge}>
                            <Text style={styles.activeBadgeText}>Aktif</Text>
                          </View>
                        ) : (
                          <View style={styles.nonActiveActionsRow}>
                            <Pressable
                              style={styles.makeActiveBtn}
                              onPress={(e) => {
                                e.stopPropagation();
                                setActiveSemesterInDb(sem.id);
                                refreshList();
                                onSelectSemester(sem.id);
                              }}
                              hitSlop={6}
                              accessibilityRole="button"
                              accessibilityLabel={`Jadikan ${sem.name} aktif`}
                            >
                              <Text style={styles.makeActiveBtnText}>Jadikan Aktif</Text>
                            </Pressable>
                            <Pressable
                              style={styles.deleteSemesterBtn}
                              onPress={(e) => {
                                e.stopPropagation();
                                handleDeleteSemester(sem.id, sem.name);
                              }}
                              hitSlop={6}
                              accessibilityRole="button"
                              accessibilityLabel={`Hapus semester ${sem.name}`}
                            >
                              <Trash2 size={13} color={THEME.colors.coral} strokeWidth={2.5} />
                            </Pressable>
                          </View>
                        )}
                      </Pressable>
                    );
                  })}
                </View>
              </ScrollView>

              {/* Add New Semester Section */}
              {isAddingNew ? (
                <View style={styles.addNewBox}>
                  <Text style={styles.inputLabel}>NAMA SEMESTER BARU</Text>
                  <TextInput
                    style={styles.textInput}
                    placeholder="Contoh: Semester 6 (Genap 2026/2027)"
                    placeholderTextColor={THEME.colors.mutedFaint}
                    value={newSemesterName}
                    onChangeText={setNewSemesterName}
                    autoFocus
                  />
                  <Pressable
                    style={styles.activeToggleRow}
                    onPress={() => setSetAsActiveImmediately((prev) => !prev)}
                  >
                    <View style={[styles.miniCheck, setAsActiveImmediately && styles.miniCheckActive]}>
                      {setAsActiveImmediately && <Check size={12} color={THEME.colors.ink} strokeWidth={3} />}
                    </View>
                    <Text style={styles.activeToggleText}>Jadikan semester aktif saat ini</Text>
                  </Pressable>
                  <View style={styles.addNewActionsRow}>
                    <Pressable
                      style={styles.cancelBtn}
                      onPress={() => {
                        setIsAddingNew(false);
                        setNewSemesterName('');
                      }}
                    >
                      <Text style={styles.cancelBtnText}>Batal</Text>
                    </Pressable>
                    <Pressable
                      style={styles.confirmAddBtn}
                      onPress={handleCreateSemester}
                    >
                      <Text style={styles.confirmAddBtnText}>Simpan</Text>
                    </Pressable>
                  </View>
                </View>
              ) : (
                <Pressable
                  style={styles.addSemesterBtn}
                  onPress={() => setIsAddingNew(true)}
                  accessibilityRole="button"
                  accessibilityLabel="Buat semester baru"
                >
                  <Plus size={16} color={THEME.colors.ink} strokeWidth={2.5} />
                  <Text style={styles.addSemesterBtnText}>Tambah Semester Baru</Text>
                </Pressable>
              )}
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>

    {/* Modal Konfirmasi Hapus Semester */}
    <KawalConfirmModal
      visible={deleteTarget !== null}
      title={`Hapus ${deleteTarget?.name ?? 'Semester'}?`}
      message={deleteTarget?.msg ?? ''}
      variant="danger"
      confirmLabel="Hapus"
      cancelLabel="Batal"
      onConfirm={confirmDeleteSemester}
      onCancel={() => setDeleteTarget(null)}
    />

    {/* Modal Peringatan Validasi */}
    <KawalConfirmModal
      visible={warningMessage !== null}
      title="Perhatian"
      message={warningMessage ?? ''}
      variant="warning"
      confirmLabel="Mengerti"
      onCancel={() => setWarningMessage(null)}
    />
  </>
);
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: THEME.overlay.ink(0.55),
    alignItems: 'center',
    justifyContent: 'center',
    padding: THEME.spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    maxHeight: '80%',
    backgroundColor: THEME.colors.paper,
    borderWidth: 2,
    borderColor: THEME.colors.ink,
    borderRadius: THEME.shapes.radius.card,
    padding: 16,
    shadowColor: THEME.colors.ink,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
    boxShadow: THEME.shadows.card.boxShadow,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    borderBottomWidth: 1.5,
    borderBottomColor: THEME.overlay.ink(0.12),
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 16,
    fontWeight: '800',
    color: THEME.colors.ink,
  },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: THEME.colors.ink,
    backgroundColor: THEME.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollList: {
    maxHeight: 220,
    marginVertical: 12,
  },
  listContainer: {
    gap: 8,
  },
  semesterRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: THEME.colors.ink,
    backgroundColor: THEME.colors.surface,
  },
  semesterRowCardSelected: {
    backgroundColor: THEME.colors.primary,
    shadowColor: THEME.colors.ink,
    shadowOffset: { width: 1.5, height: 1.5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
    boxShadow: THEME.shadows.sm.boxShadow,
  },
  semesterRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    marginRight: 8,
  },
  radioCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: THEME.colors.ink,
    backgroundColor: THEME.colors.surfacePure,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioCircleSelected: {
    backgroundColor: THEME.colors.surfacePure,
  },
  semesterNameText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 13,
    fontWeight: '600',
    color: THEME.colors.ink,
  },
  semesterNameTextSelected: {
    fontWeight: '800',
  },
  semesterDateText: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 11,
    color: THEME.colors.mutedStrong,
  },
  activeBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: THEME.colors.ink,
    backgroundColor: THEME.colors.mint,
  },
  activeBadgeText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 10,
    fontWeight: '800',
    color: THEME.colors.ink,
  },
  archiveBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: THEME.colors.ink,
    backgroundColor: THEME.colors.paper,
  },
  archiveBadgeText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 10,
    fontWeight: '600',
    color: THEME.colors.mutedStrong,
  },
  makeActiveBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: THEME.colors.ink,
    backgroundColor: THEME.colors.surface,
    shadowColor: THEME.colors.ink,
    shadowOffset: { width: 1, height: 1 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 1,
    boxShadow: THEME.shadows.badge.boxShadow,
  },
  makeActiveBtnText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 10,
    fontWeight: '700',
    color: THEME.colors.ink,
  },
  nonActiveActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  deleteSemesterBtn: {
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: THEME.colors.coral,
    backgroundColor: THEME.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: THEME.colors.ink,
    shadowOffset: { width: 1, height: 1 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 1,
    boxShadow: THEME.shadows.badge.boxShadow,
  },
  activeToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginVertical: 10,
  },
  miniCheck: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: THEME.colors.ink,
    backgroundColor: THEME.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniCheckActive: {
    backgroundColor: THEME.colors.mint,
  },
  activeToggleText: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 12,
    fontWeight: '600',
    color: THEME.colors.ink,
  },
  addSemesterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 40,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: THEME.colors.ink,
    backgroundColor: THEME.colors.surface,
    marginTop: 4,
  },
  addSemesterBtnText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 12,
    fontWeight: '700',
    color: THEME.colors.ink,
  },
  addNewBox: {
    marginTop: 6,
    padding: 10,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: THEME.colors.ink,
    backgroundColor: THEME.colors.surfacePure,
    gap: 8,
  },
  inputLabel: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 10,
    fontWeight: '800',
    color: THEME.colors.mutedStrong,
  },
  textInput: {
    height: 38,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: THEME.colors.ink,
    backgroundColor: THEME.colors.surface,
    paddingHorizontal: 10,
    fontFamily: THEME.typography.fonts.body,
    fontSize: 12,
    color: THEME.colors.ink,
  },
  addNewActionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  cancelBtn: {
    flex: 1,
    height: 34,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: THEME.colors.ink,
    backgroundColor: THEME.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 12,
    fontWeight: '700',
    color: THEME.colors.ink,
  },
  confirmAddBtn: {
    flex: 1,
    height: 34,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: THEME.colors.ink,
    backgroundColor: THEME.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmAddBtnText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 12,
    fontWeight: '800',
    color: THEME.colors.ink,
  },
});
