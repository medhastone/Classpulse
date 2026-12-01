'use client';

import React, { useMemo, useState } from 'react';
import {
  Copy,
  Eye,
  GraduationCap,
  KeyRound,
  Pencil,
  Phone,
  Plus,
  Power,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { SearchFilterBar } from '@/components/ui/SearchFilterBar';
import { StatusText } from '@/components/ui/StatusText';
import { EmptyState } from '@/components/ui/EmptyState';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Modal } from '@/components/ui/Modal';
import { TeacherFormModal } from '@/components/forms/TeacherFormModal';
import { StudentProfileModal } from '@/components/modals/StudentProfileModal';
import { StudentFormModal } from '@/components/forms/StudentFormModal';
import { StudentTransferModal } from '@/components/modals/StudentTransferModal';
import type { Student, Teacher } from '@/lib/types';

export function OwnerTeachersView() {
  const {
    institute,
    teachers,
    batches,
    students,
    saveTeacher,
    deleteTeacher,
    toggleStudentStatus,
    addToast,
  } = useApp();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Teacher | null>(null);

  const [togglingTeacher, setTogglingTeacher] = useState<Teacher | null>(null);
  const [toggleLoading, setToggleLoading] = useState(false);

  const [deleting, setDeleting] = useState<Teacher | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const [viewingTeacherStudents, setViewingTeacherStudents] = useState<Teacher | null>(null);
  const [viewingStudentProfile, setViewingStudentProfile] = useState<Student | null>(null);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [transferringStudent, setTransferringStudent] = useState<Student | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return teachers.filter((t) => {
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (!q) return true;
      return (
        t.fullName.toLowerCase().includes(q) ||
        t.phone.toLowerCase().includes(q) ||
        (t.inviteCode || '').toLowerCase().includes(q) ||
        t.subjects.some((sub) => sub.toLowerCase().includes(q))
      );
    });
  }, [teachers, search, statusFilter]);

  const handleConfirmDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    await deleteTeacher(deleting.id);
    setDeleteLoading(false);
    setDeleting(null);
  };

  const handleConfirmToggleStatus = async () => {
    if (!togglingTeacher) return;
    setToggleLoading(true);
    const nextStatus = togglingTeacher.status === 'active' ? 'inactive' : 'active';
    await saveTeacher({
      id: togglingTeacher.id,
      fullName: togglingTeacher.fullName,
      phone: togglingTeacher.phone,
      email: togglingTeacher.email,
      subjects: togglingTeacher.subjects,
      status: nextStatus,
    });
    setToggleLoading(false);
    setTogglingTeacher(null);
  };

  const handleCopyInvite = (teacher: Teacher) => {
    const code = teacher.inviteCode || 'TCH-INVITE';
    const text = `Join ${institute?.name || 'our coaching'} on ClassPulse as a Teacher.\nInvite Code: ${code}\nRegistered Mobile: ${teacher.phone}`;
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    addToast('success', 'Teacher invite copied', `Code ${code} copied to share with ${teacher.fullName}.`);
  };

  const assignedBatchesForModal = useMemo(
    () =>
      viewingTeacherStudents
        ? batches.filter((b) => b.teacherId === viewingTeacherStudents.id)
        : [],
    [viewingTeacherStudents, batches]
  );

  const assignedStudentsForModal = useMemo(() => {
    if (!viewingTeacherStudents) return [];
    const batchIdSet = new Set(assignedBatchesForModal.map((b) => b.id));
    return students.filter((s) => batchIdSet.has(s.batchId));
  }, [viewingTeacherStudents, assignedBatchesForModal, students]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#202B25] dark:text-[#EDF3EF]">
            Teachers
          </h2>
          <p className="mt-0.5 text-sm text-[#55655C] dark:text-[#9EB0A6] tabular-nums">
            {teachers.length} teachers and staff · Assign batches, view assigned students, and
            manage account status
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
          Add teacher
        </button>
      </div>

      <SearchFilterBar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search teacher name, subject, phone, or invite code..."
        filters={[
          { value: 'all', label: 'All' },
          { value: 'active', label: 'Active' },
          { value: 'inactive', label: 'Inactive' },
        ]}
        activeFilter={statusFilter}
        onFilterChange={setStatusFilter}
      />

      {filtered.length === 0 ? (
        <EmptyState
          icon={UserCheck}
          title={teachers.length === 0 ? 'No teachers added yet' : 'No matching teachers found'}
          description={
            teachers.length === 0
              ? 'Add your teachers so you can assign them to batches and let them take daily attendance.'
              : 'Try adjusting your search or status filter.'
          }
          actionLabel={teachers.length === 0 ? 'Add first teacher' : 'Clear filters'}
          onAction={() => {
            if (teachers.length === 0) {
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
          {filtered.map((teacher) => {
            const assignedBatches = batches.filter((b) => b.teacherId === teacher.id);
            const assignedBatchIds = new Set(assignedBatches.map((b) => b.id));
            const assignedStudentsCount = students.filter((s) =>
              assignedBatchIds.has(s.batchId)
            ).length;

            return (
              <div
                key={teacher.id}
                className="rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] p-5 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-base font-semibold text-[#202B25] dark:text-[#EDF3EF]">
                      {teacher.fullName}
                    </h3>
                    <p className="mt-0.5 text-sm text-[#55655C] dark:text-[#9EB0A6]">
                      {teacher.subjects.join(' · ')}
                    </p>
                  </div>
                  <StatusText status={teacher.status} />
                </div>

                <div className="space-y-1.5 text-xs text-[#55655C] dark:text-[#9EB0A6]">
                  <p>
                    <a
                      href={`tel:${teacher.phone.replace(/\s+/g, '')}`}
                      className="inline-flex items-center gap-1.5 text-[#26734D] dark:text-[#63C794] hover:underline tabular-nums"
                    >
                      <Phone className="h-3.5 w-3.5" />
                      {teacher.phone}
                    </a>
                    {teacher.email && (
                      <>
                        <span className="mx-1.5" aria-hidden="true">
                          ·
                        </span>
                        <span>{teacher.email}</span>
                      </>
                    )}
                  </p>
                  <p className="tabular-nums">
                    <span className="font-medium text-[#202B25] dark:text-[#EDF3EF]">
                      Assigned batches ({assignedBatches.length}):
                    </span>{' '}
                    {assignedBatches.length > 0
                      ? assignedBatches.map((b) => b.name).join(', ')
                      : 'No batch assigned yet'}
                  </p>
                  <p className="tabular-nums">
                    <span className="font-medium text-[#202B25] dark:text-[#EDF3EF]">
                      Assigned students:
                    </span>{' '}
                    {assignedStudentsCount} student{assignedStudentsCount === 1 ? '' : 's'} across
                    assigned batches
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5">
                    <div className="inline-flex items-center gap-1.5 rounded-lg bg-[#FAFBF9] dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-2.5 py-1">
                      <KeyRound className="h-3.5 w-3.5 text-[#26734D] dark:text-[#63C794]" />
                      <span className="text-[11px] text-[#55655C] dark:text-[#9EB0A6]">Invite:</span>
                      <span className="font-mono text-xs font-semibold text-[#202B25] dark:text-[#EDF3EF]">
                        {teacher.inviteCode || 'TCH-INVITE'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyInvite(teacher)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#26734D] dark:text-[#63C794] hover:underline"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Copy invite
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E7E4] dark:border-[#25342C] pt-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setViewingTeacherStudents(teacher)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#ECF5F0] dark:bg-[#1B2721] px-3 py-1.5 text-xs font-semibold text-[#1E5C3D] dark:text-[#63C794] hover:bg-[#DCEEE3] min-h-[36px]"
                    >
                      <Users className="h-3.5 w-3.5" />
                      View students ({assignedStudentsCount})
                    </button>
                    <button
                      type="button"
                      onClick={() => setTogglingTeacher(teacher)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E7E4] dark:border-[#25342C] px-3 py-1.5 text-xs font-medium text-[#55655C] dark:text-[#9EB0A6] hover:text-[#202B25] dark:hover:text-[#EDF3EF] min-h-[36px]"
                    >
                      <Power className="h-3.5 w-3.5" />
                      {teacher.status === 'active' ? 'Deactivate' : 'Activate'}
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(teacher);
                        setModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E7E4] dark:border-[#25342C] px-3 py-1.5 text-xs font-medium text-[#202B25] dark:text-[#EDF3EF] hover:border-[#26734D] min-h-[36px]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit &amp; Batches
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(teacher)}
                      aria-label={`Remove ${teacher.fullName}`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E7E4] dark:border-[#25342C] px-2.5 py-1.5 text-xs font-medium text-[#C4332B] hover:bg-red-50 dark:hover:bg-red-950/40 min-h-[36px]"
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

      {/* Assigned Students Modal for a Teacher */}
      <Modal
        open={Boolean(viewingTeacherStudents)}
        onClose={() => setViewingTeacherStudents(null)}
        title={
          viewingTeacherStudents
            ? `Assigned students — ${viewingTeacherStudents.fullName}`
            : 'Assigned students'
        }
        subtitle={
          assignedBatchesForModal.length > 0
            ? `Batches: ${assignedBatchesForModal.map((b) => b.name).join(', ')}`
            : 'No batches assigned to this teacher yet.'
        }
        maxWidthClass="max-w-2xl"
      >
        <div className="space-y-4">
          {assignedStudentsForModal.length === 0 ? (
            <div className="rounded-xl bg-[#FAFBF9] dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] p-6 text-center space-y-2">
              <GraduationCap className="h-8 w-8 text-[#55655C] mx-auto" />
              <p className="text-sm font-medium text-[#202B25] dark:text-[#EDF3EF]">
                No students assigned yet
              </p>
              <p className="text-xs text-[#55655C] dark:text-[#9EB0A6]">
                Assign one or more batches to {viewingTeacherStudents?.fullName} to view their
                enrolled students here.
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-[#E2E7E4] dark:border-[#25342C] divide-y divide-[#E2E7E4] dark:divide-[#25342C] max-h-96 overflow-y-auto">
              {assignedStudentsForModal.map((stu) => (
                <div
                  key={stu.id}
                  className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm hover:bg-[#FAFBF9] dark:hover:bg-[#1B2721]"
                >
                  <div>
                    <p className="font-semibold text-[#202B25] dark:text-[#EDF3EF]">
                      {stu.fullName}{' '}
                      <span className="font-mono text-xs font-normal text-[#55655C] dark:text-[#9EB0A6]">
                        ({stu.rollNumber})
                      </span>
                    </p>
                    <p className="text-xs text-[#55655C] dark:text-[#9EB0A6]">
                      {stu.batchName} · Parent: {stu.parentName} ({stu.parentPhone})
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <StatusText status={stu.status} />
                    <button
                      type="button"
                      onClick={() => {
                        setViewingTeacherStudents(null);
                        setViewingStudentProfile(stu);
                      }}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#E2E7E4] dark:border-[#25342C] px-2.5 py-1.5 text-xs font-medium text-[#202B25] dark:text-[#EDF3EF] hover:border-[#26734D]"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Profile
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setViewingTeacherStudents(null)}
              className="rounded-xl border border-[#E2E7E4] dark:border-[#25342C] px-4 py-2 text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] min-h-[40px]"
            >
              Close
            </button>
          </div>
        </div>
      </Modal>

      <TeacherFormModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        editingTeacher={editing}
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

      <StudentFormModal
        open={Boolean(editingStudent)}
        onClose={() => setEditingStudent(null)}
        editingStudent={editingStudent}
      />

      <StudentTransferModal
        open={Boolean(transferringStudent)}
        onClose={() => setTransferringStudent(null)}
        student={transferringStudent}
      />

      <ConfirmDialog
        open={Boolean(togglingTeacher)}
        onClose={() => setTogglingTeacher(null)}
        onConfirm={handleConfirmToggleStatus}
        loading={toggleLoading}
        title={
          togglingTeacher?.status === 'active'
            ? `Deactivate ${togglingTeacher?.fullName}?`
            : `Activate ${togglingTeacher?.fullName}?`
        }
        description={
          togglingTeacher?.status === 'active'
            ? `${togglingTeacher.fullName} will be marked inactive and paused from daily attendance reminders until reactivated.`
            : `${togglingTeacher?.fullName} will be marked active again.`
        }
        confirmLabel={
          togglingTeacher?.status === 'active' ? 'Deactivate teacher' : 'Activate teacher'
        }
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleConfirmDelete}
        loading={deleteLoading}
        title="Remove teacher?"
        description={`Are you sure you want to remove ${deleting?.fullName} from your staff list?`}
        confirmLabel="Remove teacher"
      />
    </div>
  );
}
