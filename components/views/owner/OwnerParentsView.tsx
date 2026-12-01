'use client';

import React, { useMemo, useState } from 'react';
import {
  Bell,
  Copy,
  GraduationCap,
  KeyRound,
  Pencil,
  Phone,
  Plus,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { SearchFilterBar } from '@/components/ui/SearchFilterBar';
import { EmptyState } from '@/components/ui/EmptyState';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { ParentFormModal } from '@/components/forms/ParentFormModal';
import { NotificationFormModal } from '@/components/forms/NotificationFormModal';
import { StudentProfileModal } from '@/components/modals/StudentProfileModal';
import { StudentFormModal } from '@/components/forms/StudentFormModal';
import { StudentTransferModal } from '@/components/modals/StudentTransferModal';
import type { ParentRecord, Student } from '@/lib/types';
import { normalizePhoneDigits } from '@/lib/validation';

export function OwnerParentsView() {
  const { institute, parents, students, deleteParent, toggleStudentStatus, addToast } = useApp();

  const [search, setSearch] = useState('');
  const [channelFilter, setChannelFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ParentRecord | null>(null);
  const [deleting, setDeleting] = useState<ParentRecord | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [notifyParentId, setNotifyParentId] = useState<string | null>(null);

  const [viewingStudent, setViewingStudent] = useState<Student | null>(null);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [transferringStudent, setTransferringStudent] = useState<Student | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const qDigits = normalizePhoneDigits(q);
    return parents.filter((p) => {
      if (channelFilter !== 'all' && p.preferredChannel !== channelFilter) return false;
      if (!q) return true;
      const linkedChildren = students.filter((s) => s.parentId === p.id);
      const pDigits = normalizePhoneDigits(p.phone);
      const secDigits = normalizePhoneDigits(p.secondaryGuardianPhone || '');
      const phoneMatch =
        qDigits.length >= 3 && (pDigits.includes(qDigits) || secDigits.includes(qDigits));

      return (
        p.fullName.toLowerCase().includes(q) ||
        p.phone.toLowerCase().includes(q) ||
        (p.secondaryGuardianName || '').toLowerCase().includes(q) ||
        (p.inviteCode || '').toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        linkedChildren.some((c) => c.fullName.toLowerCase().includes(q)) ||
        phoneMatch
      );
    });
  }, [parents, students, search, channelFilter]);

  const handleConfirmDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    await deleteParent(deleting.id);
    setDeleteLoading(false);
    setDeleting(null);
  };

  const handleCopyInvite = (parent: ParentRecord) => {
    const code = parent.inviteCode || 'PAR-INVITE';
    const text = `Join ${institute?.name || 'our coaching'} on ClassPulse as a Parent.\nInvite Code: ${code}\nRegistered Mobile: ${parent.phone}`;
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    addToast('success', 'Parent invite copied', `Code ${code} copied to share with ${parent.fullName}.`);
  };

  const channelLabel = (ch: ParentRecord['preferredChannel']) =>
    ch === 'whatsapp' ? 'WhatsApp' : ch === 'sms' ? 'SMS' : 'App alert';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#202B25] dark:text-[#EDF3EF]">
            Parents
          </h2>
          <p className="mt-0.5 text-sm text-[#55655C] dark:text-[#9EB0A6] tabular-nums">
            {parents.length} parent &amp; guardian accounts · Link multiple children, add second
            guardians, and manage alerts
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
          Add parent or guardian
        </button>
      </div>

      <SearchFilterBar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search parent name, mobile number, child name, or invite code..."
        filters={[
          { value: 'all', label: 'All channels' },
          { value: 'whatsapp', label: 'WhatsApp' },
          { value: 'sms', label: 'SMS' },
          { value: 'app', label: 'App alert' },
        ]}
        activeFilter={channelFilter}
        onFilterChange={setChannelFilter}
      />

      {filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title={parents.length === 0 ? 'No parents added yet' : 'No matching parents found'}
          description={
            parents.length === 0
              ? 'Add parent contacts to keep families updated when their children arrive, are late, or miss class.'
              : 'Try a different name, mobile number, or channel filter.'
          }
          actionLabel={parents.length === 0 ? 'Add first parent' : 'Clear filters'}
          onAction={() => {
            if (parents.length === 0) {
              setEditing(null);
              setModalOpen(true);
            } else {
              setSearch('');
              setChannelFilter('all');
            }
          }}
        />
      ) : (
        <div className="rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] divide-y divide-[#E2E7E4] dark:divide-[#25342C]">
          {filtered.map((parent) => {
            const linkedChildren = students.filter((s) => s.parentId === parent.id);
            return (
              <div
                key={parent.id}
                className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 px-5 py-4 hover:bg-[#FAFBF9] dark:hover:bg-[#1B2721] transition-colors"
              >
                <div className="min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-[#202B25] dark:text-[#EDF3EF]">
                      {parent.fullName}{' '}
                      <span className="font-normal text-[#55655C] dark:text-[#9EB0A6]">
                        · {parent.relation}
                      </span>
                    </p>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-[#FAFBF9] dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#202B25] dark:text-[#EDF3EF]">
                      <KeyRound className="h-3 w-3 text-[#26734D] dark:text-[#63C794]" />
                      {parent.inviteCode || 'PAR-INVITE'}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyInvite(parent)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#26734D] dark:text-[#63C794] hover:underline"
                    >
                      <Copy className="h-3 w-3" />
                      Copy invite
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#55655C] dark:text-[#9EB0A6]">
                    <a
                      href={`tel:${parent.phone.replace(/\s+/g, '')}`}
                      className="inline-flex items-center gap-1 font-medium text-[#26734D] dark:text-[#63C794] hover:underline tabular-nums"
                    >
                      <Phone className="h-3 w-3" />
                      {parent.phone}
                    </a>
                    {parent.email && <span>· {parent.email}</span>}
                    <span>· Alert preference: {channelLabel(parent.preferredChannel)}</span>
                  </div>

                  {parent.secondaryGuardianName && (
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#55655C] dark:text-[#9EB0A6]">
                      <span className="inline-flex items-center gap-1 font-medium text-[#202B25] dark:text-[#EDF3EF]">
                        <ShieldCheck className="h-3.5 w-3.5 text-[#26734D] dark:text-[#63C794]" />
                        2nd authorized guardian:
                      </span>
                      <span>
                        {parent.secondaryGuardianName}
                        {parent.secondaryGuardianRelation
                          ? ` (${parent.secondaryGuardianRelation})`
                          : ''}
                      </span>
                      {parent.secondaryGuardianPhone && (
                        <a
                          href={`tel:${parent.secondaryGuardianPhone.replace(/\s+/g, '')}`}
                          className="inline-flex items-center gap-1 text-[#26734D] dark:text-[#63C794] hover:underline tabular-nums"
                        >
                          <Phone className="h-3 w-3" />
                          {parent.secondaryGuardianPhone}
                        </a>
                      )}
                    </div>
                  )}

                  {/* Linked Students */}
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <span className="text-xs font-medium text-[#202B25] dark:text-[#EDF3EF]">
                      Linked students ({linkedChildren.length}):
                    </span>
                    {linkedChildren.length > 0 ? (
                      linkedChildren.map((child) => (
                        <button
                          key={child.id}
                          type="button"
                          onClick={() => setViewingStudent(child)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#ECF5F0] dark:bg-[#1B2721] border border-[#CBE3D6] dark:border-[#25342C] px-2.5 py-1 text-xs font-medium text-[#1E5C3D] dark:text-[#63C794] hover:bg-[#DCEEE3] transition-colors"
                        >
                          <GraduationCap className="h-3.5 w-3.5" />
                          <span>
                            {child.fullName} ({child.rollNumber} · {child.batchName})
                          </span>
                        </button>
                      ))
                    ) : (
                      <span className="text-xs text-[#55655C] dark:text-[#9EB0A6]">
                        No student linked yet — click Edit to link children
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setNotifyParentId(parent.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E7E4] dark:border-[#25342C] px-3 py-2 text-xs font-medium text-[#202B25] dark:text-[#EDF3EF] hover:border-[#26734D] hover:text-[#26734D] min-h-[38px] whitespace-nowrap"
                  >
                    <Bell className="h-3.5 w-3.5" />
                    Message
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(parent);
                      setModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E7E4] dark:border-[#25342C] px-3 py-2 text-xs font-medium text-[#202B25] dark:text-[#EDF3EF] hover:border-[#26734D] min-h-[38px] whitespace-nowrap"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit &amp; Link
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleting(parent)}
                    aria-label={`Delete ${parent.fullName}`}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#55655C] hover:bg-red-50 hover:text-[#C4332B] dark:hover:bg-red-950/40"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ParentFormModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        editingParent={editing}
      />

      <NotificationFormModal
        open={Boolean(notifyParentId)}
        onClose={() => setNotifyParentId(null)}
        defaultParentId={notifyParentId || undefined}
      />

      <StudentProfileModal
        open={Boolean(viewingStudent)}
        onClose={() => setViewingStudent(null)}
        student={viewingStudent}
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
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleConfirmDelete}
        loading={deleteLoading}
        title="Remove parent record?"
        description={`Are you sure you want to remove ${deleting?.fullName} from the parents directory?`}
        confirmLabel="Remove parent"
      />
    </div>
  );
}
