'use client';

import React, { useMemo, useState } from 'react';
import { MessageCircle, Phone, Save, UserCheck } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import type { PreferredChannel } from '@/lib/types';

export function ParentProfileView() {
  const {
    parents,
    students,
    activeParentId,
    setActiveParentId,
    updateOwnParentProfile,
  } = useApp();

  const currentParent = useMemo(
    () => parents.find((p) => p.id === activeParentId) || parents[0] || null,
    [parents, activeParentId]
  );

  const [phone, setPhone] = useState(currentParent?.phone || '');
  const [preferredChannel, setPreferredChannel] = useState<PreferredChannel>(
    currentParent?.preferredChannel || 'whatsapp'
  );
  const [whatsappOptIn, setWhatsappOptIn] = useState<boolean>(
    currentParent ? currentParent.whatsappOptIn !== false : true
  );
  const [saving, setSaving] = useState(false);

  const handleParentChange = (id: string) => {
    setActiveParentId(id);
    const found = parents.find((p) => p.id === id);
    if (found) {
      setPhone(found.phone);
      setPreferredChannel(found.preferredChannel);
      setWhatsappOptIn(found.whatsappOptIn !== false);
    }
  };

  const myChildren = useMemo(() => {
    if (!currentParent) return [];
    return students.filter((s) => s.parentId === currentParent.id);
  }, [students, currentParent]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentParent) return;
    setSaving(true);
    await updateOwnParentProfile({
      parentId: currentParent.id,
      phone,
      preferredChannel,
      whatsappOptIn,
    });
    setSaving(false);
  };

  if (!currentParent) return null;

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#26734D] dark:text-emerald-400">
            Parent Area
          </p>
          <h1 className="text-2xl font-bold text-[#202B25] dark:text-white mt-0.5">
            Parent Profile & Notification Consent
          </h1>
          <p className="text-sm text-[#57685E] dark:text-slate-400">
            Keep your phone number, preferred alert channel, and WhatsApp consent up to date.
          </p>
        </div>

        {parents.length > 1 && (
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-[#57685E] dark:text-slate-400">
              Switch parent:
            </label>
            <select
              value={currentParent.id}
              onChange={(e) => handleParentChange(e.target.value)}
              className="px-3.5 py-2 rounded-lg border border-[#E2E8E4] dark:border-slate-800 bg-white dark:bg-slate-900 text-sm font-medium text-[#202B25] dark:text-white"
            >
              {parents.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.fullName}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-slate-900 rounded-xl border border-[#E2E8E4] dark:border-slate-800 p-6 space-y-5"
      >
        <div className="flex items-center gap-3 pb-4 border-b border-[#E2E8E4] dark:border-slate-800">
          <div className="w-12 h-12 rounded-xl bg-[#26734D]/10 text-[#26734D] dark:text-emerald-400 flex items-center justify-center font-bold text-base">
            {currentParent.fullName.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#202B25] dark:text-white">
              {currentParent.fullName}
            </h2>
            <p className="text-xs text-[#57685E] dark:text-slate-400">
              {currentParent.relation} · {currentParent.email || 'No email added'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#202B25] dark:text-slate-200 mb-1.5">
              Mobile Number for Alerts *
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-[#57685E] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full pl-10 pr-3.5 py-2.5 rounded-lg border border-[#E2E8E4] dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-[#202B25] dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#202B25] dark:text-slate-200 mb-1.5">
              Preferred Alert Channel
            </label>
            <select
              value={preferredChannel}
              onChange={(e) => setPreferredChannel(e.target.value as PreferredChannel)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8E4] dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-[#202B25] dark:text-white"
            >
              <option value="whatsapp">WhatsApp</option>
              <option value="sms">SMS Text Message</option>
              <option value="app">ClassPulse In-App & Push</option>
            </select>
          </div>
        </div>

        {/* WhatsApp Consent & Opt-Out Preference */}
        <div className="p-4 rounded-xl bg-[#F7F8F6] dark:bg-slate-950 border border-[#E2E8E4] dark:border-slate-800">
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={whatsappOptIn}
              onChange={(e) => setWhatsappOptIn(e.target.checked)}
              className="mt-1 w-4 h-4 rounded accent-[#26734D]"
            />
            <div>
              <p className="text-sm font-bold text-[#202B25] dark:text-white flex items-center gap-1.5">
                <MessageCircle className="w-4 h-4 text-[#26734D] dark:text-emerald-400" />
                I consent to receive attendance updates via WhatsApp
              </p>
              <p className="text-xs text-[#57685E] dark:text-slate-400 mt-0.5">
                You can opt out anytime by unchecking this box. When opted out, you will still receive all attendance notifications in the ClassPulse app.
              </p>
            </div>
          </label>
        </div>

        <div>
          <p className="text-xs font-semibold text-[#57685E] dark:text-slate-400 mb-2">
            Linked Children ({myChildren.length})
          </p>
          <div className="space-y-2">
            {myChildren.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between p-3 rounded-lg bg-[#F7F8F6] dark:bg-slate-950 border border-[#E2E8E4] dark:border-slate-800"
              >
                <div className="flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-[#26734D] dark:text-emerald-400" />
                  <span className="text-sm font-semibold text-[#202B25] dark:text-white">
                    {c.fullName}
                  </span>
                </div>
                <span className="text-xs text-[#57685E] dark:text-slate-400">
                  {c.batchName} ({c.rollNumber})
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end pt-3 border-t border-[#E2E8E4] dark:border-slate-800">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#26734D] hover:bg-[#1F5E3F] text-white text-sm font-semibold transition-colors"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Preferences'}
          </button>
        </div>
      </form>
    </div>
  );
}
