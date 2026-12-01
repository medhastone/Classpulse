'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  Calendar,
  Eye,
  FileSpreadsheet,
  GraduationCap,
  Pencil,
  Phone,
  Plus,
  Power,
  Trash2,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { SearchFilterBar } from '@/components/ui/SearchFilterBar';
import { StatusText } from '@/components/ui/StatusText';
import { EmptyState } from '@/components/ui/EmptyState';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { StudentFormModal } from '@/components/forms/StudentFormModal';
import { StudentProfileModal } from '@/components/modals/StudentProfileModal';
import { StudentTransferModal } from '@/components/modals/StudentTransferModal';
import { StudentCsvImportModal } from '@/components/modals/StudentCsvImportModal';
import type { Student } from '@/lib/types';
import { formatReadableDate, normalizePhoneDigits } from '@/lib/validation';

export function OwnerStudentsView() {
  const { students, batches, deleteStudent, toggleStudentStatus } = useApp();

  const [search, setSearch] = useState('');
  const [batchFilter, setBatchFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Student | null>(null);
  const [viewingProfile, setViewingProfile] = useState<Student | null>(null);
  const [transferring, setTransferring] = useState<Student | null>(null);
  const [csvImportOpen, setCsvImportOpen] = useState(false);

  const [togglingStatus, setTogglingStatus] = useState<Student | null>(null);
  const [toggleLoading, setToggleLoading] = useState(false);

  const [deleting, setDeleting] = useState<Student | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const qDigits = normalizePhoneDigits(q);
    return students.filter((s) => {
      if (batchFilter !== 'all' && s.batchId !== batchFilter) return false;
      if (statusFilter !== 'all' && s.status !== statusFilter) return false;
      if (!q) return true;
      const phoneDigits = normalizePhoneDigits(s.parentPhone);
      const secDigits = normalizePhoneDigits(s.secondaryGuardianPhone || '');
      const phoneMatches =
        qDigits.length >= 3 && (phoneDigits.includes(qDigits) || secDigits.includes(qDigits));

      return (
        s.fullName.toLowerCase().includes(q) ||
        s.rollNumber.toLowerCase().includes(q) ||
        s.parentName.toLowerCase().includes(q) ||
        s.parentPhone.toLowerCase().includes(q) ||
        (s.secondaryGuardianName || '').toLowerCase().includes(q) ||
        s.batchName.toLowerCase().includes(q) ||
        phoneMatches
      );
    });
  }, [students, search, batchFilter, statusFilter]);

  const handleConfirmDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    await deleteStudent(deleting.id);
    setDeleteLoading(false);
    setDeleting(null);
  };

  const handleConfirmToggleStatus = async () => {
    if (!togglingStatus) return;
    setToggleLoading(true);
    await toggleStudentStatus(togglingStatus.id);
    setToggleLoading(false);
    setTogglingStatus(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#202B25] dark:text-[#EDF3EF]">
            Students
          </h2>
          <p className="mt-0.5 text-sm text-[#55655C] dark:text-[#9EB0A6] tabular-nums">
            {students.length} enrolled across {batches.length} batches · Search by student name,
            Student ID, or parent mobile
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setCsvImportOpen(true)}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E2E7E4] dark:border-[#25342C] bg-white dark:bg-[#17211C] px-4 py-2.5 text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] hover:border-[#26734D] hover:text-[#26734D] transition-colors min-h-[44px] whitespace-nowrap"
          >
            <FileSpreadsheet className="h-4 w-4 text-[#26734D] dark:text-[#63C794]" />
            Import CSV
          </button>
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#26734D] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1E5C3D] transition-colors min-h-[44px] whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            Add student
          </button>
        </div>
      </div>

      <SearchFilterBar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by student name, mobile number, Student ID, or parent..."
        filters={[
          { value: 'all', label: 'All' },
          { value: 'active', label: 'Active' },
          { value: 'inactive', label: 'Inactive' },
        ]}
        activeFilter={statusFilter}
        onFilterChange={setStatusFilter}
        rightSlot={
          <select
            aria-label="Filter by batch"
            value={batchFilter}
            onChange={(e) => setBatchFilter(e.target.value)}
            className="rounded-xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[44px]"
          >
            <option value="all">All batches</option>
            {batches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        }
      />

      {filtered.length === 0 ? (
        <EmptyState
          icon={GraduationCap}
          title={students.length === 0 ? 'No students added yet' : 'No matching students found'}
          description={
            students.length === 0
              ? 'Add your first student or import a CSV sheet and link parent mobile numbers so attendance updates work automatically.'
              : 'Try clearing your search or switching the batch filter.'
          }
          actionLabel={students.length === 0 ? 'Add first student' : 'Clear filters'}
          onAction={() => {
            if (students.length === 0) {
              setEditing(null);
              setModalOpen(true);
            } else {
              setSearch('');
              setBatchFilter('all');
              setStatusFilter('all');
            }
          }}
        />
      ) : (
        <>
          {/* Desktop View: Simple Table */}
          <div className="hidden md:block rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E2E7E4] dark:border-[#25342C] text-xs font-medium text-[#55655C] dark:text-[#9EB0A6]">
                    <th className="px-5 py-3.5">Student &amp; ID</th>
                    <th className="px-5 py-3.5">Class &amp; batch</th>
                    <th className="px-5 py-3.5">Parent &amp; mobile</th>
                    <th className="px-5 py-3.5">Admission</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E7E4] dark:divide-[#25342C] text-sm">
                  {filtered.map((student) => (
                    <tr
                      key={student.id}
                      className="hover:bg-[#FAFBF9] dark:hover:bg-[#1B2721] transition-colors"
                    >
                      <td className="px-5 py-4">
                        <button
                          type="button"
                          onClick={() => setViewingProfile(student)}
                          className="text-left group"
                        >
                          <p className="font-semibold text-[#202B25] dark:text-[#EDF3EF] group-hover:text-[#26734D] dark:group-hover:text-[#63C794] transition-colors">
                            {student.fullName}
                          </p>
                          <p className="font-mono text-xs text-[#55655C] dark:text-[#9EB0A6] tabular-nums">
                            ID: {student.rollNumber}
                          </p>
                        </button>
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-medium text-[#202B25] dark:text-[#EDF3EF]">
                          {student.batchName}
                        </p>
                        <p className="text-xs text-[#55655C] dark:text-[#9EB0A6]">
                          {student.classLevel}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-[#202B25] dark:text-[#EDF3EF]">{student.parentName}</p>
                        <a
                          href={`tel:${student.parentPhone.replace(/\s+/g, '')}`}
                          className="inline-flex items-center gap-1 text-xs text-[#26734D] dark:text-[#63C794] hover:underline tabular-nums"
                        >
                          <Phone className="h-3 w-3" />
                          {student.parentPhone}
                        </a>
                        {student.secondaryGuardianName && (
                          <p className="text-[11px] text-[#55655C] dark:text-[#9EB0A6] mt-0.5">
                            2nd: {student.secondaryGuardianName}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-4 text-xs text-[#55655C] dark:text-[#9EB0A6] tabular-nums">
                        {student.admissionDate
                          ? formatReadableDate(student.admissionDate)
                          : '10 Jun 2026'}
                      </td>
                      <td className="px-5 py-4">
                        <StatusText status={student.status} />
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setViewingProfile(student)}
                            title="View profile & attendance history"
                            className="inline-flex items-center gap-1 rounded-xl border border-[#E2E7E4] dark:border-[#25342C] px-2.5 py-1.5 text-xs font-medium text-[#202B25] dark:text-[#EDF3EF] hover:border-[#26734D] hover:text-[#26734D] transition-colors"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Profile
                          </button>
                          <button
                            type="button"
                            onClick={() => setTransferring(student)}
                            title={`Transfer ${student.fullName} to another batch`}
                            aria-label={`Transfer ${student.fullName}`}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#55655C] hover:bg-[#ECF5F0] hover:text-[#26734D] dark:hover:bg-[#24342B] transition-colors"
                          >
                            <ArrowRightLeft className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditing(student);
                              setModalOpen(true);
                            }}
                            title={`Edit ${student.fullName}`}
                            aria-label={`Edit ${student.fullName}`}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#55655C] hover:bg-[#ECF5F0] hover:text-[#26734D] dark:hover:bg-[#24342B] transition-colors"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setTogglingStatus(student)}
                            title={
                              student.status === 'active'
                                ? `Deactivate ${student.fullName}`
                                : `Activate ${student.fullName}`
                            }
                            aria-label={
                              student.status === 'active'
                                ? `Deactivate ${student.fullName}`
                                : `Activate ${student.fullName}`
                            }
                            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#55655C] hover:bg-amber-50 hover:text-[#B86E00] dark:hover:bg-amber-950/40 transition-colors"
                          >
                            <Power className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleting(student)}
                            title={`Remove ${student.fullName}`}
                            aria-label={`Delete ${student.fullName}`}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#55655C] hover:bg-red-50 hover:text-[#C4332B] dark:hover:bg-red-950/40 transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile View: Student Cards */}
          <div className="md:hidden space-y-3">
            {filtered.map((student) => (
              <div
                key={student.id}
                className="rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <button
                      type="button"
                      onClick={() => setViewingProfile(student)}
                      className="text-left"
                    >
                      <h3 className="text-base font-semibold text-[#202B25] dark:text-[#EDF3EF]">
                        {student.fullName}
                      </h3>
                    </button>
                    <p className="mt-0.5 font-mono text-xs text-[#55655C] dark:text-[#9EB0A6] tabular-nums">
                      ID: {student.rollNumber} · {student.classLevel}
                    </p>
                  </div>
                  <StatusText status={student.status} />
                </div>

                <div className="space-y-1.5 text-xs text-[#55655C] dark:text-[#9EB0A6]">
                  <p>
                    <span className="font-medium text-[#202B25] dark:text-[#EDF3EF]">Batch:</span>{' '}
                    {student.batchName}
                  </p>
                  <p className="flex flex-wrap items-center gap-1.5">
                    <span className="font-medium text-[#202B25] dark:text-[#EDF3EF]">Parent:</span>{' '}
                    <span>{student.parentName}</span> ·
                    <a
                      href={`tel:${student.parentPhone.replace(/\s+/g, '')}`}
                      className="inline-flex items-center gap-1 font-medium text-[#26734D] dark:text-[#63C794] hover:underline tabular-nums"
                    >
                      <Phone className="h-3 w-3" />
                      {student.parentPhone}
                    </a>
                  </p>
                  {student.secondaryGuardianName && (
                    <p>
                      <span className="font-medium text-[#202B25] dark:text-[#EDF3EF]">
                        2nd Guardian:
                      </span>{' '}
                      {student.secondaryGuardianName}
                    </p>
                  )}
                  <p className="flex items-center gap-1 tabular-nums">
                    <Calendar className="h-3.5 w-3.5 text-[#55655C]" />
                    Admitted:{' '}
                    {student.admissionDate
                      ? formatReadableDate(student.admissionDate)
                      : '10 Jun 2026'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E7E4] dark:border-[#25342C] pt-3">
                  <button
                    type="button"
                    onClick={() => setViewingProfile(student)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#ECF5F0] dark:bg-[#1B2721] px-3 py-1.5 text-xs font-semibold text-[#1E5C3D] dark:text-[#63C794] min-h-[36px]"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Profile &amp; History
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setTransferring(student)}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#E2E7E4] dark:border-[#25342C] px-2.5 py-1.5 text-xs font-medium text-[#202B25] dark:text-[#EDF3EF] min-h-[36px]"
                    >
                      <ArrowRightLeft className="h-3.5 w-3.5" />
                      Transfer
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(student);
                        setModalOpen(true);
                      }}
                      aria-label={`Edit ${student.fullName}`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E2E7E4] dark:border-[#25342C] text-[#55655C]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setTogglingStatus(student)}
                      aria-label={`Deactivate or activate ${student.fullName}`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E2E7E4] dark:border-[#25342C] text-[#55655C]"
                    >
                      <Power className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(student)}
                      aria-label={`Remove ${student.fullName}`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E2E7E4] dark:border-[#25342C] text-[#C4332B]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <StudentFormModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        editingStudent={editing}
      />

      <StudentProfileModal
        open={Boolean(viewingProfile)}
        onClose={() => setViewingProfile(null)}
        student={viewingProfile}
        onEdit={(stu) => {
          setEditing(stu);
          setModalOpen(true);
        }}
        onTransfer={(stu) => setTransferring(stu)}
        onToggleStatus={(stu) => setTogglingStatus(stu)}
      />

      <StudentTransferModal
        open={Boolean(transferring)}
        onClose={() => setTransferring(null)}
        student={transferring}
      />

      <StudentCsvImportModal open={csvImportOpen} onClose={() => setCsvImportOpen(false)} />

      <ConfirmDialog
        open={Boolean(togglingStatus)}
        onClose={() => setTogglingStatus(null)}
        onConfirm={handleConfirmToggleStatus}
        loading={toggleLoading}
        title={
          togglingStatus?.status === 'active'
            ? `Deactivate ${togglingStatus?.fullName}?`
            : `Activate ${togglingStatus?.fullName}?`
        }
        description={
          togglingStatus?.status === 'active'
            ? `${togglingStatus.fullName} will be marked inactive and hidden from daily attendance sheets until reactivated. Past attendance history is preserved.`
            : `${togglingStatus?.fullName} will return to active attendance sheets for ${togglingStatus?.batchName}.`
        }
        confirmLabel={togglingStatus?.status === 'active' ? 'Deactivate student' : 'Activate student'}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleConfirmDelete}
        loading={deleteLoading}
        title="Remove student?"
        description={`Are you sure you want to remove ${deleting?.fullName}? Past attendance history will stay archived, but the student will no longer appear in active batches.`}
        confirmLabel="Remove student"
      />
    </div>
  );
}
