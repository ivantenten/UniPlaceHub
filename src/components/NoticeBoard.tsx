import React, { useState } from 'react';
import { useAppContext } from '../store/AppContext';
import { Bell, Plus, X, Megaphone, AlertTriangle, Info } from 'lucide-react';
import { formatTimestamp } from '../lib/utils';

const PRIORITY_STYLES: Record<string, string> = {
  HIGH: 'bg-red-50 text-red-700 border-red-200',
  MEDIUM: 'bg-amber-50 text-amber-700 border-amber-200',
  LOW: 'bg-stone-100 text-stone-600 border-stone-200',
};

const PRIORITY_ICON: Record<string, React.ReactNode> = {
  HIGH: <AlertTriangle size={13} />,
  MEDIUM: <Megaphone size={13} />,
  LOW: <Info size={13} />,
};

export const NoticeBoard: React.FC = () => {
  const { notices, currentUser, addNotice } = useAppContext();
  const isStaff = currentUser && ['MASTER_ADMIN', 'INSTITUTION_ADMIN', 'PLACEMENT', 'FACULTY'].includes(currentUser.role);
  const [composing, setComposing] = useState(false);
  const [form, setForm] = useState({ title: '', content: '', priority: 'LOW' as 'LOW' | 'MEDIUM' | 'HIGH', postAsGlobal: false });
  const [saving, setSaving] = useState(false);

  const sorted = [...notices].sort((a, b) => {
    const at = (a.createdAt as any)?.toMillis ? (a.createdAt as any).toMillis() : 0;
    const bt = (b.createdAt as any)?.toMillis ? (b.createdAt as any).toMillis() : 0;
    return bt - at;
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.content.trim()) return;
    setSaving(true);
    try {
      await addNotice(form);
      setForm({ title: '', content: '', priority: 'LOW', postAsGlobal: false });
      setComposing(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-serif font-semibold text-stone-900">Notice Board</h2>
          <p className="text-sm text-stone-500 mt-1">Announcements from your placement office and faculty.</p>
        </div>
        {isStaff && !composing && (
          <button onClick={() => setComposing(true)} className="bg-brand-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-brand-800 transition-colors flex items-center gap-2 shadow-sm">
            <Plus size={16} /> Post Notice
          </button>
        )}
      </div>

      {composing && (
        <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-stone-200 shadow-sm p-6 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-semibold text-stone-900">New notice</h3>
            <button type="button" onClick={() => setComposing(false)} className="text-stone-400 hover:text-stone-600"><X size={18} /></button>
          </div>
          <input
            required type="text" placeholder="Title" value={form.title}
            onChange={e => setForm({ ...form, title: e.target.value })}
            className="w-full border border-stone-200 rounded-lg p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
          />
          <textarea
            required rows={4} placeholder="What do people need to know?" value={form.content}
            onChange={e => setForm({ ...form, content: e.target.value })}
            className="w-full border border-stone-200 rounded-lg p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
          />
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex gap-2">
              {(['LOW', 'MEDIUM', 'HIGH'] as const).map(p => (
                <button
                  key={p} type="button" onClick={() => setForm({ ...form, priority: p })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${form.priority === p ? PRIORITY_STYLES[p] : 'border-stone-200 text-stone-400 hover:text-stone-600'}`}
                >
                  {p}
                </button>
              ))}
            </div>
            {currentUser?.role === 'MASTER_ADMIN' && (
              <label className="flex items-center gap-2 text-xs font-medium text-stone-600">
                <input type="checkbox" checked={form.postAsGlobal} onChange={e => setForm({ ...form, postAsGlobal: e.target.checked })} />
                Post to every institution
              </label>
            )}
          </div>
          <div className="flex justify-end gap-3 pt-2 border-t border-stone-100">
            <button type="button" onClick={() => setComposing(false)} className="px-4 py-2 text-sm font-medium text-stone-600 hover:bg-stone-100 rounded-lg transition-colors">Cancel</button>
            <button disabled={saving} type="submit" className="px-5 py-2 text-sm font-medium text-white bg-brand-700 hover:bg-brand-800 rounded-lg transition-colors disabled:opacity-50">
              {saving ? 'Posting…' : 'Post Notice'}
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {sorted.map(n => (
          <div key={n.id} className="bg-white rounded-2xl border border-stone-200 shadow-sm p-5">
            <div className="flex justify-between items-start gap-4 mb-2">
              <h3 className="font-semibold text-stone-900">{n.title}</h3>
              <span className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wide border ${PRIORITY_STYLES[n.priority]}`}>
                {PRIORITY_ICON[n.priority]} {n.priority}
              </span>
            </div>
            <p className="text-sm text-stone-600 leading-relaxed whitespace-pre-wrap">{n.content}</p>
            <p className="text-xs text-stone-400 mt-3">{n.postedByName} · {formatTimestamp(n.createdAt)}</p>
          </div>
        ))}
        {sorted.length === 0 && (
          <div className="bg-white border border-stone-200 rounded-2xl p-12 text-center shadow-sm">
            <Bell size={28} strokeWidth={1.5} className="mx-auto text-stone-300 mb-3" />
            <h3 className="text-base font-semibold text-stone-900 mb-1">No notices yet</h3>
            <p className="text-sm text-stone-500">{isStaff ? 'Post the first announcement for your students.' : 'Check back soon for updates.'}</p>
          </div>
        )}
      </div>
    </div>
  );
};
