import React, { useState } from 'react';
import { useAppContext } from '../../store/AppContext';
import { Building2, Plus, X, Mail, CheckCircle2, Clock } from 'lucide-react';

export const Institutions: React.FC = () => {
  const { institutions, invites, createInstitution, inviteStaff, cancelInvite } = useAppContext();
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ name: '', domain: '' });
  const [inviteFor, setInviteFor] = useState<string | null>(null);
  const [inviteEmail, setInviteEmail] = useState('');
  const [saving, setSaving] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      await createInstitution(form.name.trim(), form.domain.trim());
      setForm({ name: '', domain: '' });
      setCreating(false);
    } finally {
      setSaving(false);
    }
  };

  const handleInvite = async (institutionId: string) => {
    if (!inviteEmail.trim()) return;
    setSaving(true);
    try {
      await inviteStaff(inviteEmail.trim(), 'INSTITUTION_ADMIN', institutionId);
      setInviteEmail('');
      setInviteFor(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-serif font-semibold text-stone-900">Institutions</h2>
          <p className="text-sm text-stone-500 mt-1">Onboard a new college, then invite its first Institution Admin.</p>
        </div>
        {!creating && (
          <button onClick={() => setCreating(true)} className="bg-brand-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-brand-800 transition-colors flex items-center gap-2 shadow-sm">
            <Plus size={16} /> New Institution
          </button>
        )}
      </div>

      {creating && (
        <form onSubmit={handleCreate} className="bg-white rounded-2xl border border-stone-200 shadow-sm p-6 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-semibold text-stone-900">Onboard institution</h3>
            <button type="button" onClick={() => setCreating(false)} className="text-stone-400 hover:text-stone-600"><X size={18} /></button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">Institution name *</label>
              <input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. NSHM Knowledge Campus" className="w-full border border-stone-200 rounded-lg p-2.5 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">Email domain</label>
              <input value={form.domain} onChange={e => setForm({ ...form, domain: e.target.value })} placeholder="e.g. nshm.edu.in" className="w-full border border-stone-200 rounded-lg p-2.5 text-sm" />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2 border-t border-stone-100">
            <button type="button" onClick={() => setCreating(false)} className="px-4 py-2 text-sm font-medium text-stone-600 hover:bg-stone-100 rounded-lg">Cancel</button>
            <button disabled={saving} type="submit" className="px-5 py-2 text-sm font-medium text-white bg-brand-700 hover:bg-brand-800 rounded-lg disabled:opacity-50">{saving ? 'Saving…' : 'Create institution'}</button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {institutions.map(inst => {
          const pending = invites.filter(i => i.institutionId === inst.id && i.status === 'pending');
          const admins = invites.filter(i => i.institutionId === inst.id && i.role === 'INSTITUTION_ADMIN');
          return (
            <div key={inst.id} className="bg-white rounded-2xl border border-stone-200 shadow-sm p-5">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center"><Building2 size={18} /></div>
                  <div>
                    <h3 className="font-semibold text-stone-900">{inst.name}</h3>
                    <p className="text-xs text-stone-500">{inst.domain || 'No domain set'}</p>
                  </div>
                </div>
                {admins.length === 0 && inviteFor !== inst.id && (
                  <button onClick={() => setInviteFor(inst.id)} className="text-sm font-medium text-brand-700 bg-brand-50 hover:bg-brand-100 px-3 py-1.5 rounded-lg border border-brand-100 flex items-center gap-1.5">
                    <Mail size={14} /> Invite Institution Admin
                  </button>
                )}
                {admins.length > 0 && (
                  <span className="text-sm font-medium text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-100 flex items-center gap-1.5">
                    <CheckCircle2 size={14} /> Admin invited
                  </span>
                )}
              </div>

              {inviteFor === inst.id && (
                <div className="mt-4 flex gap-2 border-t border-stone-100 pt-4">
                  <input
                    type="email" autoFocus value={inviteEmail} onChange={e => setInviteEmail(e.target.value)}
                    placeholder="admin@college.edu" className="flex-1 border border-stone-200 rounded-lg p-2.5 text-sm"
                  />
                  <button onClick={() => handleInvite(inst.id)} disabled={saving} className="px-4 py-2 text-sm font-medium text-white bg-brand-700 hover:bg-brand-800 rounded-lg disabled:opacity-50">Send</button>
                  <button onClick={() => { setInviteFor(null); setInviteEmail(''); }} className="px-3 py-2 text-sm text-stone-500 hover:bg-stone-100 rounded-lg">Cancel</button>
                </div>
              )}

              {pending.length > 0 && (
                <div className="mt-4 pt-4 border-t border-stone-100 flex flex-wrap gap-2">
                  {pending.map(p => (
                    <span key={p.id} className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 bg-amber-50 border border-amber-100 px-2.5 py-1 rounded-full">
                      <Clock size={11} /> {p.email} · {p.role.replace('_', ' ')}
                      <button onClick={() => cancelInvite(p.id)} className="ml-1 text-amber-500 hover:text-amber-800"><X size={11} /></button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          );
        })}
        {institutions.length === 0 && !creating && (
          <div className="bg-white border border-stone-200 rounded-2xl p-12 text-center shadow-sm">
            <Building2 size={28} strokeWidth={1.5} className="mx-auto text-stone-300 mb-3" />
            <h3 className="text-base font-semibold text-stone-900 mb-1">No institutions yet</h3>
            <p className="text-sm text-stone-500">Onboard your first college to get started.</p>
          </div>
        )}
      </div>
    </div>
  );
};
