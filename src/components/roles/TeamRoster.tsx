import React, { useMemo, useRef, useState } from 'react';
import { useAppContext } from '../../store/AppContext';
import { UserPlus, Upload, X, Clock, Users, Mail, ClipboardList, CheckCircle2, AlertTriangle, Plus } from 'lucide-react';
import { Role } from '../../types';

function parseRosterCsv(text: string): { email: string; rollNumber: string; name: string; department: string }[] {
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  if (lines.length === 0) return [];
  const header = lines[0].toLowerCase();
  const startIdx = header.includes('email') ? 1 : 0; // tolerate a missing header row
  const rows: { email: string; rollNumber: string; name: string; department: string }[] = [];
  for (let i = startIdx; i < lines.length; i++) {
    const cols = lines[i].split(',').map(c => c.trim());
    const [rollNumber = '', name = '', department = '', email = ''] = cols;
    if (email.includes('@')) rows.push({ rollNumber, name, department, email });
  }
  return rows;
}

type ScoreRow = { rollNumber: string; technical: number; communication: number; behavioral: number; certifications: number };

function parseScoresCsv(text: string): ScoreRow[] {
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  if (lines.length === 0) return [];
  const header = lines[0].toLowerCase();
  const startIdx = header.includes('roll') ? 1 : 0; // tolerate a missing header row
  const rows: ScoreRow[] = [];
  for (let i = startIdx; i < lines.length; i++) {
    const cols = lines[i].split(',').map(c => c.trim());
    const [rollNumber = '', technical = '0', communication = '0', behavioral = '0', certifications = '0'] = cols;
    if (rollNumber) rows.push({ rollNumber, technical: Number(technical) || 0, communication: Number(communication) || 0, behavioral: Number(behavioral) || 0, certifications: Number(certifications) || 0 });
  }
  return rows;
}

export const TeamRoster: React.FC = () => {
  const { currentUser, institutions, invites, roster, students, inviteStaff, importRoster, cancelInvite, cancelRosterEntry, bulkSyncScores } = useAppContext();
  const isMaster = currentUser?.role === 'MASTER_ADMIN';

  const [targetInstitutionId, setTargetInstitutionId] = useState(isMaster ? (institutions[0]?.id || '') : (currentUser?.institutionId || ''));
  const [staffForm, setStaffForm] = useState({ email: '', role: 'FACULTY' as Role });
  const [savingStaff, setSavingStaff] = useState(false);
  const [csvPreview, setCsvPreview] = useState<{ email: string; rollNumber: string; name: string; department: string }[]>([]);
  const [importing, setImporting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const [scoreRows, setScoreRows] = useState<ScoreRow[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<{ updated: number; notFound: string[]; duplicatesResolved: string[] } | null>(null);
  const scoreFileRef = useRef<HTMLInputElement>(null);

  const institutionId = isMaster ? targetInstitutionId : (currentUser?.institutionId || '');

  const scopedInvites = useMemo(() => invites.filter(i => i.institutionId === institutionId && i.role !== 'INSTITUTION_ADMIN'), [invites, institutionId]);
  const scopedRoster = useMemo(() => roster.filter(r => r.institutionId === institutionId), [roster, institutionId]);
  const scopedStudentByRoll = useMemo(() => {
    const m = new Map<string, string>(); // rollNumber (upper) -> student name
    students.filter(s => isMaster || s.institutionId === institutionId).forEach(s => m.set(s.rollNumber.trim().toUpperCase(), s.name));
    return m;
  }, [students, institutionId, isMaster]);

  // Which roll numbers appear more than once in the current grid - shown as a
  // "will be merged, using the last row" warning rather than silently dropped.
  const duplicateRolls = useMemo(() => {
    const counts = new Map<string, number>();
    scoreRows.forEach(r => {
      const key = r.rollNumber.trim().toUpperCase();
      if (key) counts.set(key, (counts.get(key) || 0) + 1);
    });
    return new Set(Array.from(counts.entries()).filter(([, c]) => c > 1).map(([k]) => k));
  }, [scoreRows]);

  const handleInviteStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffForm.email.trim() || !institutionId) return;
    setSavingStaff(true);
    try {
      await inviteStaff(staffForm.email.trim(), staffForm.role, institutionId);
      setStaffForm({ email: '', role: 'FACULTY' });
    } finally {
      setSavingStaff(false);
    }
  };

  const handleFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => setCsvPreview(parseRosterCsv(String(reader.result || '')));
    reader.readAsText(file);
  };

  const confirmImport = async () => {
    if (!institutionId || csvPreview.length === 0) return;
    setImporting(true);
    try {
      await importRoster(csvPreview, institutionId);
      setCsvPreview([]);
      if (fileRef.current) fileRef.current.value = '';
    } finally {
      setImporting(false);
    }
  };

  const handleScoresFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      setSyncResult(null);
      setScoreRows(prev => [...prev, ...parseScoresCsv(String(reader.result || ''))]);
    };
    reader.readAsText(file);
  };

  const addBlankScoreRow = () => {
    setSyncResult(null);
    setScoreRows(prev => [...prev, { rollNumber: '', technical: 0, communication: 0, behavioral: 0, certifications: 0 }]);
  };
  const updateScoreRow = (index: number, patch: Partial<ScoreRow>) => {
    setScoreRows(prev => prev.map((r, i) => i === index ? { ...r, ...patch } : r));
  };
  const removeScoreRow = (index: number) => setScoreRows(prev => prev.filter((_, i) => i !== index));

  const handleSyncScores = async () => {
    if (scoreRows.length === 0) return;
    setSyncing(true);
    try {
      const result = await bulkSyncScores(scoreRows);
      setSyncResult(result);
      setScoreRows([]);
    } finally {
      setSyncing(false);
    }
  };

  if (isMaster && institutions.length === 0) {
    return (
      <div className="max-w-3xl mx-auto bg-white border border-stone-200 rounded-2xl p-12 text-center shadow-sm">
        <Users size={28} strokeWidth={1.5} className="mx-auto text-stone-300 mb-3" />
        <h3 className="text-base font-semibold text-stone-900 mb-1">Create an institution first</h3>
        <p className="text-sm text-stone-500">Head to the Institutions tab to onboard a college before inviting staff or importing students.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      <div>
        <h2 className="text-2xl font-serif font-semibold text-stone-900">Team &amp; Roster</h2>
        <p className="text-sm text-stone-500 mt-1">Invite Faculty and Placement staff, and import your student roster.</p>
      </div>

      {isMaster && (
        <div className="bg-white rounded-2xl border border-stone-200 shadow-sm p-5 flex items-center gap-4">
          <label className="text-sm font-medium text-stone-700 shrink-0">Acting on behalf of</label>
          <select value={targetInstitutionId} onChange={e => setTargetInstitutionId(e.target.value)} className="flex-1 border border-stone-200 rounded-lg p-2.5 text-sm">
            {institutions.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
          </select>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Invite staff */}
        <div className="bg-white rounded-2xl border border-stone-200 shadow-sm p-6 space-y-4">
          <h3 className="font-semibold text-stone-900 flex items-center gap-2"><UserPlus size={18} className="text-brand-700" /> Invite staff</h3>
          <form onSubmit={handleInviteStaff} className="space-y-3">
            <input
              type="email" required placeholder="name@college.edu" value={staffForm.email}
              onChange={e => setStaffForm({ ...staffForm, email: e.target.value })}
              className="w-full border border-stone-200 rounded-lg p-2.5 text-sm"
            />
            <div className="flex gap-2">
              {(['FACULTY', 'PLACEMENT'] as Role[]).map(r => (
                <button
                  key={r} type="button" onClick={() => setStaffForm({ ...staffForm, role: r })}
                  className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium border transition-colors ${staffForm.role === r ? 'bg-brand-50 border-brand-200 text-brand-800' : 'border-stone-200 text-stone-500 hover:text-stone-700'}`}
                >
                  {r === 'FACULTY' ? 'Faculty' : 'Placement Team'}
                </button>
              ))}
            </div>
            <button disabled={savingStaff || !institutionId} type="submit" className="w-full bg-brand-700 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-brand-800 transition-colors disabled:opacity-50">
              {savingStaff ? 'Sending…' : 'Send invite'}
            </button>
          </form>

          {scopedInvites.length > 0 && (
            <div className="pt-3 border-t border-stone-100 space-y-2">
              {scopedInvites.map(inv => (
                <div key={inv.id} className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2 text-stone-700"><Mail size={13} className="text-stone-400" /> {inv.email}</span>
                  <span className="flex items-center gap-2">
                    <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${inv.status === 'pending' ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'}`}>
                      {inv.status === 'pending' ? 'Pending' : 'Active'} · {inv.role === 'FACULTY' ? 'Faculty' : 'Placement'}
                    </span>
                    {inv.status === 'pending' && <button onClick={() => cancelInvite(inv.id)} className="text-stone-400 hover:text-red-500"><X size={13} /></button>}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Import roster */}
        <div className="bg-white rounded-2xl border border-stone-200 shadow-sm p-6 space-y-4">
          <h3 className="font-semibold text-stone-900 flex items-center gap-2"><Upload size={18} className="text-brand-700" /> Import student roster</h3>
          <p className="text-xs text-stone-500">CSV columns: roll number, name, department, email. Students activate automatically the first time they sign in with that email.</p>
          <input ref={fileRef} type="file" accept=".csv,text/csv" onChange={e => e.target.files?.[0] && handleFile(e.target.files[0])} className="block w-full text-sm text-stone-600" />

          {csvPreview.length > 0 && (
            <div className="border border-stone-200 rounded-lg overflow-hidden">
              <div className="max-h-40 overflow-y-auto divide-y divide-stone-100">
                {csvPreview.slice(0, 8).map((r, i) => (
                  <div key={i} className="px-3 py-2 text-xs flex justify-between text-stone-600">
                    <span>{r.rollNumber} · {r.name}</span>
                    <span className="text-stone-400">{r.email}</span>
                  </div>
                ))}
              </div>
              <div className="bg-stone-50 px-3 py-2 text-xs text-stone-500 border-t border-stone-100">
                {csvPreview.length} row{csvPreview.length !== 1 ? 's' : ''} ready to import
              </div>
            </div>
          )}

          <button disabled={csvPreview.length === 0 || importing || !institutionId} onClick={confirmImport} className="w-full bg-brand-700 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-brand-800 transition-colors disabled:opacity-50">
            {importing ? 'Importing…' : `Import ${csvPreview.length || ''} student${csvPreview.length === 1 ? '' : 's'}`.trim()}
          </button>

          {scopedRoster.filter(r => r.status === 'pending').length > 0 && (
            <div className="pt-3 border-t border-stone-100">
              <p className="text-xs font-semibold text-stone-500 mb-2 flex items-center gap-1.5"><Clock size={12} /> Awaiting first sign-in ({scopedRoster.filter(r => r.status === 'pending').length})</p>
              <div className="max-h-32 overflow-y-auto space-y-1.5">
                {scopedRoster.filter(r => r.status === 'pending').map(r => (
                  <div key={r.id} className="flex items-center justify-between text-xs text-stone-600">
                    <span>{r.rollNumber} · {r.name}</span>
                    <button onClick={() => cancelRosterEntry(r.id)} className="text-stone-400 hover:text-red-500"><X size={12} /></button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bulk update scores */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-sm p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <h3 className="font-semibold text-stone-900 flex items-center gap-2"><ClipboardList size={18} className="text-brand-700" /> Bulk update SRS scores</h3>
          <div className="flex items-center gap-2">
            <button onClick={() => scoreFileRef.current?.click()} className="flex items-center gap-1.5 px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-medium rounded-lg transition-colors">
              <Upload size={13} /> Upload CSV
            </button>
            <input ref={scoreFileRef} type="file" accept=".csv,text/csv" className="hidden" onChange={e => { e.target.files?.[0] && handleScoresFile(e.target.files[0]); e.target.value = ''; }} />
            <button onClick={addBlankScoreRow} className="flex items-center gap-1.5 px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-medium rounded-lg transition-colors">
              <Plus size={13} /> Add row
            </button>
          </div>
        </div>
        <p className="text-xs text-stone-500">
          CSV columns: roll number, technical, communication, behavioral, certifications (each 0-100). Or just add rows below and type directly.
          Matched against your roster by roll number — unmatched roll numbers are skipped, and if the same roll number appears twice, the last row wins.
        </p>

        {syncResult && (
          <div className={`rounded-lg p-3 text-sm flex items-start gap-2 ${syncResult.notFound.length > 0 ? 'bg-amber-50 border border-amber-100 text-amber-800' : 'bg-emerald-50 border border-emerald-100 text-emerald-700'}`}>
            <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
            <div>
              <p className="font-medium">{syncResult.updated} student{syncResult.updated === 1 ? '' : 's'} updated.</p>
              {syncResult.duplicatesResolved.length > 0 && <p className="text-xs mt-1">Merged duplicates for: {syncResult.duplicatesResolved.join(', ')} (last row used).</p>}
              {syncResult.notFound.length > 0 && <p className="text-xs mt-1">No student found for roll number(s): {syncResult.notFound.join(', ')} — skipped.</p>}
            </div>
          </div>
        )}

        {scoreRows.length > 0 && (
          <div className="border border-stone-200 rounded-lg overflow-hidden">
            <div className="overflow-x-auto max-h-80 overflow-y-auto">
              <table className="w-full text-sm">
                <thead className="bg-stone-50 text-stone-500 text-xs sticky top-0">
                  <tr>
                    <th className="text-left px-3 py-2">Roll Number</th>
                    <th className="text-left px-3 py-2">Match</th>
                    <th className="px-3 py-2">Technical</th>
                    <th className="px-3 py-2">Comm.</th>
                    <th className="px-3 py-2">Behavioral</th>
                    <th className="px-3 py-2">Certs</th>
                    <th className="px-3 py-2"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {scoreRows.map((row, i) => {
                    const key = row.rollNumber.trim().toUpperCase();
                    const matchedName = key ? scopedStudentByRoll.get(key) : undefined;
                    const isDup = key && duplicateRolls.has(key);
                    return (
                      <tr key={i} className={isDup ? 'bg-amber-50/50' : ''}>
                        <td className="px-3 py-1.5">
                          <input type="text" value={row.rollNumber} onChange={e => updateScoreRow(i, { rollNumber: e.target.value })}
                            className="w-28 border border-stone-200 rounded p-1 text-xs" placeholder="Roll No" />
                        </td>
                        <td className="px-3 py-1.5 text-xs">
                          {!key ? <span className="text-stone-300">—</span> : matchedName ? (
                            <span className="text-emerald-600 font-medium">{matchedName}</span>
                          ) : (
                            <span className="text-red-500 flex items-center gap-1"><AlertTriangle size={11} /> No match</span>
                          )}
                          {isDup && <div className="text-amber-600 text-[10px] mt-0.5">Duplicate — last wins</div>}
                        </td>
                        {(['technical', 'communication', 'behavioral', 'certifications'] as const).map(field => (
                          <td key={field} className="px-3 py-1.5">
                            <input type="number" min={0} max={100} value={row[field]}
                              onChange={e => updateScoreRow(i, { [field]: Number(e.target.value) } as Partial<ScoreRow>)}
                              className="w-16 border border-stone-200 rounded p-1 text-xs text-center" />
                          </td>
                        ))}
                        <td className="px-3 py-1.5">
                          <button onClick={() => removeScoreRow(i)} className="text-stone-400 hover:text-red-500"><X size={13} /></button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="bg-stone-50 px-3 py-2 text-xs text-stone-500 border-t border-stone-100 flex justify-between items-center">
              <span>{scoreRows.length} row{scoreRows.length !== 1 ? 's' : ''} ({Array.from(new Set(scoreRows.map(r => r.rollNumber.trim().toUpperCase()).filter(Boolean))).length} unique roll numbers)</span>
              <button onClick={() => setScoreRows([])} className="text-stone-400 hover:text-red-500 font-medium">Clear all</button>
            </div>
          </div>
        )}

        <button
          disabled={scoreRows.length === 0 || syncing}
          onClick={handleSyncScores}
          className="w-full bg-brand-700 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-brand-800 transition-colors disabled:opacity-50"
        >
          {syncing ? 'Syncing…' : `Sync ${scoreRows.length || ''} score${scoreRows.length === 1 ? '' : 's'}`.trim()}
        </button>
      </div>
    </div>
  );
};
