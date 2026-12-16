import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  View,
  Text,
  Modal,
  Pressable,
  ScrollView,
  TextInput,
  StyleSheet,
  TouchableWithoutFeedback,
} from 'react-native';
import { X, Check, Plus, Layers, Trash2 } from 'lucide-react-native';
import { THEME } from '../../../theme/tokens.ts';
import { modalAnimation } from '../../../features/device/motion.ts';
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
  const { t } = useTranslation();
  const [semesters, setSemesters] = useState<Semester[]>(() => getSemestersFromDb());
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [newSemesterName, setNewSemesterName] = useState('');
  const [setAsActiveImmediately, setSetAsActiveImmediately] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string; msg: string } | null>(null);
  const [warningMessage, setWarningMessage] = useState<string | null>(null);
  const [editingPeriodId, setEditingPeriodId] = useState<string | null>(null);
  const [periodStart, setPeriodStart] = useState('');
  const [periodEnd, setPeriodEnd] = useState('');
  const [datePickerTarget, setDatePickerTarget] = useState<'start' | 'end' | null>(null);

  const refreshList = () => {
    setSemesters(getSemestersFromDb());
  };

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
      setWarningMessage(validation.error ?? t('semesterPage.invalidPeriod'));
      return;
    }

    try {
      updateSemesterPeriodInDb(editingPeriodId, periodStart, periodEnd);
      setEditingPeriodId(null);
      refreshList();
    } catch {
      setWarningMessage(t('semesterPage.savePeriodFailed'));
    }
  };

  const handleCreateSemester = () => {
    const existingNames = getSemestersFromDb().map((s) => s.name);
    const validation = validateSemesterName(newSemesterName, existingNames);
    if (!validation.isValid || !validation.name) {
      setWarningMessage(validation.error ?? t('semesterPage.invalidName'));
      return;
    }

    const now = Date.now();
    const newId = `sem-${Date.now().toString(36)}`;
    const newSem: Semester = {
      id: newId,
      name: validation.name,
      isActive: setAsActiveImmediately,
      createdAt: now,
      updatedAt: now,
    };

    try {
      createSemesterInDb(newSem, setAsActiveImmediately);
      setNewSemesterName('');
      setIsAddingNew(false);
      refreshList();
      onSelectSemester(newId);
    } catch {
      setWarningMessage(t('semesterPage.saveFailed'));
    }
  };

  const handleDeleteSemester = (semId: string, semName: string) => {
    const stats = getSemesterStats(semId);
    const detailMsg =
      stats.courseCount > 0 || stats.taskCount > 0
        ? t('semesterPage.deleteWithData', { courses: stats.courseCount, tasks: stats.taskCount })
        : t('semesterPage.deleteEmpty');

    setDeleteTarget({
      id: semId,
      name: semName,
      msg: `${detailMsg}\n\n${t('semesterPage.deleteAsk')}`,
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
      animationType={modalAnimation('fade')}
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
                  <Text style={styles.headerTitle}>{t('semesterModal.title')}</Text>
                </View>
                <Pressable
                  style={styles.closeBtn}
                  onPress={onClose}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={t('semesterModal.closeA11y')}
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
                          <View style={styles.semesterRowTextCol}>
                            <Text
                              style={[
                                styles.semesterNameText,
                                isSelected && styles.semesterNameTextSelected,
                              ]}
                              numberOfLines={2}
                            >
                              {sem.name}
                            </Text>
                            <Pressable
                              style={styles.semesterPeriodChip}
                              onPress={(e) => {
                                e.stopPropagation();
                                openPeriodEditor(sem);
                              }}
                              hitSlop={10}
                              accessibilityRole="button"
                              accessibilityLabel={t('semesterPage.editPeriodLabel', { name: sem.name })}
                            >
                              <Text style={styles.semesterPeriodText} numberOfLines={1}>
                                {sem.startDate && sem.endDate
                                  ? `${formatDateIndoMedium(sem.startDate)} – ${formatDateIndoMedium(sem.endDate)}`
                                  : t('semesterPage.setPeriod')}
                              </Text>
                            </Pressable>
                          </View>
                        </View>
                        {sem.isActive ? (
                          <View style={styles.activeBadge}>
                            <Text style={styles.activeBadgeText}>{t('semesterPage.active')}</Text>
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
                              accessibilityLabel={t('semesterModal.makeActiveA11y', { name: sem.name })}
                            >
                              <Text style={styles.makeActiveBtnText}>{t('semesterPage.makeActive')}</Text>
                            </Pressable>
                            <Pressable
                              style={styles.deleteSemesterBtn}
                              onPress={(e) => {
                                e.stopPropagation();
                                handleDeleteSemester(sem.id, sem.name);
                              }}
                              hitSlop={6}
                              accessibilityRole="button"
                              accessibilityLabel={t('semesterModal.deleteA11y', { name: sem.name })}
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

              {/* Editor Periode Semester */}
              {editingPeriodId !== null && (
                <View style={styles.addNewBox}>
                  <Text style={styles.inputLabel}>{t('semesterPage.periodHeading')}</Text>
                  <View style={styles.periodRow}>
                    <Pressable
                      style={styles.periodDateBtn}
                      onPress={() => setDatePickerTarget('start')}
                      accessibilityRole="button"
                      accessibilityLabel={t('semesterPage.pickStartLabel')}
                    >
                      <Text style={styles.periodDateLabel}>{t('semesterPage.start')}</Text>
                      <Text style={styles.periodDateValue}>{formatDateIndoMedium(periodStart)}</Text>
                    </Pressable>
                    <Pressable
                      style={styles.periodDateBtn}
                      onPress={() => setDatePickerTarget('end')}
                      accessibilityRole="button"
                      accessibilityLabel={t('semesterPage.pickEndLabel')}
                    >
                      <Text style={styles.periodDateLabel}>{t('semesterPage.end')}</Text>
                      <Text style={styles.periodDateValue}>{formatDateIndoMedium(periodEnd)}</Text>
                    </Pressable>
                  </View>
                  <View style={styles.addNewActionsRow}>
                    <Pressable style={styles.cancelBtn} onPress={() => setEditingPeriodId(null)}>
                      <Text style={styles.cancelBtnText}>{t('actions.cancel')}</Text>
                    </Pressable>
                    <Pressable style={styles.confirmAddBtn} onPress={handleSavePeriod}>
                      <Text style={styles.confirmAddBtnText}>{t('actions.save')}</Text>
                    </Pressable>
                  </View>
                </View>
              )}

              {/* Add New Semester Section */}
              {isAddingNew ? (
                <View style={styles.addNewBox}>
                  <Text style={styles.inputLabel}>{t('semesterModal.newHeading')}</Text>
                  <TextInput
                    style={styles.textInput}
                    placeholder={t('semesterPage.namePlaceholder')}
                    placeholderTextColor={THEME.colors.mutedFaint}
                    value={newSemesterName}
                    onChangeText={setNewSemesterName}
                    maxLength={SEMESTER_NAME_MAX_LENGTH}
                    autoFocus
                  />
                  <Pressable
                    style={styles.activeToggleRow}
                    onPress={() => setSetAsActiveImmediately((prev) => !prev)}
                  >
                    <View style={[styles.miniCheck, setAsActiveImmediately && styles.miniCheckActive]}>
                      {setAsActiveImmediately && <Check size={12} color={THEME.colors.ink} strokeWidth={3} />}
                    </View>
                    <Text style={styles.activeToggleText}>{t('semesterPage.makeCurrentActive')}</Text>
                  </Pressable>
                  <View style={styles.addNewActionsRow}>
                    <Pressable
                      style={styles.cancelBtn}
                      onPress={() => {
                        setIsAddingNew(false);
                        setNewSemesterName('');
                      }}
                    >
                      <Text style={styles.cancelBtnText}>{t('actions.cancel')}</Text>
                    </Pressable>
                    <Pressable
                      style={styles.confirmAddBtn}
                      onPress={handleCreateSemester}
                    >
                      <Text style={styles.confirmAddBtnText}>{t('actions.save')}</Text>
                    </Pressable>
                  </View>
                </View>
              ) : (
                <Pressable
                  style={styles.addSemesterBtn}
                  onPress={() => {
                    setEditingPeriodId(null);
                    setIsAddingNew(true);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={t('semesterModal.createA11y')}
                >
                  <Plus size={16} color={THEME.colors.ink} strokeWidth={2.5} />
                  <Text style={styles.addSemesterBtnText}>{t('semesterPage.add')}</Text>
                </Pressable>
              )}
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>

    {/* Modal Pemilih Tanggal Periode Semester */}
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

    {/* Modal Konfirmasi Hapus Semester */}
    <KawalConfirmModal
      visible={deleteTarget !== null}
      title={deleteTarget ? t('semesterPage.deleteTitle', { name: deleteTarget.name }) : t('semesterPage.deleteTitleFallback')}
      message={deleteTarget?.msg ?? ''}
      variant="danger"
      confirmLabel={t('actions.delete')}
      cancelLabel={t('actions.cancel')}
      onConfirm={confirmDeleteSemester}
      onCancel={() => setDeleteTarget(null)}
    />

    {/* Modal Peringatan Validasi */}
    <KawalConfirmModal
      visible={warningMessage !== null}
      title={t('semesterPage.attention')}
      message={warningMessage ?? ''}
      variant="warning"
      confirmLabel={t('actions.understood')}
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
    borderColor: THEME.colors.line,
    borderRadius: THEME.shapes.radius.card,
    padding: 16,
    shadowColor: THEME.colors.shadow,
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
    borderBottomColor: THEME.overlay.tint(0.12),
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 16,
    fontWeight: '600',
    color: THEME.colors.ink,
  },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: THEME.colors.line,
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
    borderColor: THEME.colors.line,
    backgroundColor: THEME.colors.surface,
  },
  semesterRowCardSelected: {
    backgroundColor: THEME.colors.primary,
    shadowColor: THEME.colors.shadow,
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
    borderColor: THEME.colors.line,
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
  semesterRowTextCol: {
    flex: 1,
  },
  semesterPeriodChip: {
    alignSelf: 'flex-start',
    marginTop: 4,
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: THEME.colors.line,
    backgroundColor: THEME.colors.surfacePure,
    shadowColor: THEME.colors.shadow,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
    boxShadow: THEME.shadows.sm.boxShadow,
  },
  semesterPeriodText: {
    fontFamily: THEME.typography.fonts.bodyBold,
    fontSize: 11,
    fontWeight: '600',
    color: THEME.colors.ink,
  },
  activeBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: THEME.colors.line,
    backgroundColor: THEME.colors.mint,
  },
  activeBadgeText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 10,
    fontWeight: '600',
    color: THEME.colors.ink,
  },
  makeActiveBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: THEME.colors.line,
    backgroundColor: THEME.colors.surface,
    shadowColor: THEME.colors.shadow,
    shadowOffset: { width: 1, height: 1 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 1,
    boxShadow: THEME.shadows.badge.boxShadow,
  },
  makeActiveBtnText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 10,
    fontWeight: '600',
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
    shadowColor: THEME.colors.shadow,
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
    borderColor: THEME.colors.line,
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
    borderColor: THEME.colors.line,
    backgroundColor: THEME.colors.surface,
    marginTop: 4,
  },
  addSemesterBtnText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 12,
    fontWeight: '600',
    color: THEME.colors.ink,
  },
  periodRow: {
    flexDirection: 'row',
    gap: 8,
  },
  periodDateBtn: {
    flex: 1,
    height: 40,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: THEME.colors.line,
    backgroundColor: THEME.colors.surface,
    paddingHorizontal: 8,
    justifyContent: 'center',
    gap: 2,
    shadowColor: THEME.colors.shadow,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
    boxShadow: THEME.shadows.sm.boxShadow,
  },
  periodDateLabel: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 9,
    fontWeight: '600',
    color: THEME.colors.mutedStrong,
  },
  periodDateValue: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 12,
    fontWeight: '600',
    color: THEME.colors.ink,
  },
  addNewBox: {
    marginTop: 6,
    padding: 10,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: THEME.colors.line,
    backgroundColor: THEME.colors.surfacePure,
    gap: 8,
  },
  inputLabel: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 10,
    fontWeight: '600',
    color: THEME.colors.mutedStrong,
  },
  textInput: {
    height: 38,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: THEME.colors.line,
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
    borderColor: THEME.colors.line,
    backgroundColor: THEME.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 12,
    fontWeight: '600',
    color: THEME.colors.ink,
  },
  confirmAddBtn: {
    flex: 1,
    height: 34,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: THEME.colors.line,
    backgroundColor: THEME.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmAddBtnText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 12,
    fontWeight: '600',
    color: THEME.colors.ink,
  },
});
