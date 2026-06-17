import React, { useRef, useState } from 'react';
import { useAppContext } from '../store/AppContext';
import { UploadCloud, FileText, X, Plus, CheckCircle2 } from 'lucide-react';
import { uploadStudentFile, UploadError } from '../lib/storage';

export const MyProfile: React.FC = () => {
  const { currentUser, students, updateMyProfile } = useAppContext();
  const profile = students.find(s => s.id === currentUser?.id);

  const [phone, setPhone] = useState(profile?.phone || '');
  const [linkedinUrl, setLinkedinUrl] = useState(profile?.linkedinUrl || '');
  const [portfolioUrl, setPortfolioUrl] = useState(profile?.portfolioUrl || '');
  const [skills, setSkills] = useState<string[]>(profile?.skills || []);
  const [skillInput, setSkillInput] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedJustNow, setSavedJustNow] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  if (!profile) return null;

  const addSkill = () => {
    const v = skillInput.trim();
    if (v && !skills.includes(v) && skills.length < 25) setSkills([...skills, v]);
    setSkillInput('');
  };

  const handleResumeFile = async (file: File) => {
    setError(''); setUploading(true);
    try {
      const { url, fileName } = await uploadStudentFile(profile.id, file, 'Resume');
      await updateMyProfile({ resumeUrl: url, resumeFileName: fileName });
    } catch (e) {
      setError(e instanceof UploadError ? e.message : 'Could not upload that file. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true); setError('');
    try {
      await updateMyProfile({ phone, linkedinUrl, portfolioUrl, skills });
      setSavedJustNow(true);
      setTimeout(() => setSavedJustNow(false), 2500);
    } catch (e) {
      setError('Could not save your profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div>
        <h2 className="text-2xl font-serif font-semibold text-stone-900">My Profile</h2>
        <p className="text-sm text-stone-500 mt-1">
          These are your saved defaults — used for one-click "Quick Apply." You can always fill in different details for a specific opportunity when you apply.
        </p>
      </div>

      {error && <div className="bg-red-50 border border-red-100 text-red-700 text-sm rounded-lg p-3">{error}</div>}

      <div className="bg-white rounded-2xl border border-stone-100 shadow-sm p-6 space-y-5">
        <h3 className="font-semibold text-stone-900">Resume</h3>
        <div className="flex items-center justify-between gap-4 border border-stone-200 rounded-xl p-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-brand-50 text-brand-700 flex items-center justify-center shrink-0"><FileText size={18} /></div>
            <div className="min-w-0">
              {profile.resumeUrl ? (
                <>
                  <a href={profile.resumeUrl} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-brand-700 hover:underline truncate block">
                    {profile.resumeFileName || 'View resume'}
                  </a>
                  <p className="text-xs text-stone-400">Uploaded — used as your default resume</p>
                </>
              ) : (
                <p className="text-sm font-medium text-amber-600">No resume uploaded yet</p>
              )}
            </div>
          </div>
          <button
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="shrink-0 flex items-center gap-1.5 px-3 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 text-sm font-medium rounded-lg transition-colors disabled:opacity-50"
          >
            <UploadCloud size={15} /> {uploading ? 'Uploading…' : profile.resumeUrl ? 'Replace' : 'Upload'}
          </button>
          <input
            ref={fileRef} type="file" accept="application/pdf,image/png,image/jpeg" className="hidden"
            onChange={e => e.target.files?.[0] && handleResumeFile(e.target.files[0])}
          />
        </div>
        <p className="text-xs text-stone-400">PDF or image, up to 8MB.</p>
      </div>

      <div className="bg-white rounded-2xl border border-stone-100 shadow-sm p-6 space-y-4">
        <h3 className="font-semibold text-stone-900">Contact &amp; links</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">Phone</label>
            <input type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="+91 90000 00000"
              className="w-full border border-stone-200 rounded-lg p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">LinkedIn URL</label>
            <input type="url" value={linkedinUrl} onChange={e => setLinkedinUrl(e.target.value)} placeholder="https://linkedin.com/in/..."
              className="w-full border border-stone-200 rounded-lg p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500" />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-stone-700 mb-1">Portfolio / GitHub URL</label>
            <input type="url" value={portfolioUrl} onChange={e => setPortfolioUrl(e.target.value)} placeholder="https://github.com/..."
              className="w-full border border-stone-200 rounded-lg p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500" />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-stone-100 shadow-sm p-6 space-y-4">
        <h3 className="font-semibold text-stone-900">Skills <span className="text-stone-400 font-normal text-sm">({skills.length}/25)</span></h3>
        <div className="flex flex-wrap gap-2">
          {skills.map(s => (
            <span key={s} className="flex items-center gap-1.5 bg-brand-50 text-brand-800 border border-brand-100 px-2.5 py-1 rounded-full text-xs font-medium">
              {s}
              <button onClick={() => setSkills(skills.filter(x => x !== s))} className="text-brand-500 hover:text-brand-800"><X size={11} /></button>
            </span>
          ))}
        </div>
        <div className="flex gap-2">
          <input
            type="text" value={skillInput} onChange={e => setSkillInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addSkill(); } }}
            disabled={skills.length >= 25}
            placeholder="e.g. React, SQL, Public speaking"
            className="flex-1 border border-stone-200 rounded-lg p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 disabled:bg-stone-50"
          />
          <button onClick={addSkill} disabled={skills.length >= 25} className="px-3 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-lg disabled:opacity-50"><Plus size={16} /></button>
        </div>
      </div>

      <div className="flex justify-end items-center gap-3">
        {savedJustNow && <span className="text-emerald-600 text-sm font-medium flex items-center gap-1.5"><CheckCircle2 size={15} /> Saved</span>}
        <button onClick={handleSave} disabled={saving} className="px-5 py-2.5 bg-brand-700 hover:bg-brand-800 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50">
          {saving ? 'Saving…' : 'Save Profile'}
        </button>
      </div>
    </div>
  );
};
