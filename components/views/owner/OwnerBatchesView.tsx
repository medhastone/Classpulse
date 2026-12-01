'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRightLeft,
  BookOpen,
  CheckSquare,
  Eye,
  GraduationCap,
  Pencil,
  Plus,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { SearchFilterBar } from '@/components/ui/SearchFilterBar';
import { StatusText } from '@/components/ui/StatusText';
import { EmptyState } from '@/components/ui/EmptyState';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Modal } from '@/components/ui/Modal';
import { BatchFormModal } from '@/components/forms/BatchFormModal';
import { StudentFormModal } from '@/components/forms/StudentFormModal';
import { StudentProfileModal } from '@/components/modals/StudentProfileModal';
import { StudentTransferModal } from '@/components/modals/StudentTransferModal';
import type { Batch, Student } from '@/lib/types';

export function OwnerBatchesView() {
  const { batches, students, deleteBatch, transferStudentBatch, toggleStudentStatus } = useApp();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Batch | null>(null);
  const [deleting, setDeleting] = useState<Batch | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const [viewingBatchRoster, setViewingBatchRoster] = useState<Batch | null>(null);
  const [transferInStudentId, setTransferInStudentId] = useState('');
  const [transferInLoading, setTransferInLoading] = useState(false);

  const [addingStudentToBatchId, setAddingStudentToBatchId] = useState<string | null>(null);
  const [viewingStudentProfile, setViewingStudentProfile] = useState<Student | null>(null);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [transferringStudent, setTransferringStudent] = useState<Student | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return batches.filter((b) => {
      if (statusFilter !== 'all' && b.status !== statusFilter) return false;
      if (!q) return true;
      return (
        b.name.toLowerCase().includes(q) ||
        b.subject.toLowerCase().includes(q) ||
        b.teacherName.toLowerCase().includes(q) ||
        b.classLevel.toLowerCase().includes(q) ||
        (b.room || '').toLowerCase().includes(q)
      );
    });
  }, [batches, search, statusFilter]);

  const handleConfirmDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    await deleteBatch(deleting.id);
    setDeleteLoading(false);
    setDeleting(null);
  };

  const batchRosterStudents = useMemo(
    () =>
      viewingBatchRoster
        ? students.filter((s) => s.batchId === viewingBatchRoster.id)
        : [],
    [viewingBatchRoster, students]
  );

  const studentsInOtherBatches = useMemo(
    () =>
      viewingBatchRoster
        ? students.filter((s) => s.batchId !== viewingBatchRoster.id)
        : [],
    [viewingBatchRoster, students]
  );

  const handleTransferStudentIntoBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!viewingBatchRoster || !transferInStudentId) return;
    setTransferInLoading(true);
    const ok = await transferStudentBatch(transferInStudentId, viewingBatchRoster.id);
    setTransferInLoading(false);
    if (ok) {
      setTransferInStudentId('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#202B25] dark:text-[#EDF3EF]">
            Classes and batches
          </h2>
          <p className="mt-0.5 text-sm text-[#55655C] dark:text-[#9EB0A6] tabular-nums">
            {batches.length} total batches across your coaching timetable · Manage schedules,
            teachers, and student lists
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#26734D] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1E5C3D] transition-colors min-h-[44px] whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          Create batch
        </button>
      </div>

      <SearchFilterBar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search batch name, subject, class, room, or teacher..."
        filters={[
          { value: 'all', label: 'All' },
          { value: 'active', label: 'Active' },
          { value: 'paused', label: 'Inactive' },
        ]}
        activeFilter={statusFilter}
        onFilterChange={setStatusFilter}
      />

      {filtered.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title={batches.length === 0 ? 'No batches created yet' : 'No matching batches found'}
          description={
            batches.length === 0
              ? 'Create your first class or batch with timings and days so you can enroll students and take attendance.'
              : 'Try changing your search or status filter.'
          }
          actionLabel={batches.length === 0 ? 'Create first batch' : 'Clear filters'}
          onAction={() => {
            if (batches.length === 0) {
              setEditing(null);
              setModalOpen(true);
            } else {
              setSearch('');
              setStatusFilter('all');
            }
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((batch) => {
            const batchStudents = students.filter((s) => s.batchId === batch.id);
            const activeCount = batchStudents.filter((s) => s.status === 'active').length;
            return (
              <div
                key={batch.id}
                className="rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base font-semibold text-[#202B25] dark:text-[#EDF3EF]">
                        {batch.name}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#55655C] dark:text-[#9EB0A6]">
                        {batch.subject} · {batch.classLevel}
                        {batch.room ? ` · ${batch.room}` : ''}
                      </p>
                    </div>
                    <StatusText status={batch.status} />
                  </div>

                  <div className="mt-4 space-y-1 text-sm text-[#202B25] dark:text-[#EDF3EF]">
                    <p className="tabular-nums">
                      {batch.startTime} – {batch.endTime}{' '}
                      <span className="text-xs text-[#55655C] dark:text-[#9EB0A6]">
                        ({batch.scheduleDays.join(', ')})
                      </span>
                    </p>
                    <p className="text-xs text-[#55655C] dark:text-[#9EB0A6] tabular-nums">
                      Teacher: {batch.teacherName} · {activeCount} active student
                      {activeCount === 1 ? '' : 's'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E7E4] dark:border-[#25342C] pt-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setViewingBatchRoster(batch);
                        setTransferInStudentId('');
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#ECF5F0] dark:bg-[#1B2721] px-3 py-1.5 text-xs font-semibold text-[#1E5C3D] dark:text-[#63C794] hover:bg-[#DCEEE3] min-h-[36px]"
                    >
                      <Users className="h-3.5 w-3.5" />
                      Student list ({batchStudents.length})
                    </button>
                    <Link
                      href={`/app/owner/attendance?batchId=${batch.id}`}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#26734D] dark:text-[#63C794] hover:underline px-2 py-1.5 whitespace-nowrap"
                    >
                      <CheckSquare className="h-3.5 w-3.5" />
                      Take attendance
                    </Link>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(batch);
                        setModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#E2E7E4] dark:border-[#25342C] px-3 py-1.5 text-xs font-medium text-[#202B25] dark:text-[#EDF3EF] hover:border-[#26734D] min-h-[36px]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(batch)}
                      aria-label={`Delete ${batch.name}`}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#E2E7E4] dark:border-[#25342C] px-2.5 py-1.5 text-xs font-medium text-[#C4332B] hover:bg-red-50 dark:hover:bg-red-950/40 min-h-[36px]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Batch Student List Modal */}
      <Modal
        open={Boolean(viewingBatchRoster)}
        onClose={() => setViewingBatchRoster(null)}
        title={viewingBatchRoster ? `Student list — ${viewingBatchRoster.name}` : 'Student list'}
        subtitle={
          viewingBatchRoster
            ? `${viewingBatchRoster.subject} · ${viewingBatchRoster.classLevel} · ${viewingBatchRoster.startTime} – ${viewingBatchRoster.endTime} · Teacher: ${viewingBatchRoster.teacherName}`
            : ''
        }
        maxWidthClass="max-w-2xl"
      >
        {viewingBatchRoster && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl bg-[#FAFBF9] dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] p-3.5">
              <div className="text-xs text-[#55655C] dark:text-[#9EB0A6]">
                <span className="font-semibold text-[#202B25] dark:text-[#EDF3EF]">
                  {batchRosterStudents.length} enrolled students
                </span>{' '}
                in {viewingBatchRoster.name}
              </div>
              <button
                type="button"
                onClick={() => {
                  const bId = viewingBatchRoster.id;
                  setViewingBatchRoster(null);
                  setAddingStudentToBatchId(bId);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#26734D] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#1E5C3D] min-h-[36px]"
              >
                <UserPlus className="h-3.5 w-3.5" />
                Add new student to this batch
              </button>
            </div>

            {studentsInOtherBatches.length > 0 && (
              <form
                onSubmit={handleTransferStudentIntoBatch}
                className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
              >
                <select
                  value={transferInStudentId}
                  onChange={(e) => setTransferInStudentId(e.target.value)}
                  className="flex-1 rounded-xl bg-white dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3 py-2 text-xs text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[40px]"
                >
                  <option value="">Transfer an existing student into this batch...</option>
                  {studentsInOtherBatches.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.fullName} ({s.rollNumber} · currently in {s.batchName})
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  disabled={!transferInStudentId || transferInLoading}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#CBE3D6] dark:border-[#25342C] bg-[#ECF5F0] dark:bg-[#1B2721] px-3.5 py-2 text-xs font-semibold text-[#1E5C3D] dark:text-[#63C794] disabled:opacity-50 min-h-[40px] whitespace-nowrap"
                >
                  <ArrowRightLeft className="h-3.5 w-3.5" />
                  {transferInLoading ? 'Moving...' : 'Move to batch'}
                </button>
              </form>
            )}

            {batchRosterStudents.length === 0 ? (
              <div className="rounded-xl border border-[#E2E7E4] dark:border-[#25342C] p-6 text-center space-y-2">
                <GraduationCap className="h-8 w-8 text-[#55655C] mx-auto" />
                <p className="text-sm font-medium text-[#202B25] dark:text-[#EDF3EF]">
                  No students enrolled in this batch yet
                </p>
                <p className="text-xs text-[#55655C] dark:text-[#9EB0A6]">
                  Add a new student or transfer an existing student from another batch above.
                </p>
              </div>
            ) : (
              <div className="rounded-xl border border-[#E2E7E4] dark:border-[#25342C] divide-y divide-[#E2E7E4] dark:divide-[#25342C] max-h-80 overflow-y-auto">
                {batchRosterStudents.map((stu) => (
                  <div
                    key={stu.id}
                    className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm hover:bg-[#FAFBF9] dark:hover:bg-[#1B2721]"
                  >
                    <div>
                      <p className="font-semibold text-[#202B25] dark:text-[#EDF3EF]">
                        {stu.fullName}{' '}
                        <span className="font-mono text-xs font-normal text-[#55655C] dark:text-[#9EB0A6]">
                          (ID: {stu.rollNumber})
                        </span>
                      </p>
                      <p className="text-xs text-[#55655C] dark:text-[#9EB0A6]">
                        Parent: {stu.parentName} · {stu.parentPhone}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <StatusText status={stu.status} />
                      <button
                        type="button"
                        onClick={() => {
                          setViewingBatchRoster(null);
                          setViewingStudentProfile(stu);
                        }}
                        className="inline-flex items-center gap-1 rounded-xl border border-[#E2E7E4] dark:border-[#25342C] px-2.5 py-1.5 text-xs font-medium text-[#202B25] dark:text-[#EDF3EF] hover:border-[#26734D]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Profile
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setViewingBatchRoster(null);
                          setTransferringStudent(stu);
                        }}
                        className="inline-flex items-center gap-1 rounded-xl border border-[#E2E7E4] dark:border-[#25342C] px-2.5 py-1.5 text-xs font-medium text-[#202B25] dark:text-[#EDF3EF] hover:border-[#26734D]"
                      >
                        <ArrowRightLeft className="h-3.5 w-3.5" />
                        Transfer
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>

      <BatchFormModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        editingBatch={editing}
      />

      <StudentFormModal
        open={Boolean(addingStudentToBatchId) || Boolean(editingStudent)}
        onClose={() => {
          setAddingStudentToBatchId(null);
          setEditingStudent(null);
        }}
        editingStudent={editingStudent}
        defaultBatchId={addingStudentToBatchId || undefined}
      />

      <StudentProfileModal
        open={Boolean(viewingStudentProfile)}
        onClose={() => setViewingStudentProfile(null)}
        student={viewingStudentProfile}
        onEdit={(stu) => setEditingStudent(stu)}
        onTransfer={(stu) => setTransferringStudent(stu)}
        onToggleStatus={(stu) => {
          toggleStudentStatus(stu.id);
        }}
      />

      <StudentTransferModal
        open={Boolean(transferringStudent)}
        onClose={() => setTransferringStudent(null)}
        student={transferringStudent}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleConfirmDelete}
        loading={deleteLoading}
        title="Delete batch?"
        description={`Are you sure you want to delete "${deleting?.name}"? Existing attendance records will remain in reports.`}
        confirmLabel="Delete batch"
      />
    </div>
  );
}
