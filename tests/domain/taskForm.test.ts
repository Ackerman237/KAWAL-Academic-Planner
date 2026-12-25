import test from 'node:test';
import assert from 'node:assert/strict';
import { draftDueAt, isDraftChanged, newTaskDraft, taskToDraft } from '../../src/domain/taskForm.ts';
import type { Task } from '../../src/domain/types.ts';

const NOW = new Date(2026, 11, 23, 10, 0).getTime();

const task: Task = {
  id: 't1',
  semesterId: 's1',
  courseId: 'c1',
  title: 'Laporan',
  type: 'ASSIGNMENT',
  dueAt: new Date(2026, 11, 25, 14, 30).getTime(),
  dueHasTime: true,
  priority: 2,
  status: 'TODO',
  createdAt: NOW,
  updatedAt: NOW,
};

test('newTaskDraft: tenggat besok 23:59', () => {
  const draft = newTaskDraft(NOW, 'c1');
  assert.equal(draftDueAt(draft), new Date(2026, 11, 24, 23, 59).getTime());
  assert.equal(isDraftChanged(draft, { ...draft, title: '  ' }), false);
  assert.equal(isDraftChanged(draft, { ...draft, meetingId: 'm1' }), true);
});

test('taskToDraft: tenggat dan jam kembali sama', () => {
  assert.equal(draftDueAt(taskToDraft(task, [])), task.dueAt);
  assert.equal(taskToDraft({ ...task, meetingId: 'm1' }, []).meetingId, 'm1');
  const allDay = taskToDraft({ ...task, dueHasTime: false }, []);
  assert.equal(allDay.allDay, true);
  assert.equal(draftDueAt(allDay), new Date(2026, 11, 25, 23, 59).getTime());
});

test('isDraftChanged: isian dan pengingat dihitung', () => {
  const draft = taskToDraft(task, [{ offsetMin: 60, channel: 'NOTIFICATION' }]);
  assert.equal(isDraftChanged(draft, { ...draft }), false);
  assert.equal(isDraftChanged(draft, { ...draft, dueDate: '2026-12-26' }), true);
  assert.equal(isDraftChanged(draft, { ...draft, courseId: 'c2' }), true);
  assert.equal(isDraftChanged(draft, { ...draft, reminders: [{ offsetMin: 60, channel: 'ALARM' }] }), true);
});
