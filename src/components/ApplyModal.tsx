import React, { useState } from 'react';
import { X, ChevronRight, FileText, UploadCloud, Zap, Pencil, AlertCircle } from 'lucide-react';
import { Job, StudentProfile } from '../types';
import { useAppContext } from '../store/AppContext';
import { uploadStudentFile, UploadError } from '../lib/storage';

export const ApplyModal: React.FC<{ job: Job; profile: StudentProfile; onClose: () => void }> = ({ job, profile, onClose }) => {
  const { applyForJob } = useAppContext();
  const customFields = job.customFields || [];

  // "quick" mode submits the saved profile as-is; "edit" mode lets them
  // override the resume for just this application and fill custom fields.
  const [mode, setMode] = useState<'quick' | 'edit'>(profile.resumeUrl ? 'quick' : 'edit');
  const [overrideResumeUrl, setOverrideResumeUrl] = useState<string | undefined>(undefined);
  const [overrideResumeName, setOverrideResumeName] = useState<string | undefined>(undefined);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [answerFileNames, setAnswerFileNames] = useState<Record<string, string>>({});
  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const effectiveResumeUrl = overrideResumeUrl ?? profile.resumeUrl;
  const missingRequired = customFields.filter(f => f.required && !answers[f.id]);
  const canSubmit = !!effectiveResumeUrl && missingRequired.length === 0;

  const handleFieldFile = async (fieldId: string, label: string, file: File) => {
    setUploadingField(fieldId); setError('');
    try {
      const { url, fileName } = await uploadStudentFile(profile.id, file, label);
      setAnswers(prev => ({ ...prev, [fieldId]: url }));
      setAnswerFileNames(prev => ({ ...prev, [fieldId]: fileName }));
    } catch (e) {
      setError(e instanceof UploadError ? e.message : 'Upload failed. Please try again.');
    } finally {
      setUploadingField(null);
    }
  };

  const handleResumeOverrideFile = async (file: File) => {
    setUploadingField('__resume__'); setError('');
    try {
      const { url, fileName } = await uploadStudentFile(profile.id, file, 'Resume');
      setOverrideResumeUrl(url); setOverrideResumeName(fileName);
    } catch (e) {
      setError(e instanceof UploadError ? e.message : 'Upload failed. Please try again.');
    } finally {
      setUploadingField(null);
    }
  };

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setSubmitting(true); setError('');
    try {
      await applyForJob(job.id, profile.id, {
        answers,
        resumeUrl: overrideResumeUrl,
        resumeFileName: overrideResumeName,
      });
      onClose();
    } catch (e) {
      setError('Could not submit your application. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-stone-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-4 border-b border-stone-100 flex justify-between items-center bg-stone-50/50">
          <div>
            <h3 className="font-semibold text-stone-900">Apply to {job.company}</h3>
            <p className="text-xs text-stone-500 mt-0.5">{job.title}</p>
          </div>
          <button onClick={onClose} className="text-stone-400 hover:text-stone-600"><X size={18} /></button>
        </div>

        <div className="p-6 space-y-5 overflow-y-auto">
          {error && (
            <div className="bg-red-50 border border-red-100 text-red-700 text-sm rounded-lg p-3 flex items-start gap-2">
              <AlertCircle size={15} className="mt-0.5 shrink-0" /> {error}
            </div>
          )}

          <div className="flex gap-2 bg-stone-100 p-1 rounded-lg">
            <button
              onClick={() => setMode('quick')}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-md text-sm font-medium transition-colors ${mode === 'quick' ? 'bg-white text-brand-800 shadow-sm' : 'text-stone-500'}`}
            >
              <Zap size={14} /> Quick Apply
            </button>
            <button
              onClick={() => setMode('edit')}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-md text-sm font-medium transition-colors ${mode === 'edit' ? 'bg-white text-brand-800 shadow-sm' : 'text-stone-500'}`}
            >
              <Pencil size={14} /> Customize for this role
            </button>
          </div>

          <div className="bg-brand-50 border border-brand-100 rounded-xl p-4 text-sm text-brand-900">
            <p className="font-medium mb-2">Sent with your application:</p>
            <ul className="space-y-1 text-brand-800/80">
              <li>{profile.name} &middot; {profile.department} &middot; SRS {profile.srsScore}</li>
            </ul>
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">Resume {customFields.length === 0 ? '*' : ''}</label>
            {mode === 'quick' ? (
              effectiveResumeUrl ? (
                <a href={effectiveResumeUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm border border-stone-200 rounded-lg p-3 text-brand-700 hover:underline">
                  <FileText size={16} /> {profile.resumeFileName || 'Your saved resume'}
                </a>
              ) : (
                <p className="text-sm text-amber-600 bg-amber-50 border border-amber-100 rounded-lg p-3">
                  You don't have a resume saved yet — switch to "Customize for this role" to upload one for this application, or save one first under My Profile.
                </p>
              )
            ) : (
              <div className="space-y-2">
                {effectiveResumeUrl && (
                  <div className="flex items-center gap-2 text-sm border border-stone-200 rounded-lg p-3 text-stone-700">
                    <FileText size={16} className="text-brand-700" /> {overrideResumeName || profile.resumeFileName || 'Current resume'}
                  </div>
                )}
                <label className="flex items-center justify-center gap-1.5 border border-dashed border-stone-300 rounded-lg p-3 text-sm font-medium text-stone-600 hover:bg-stone-50 cursor-pointer transition-colors">
                  <UploadCloud size={15} />
                  {uploadingField === '__resume__' ? 'Uploading…' : effectiveResumeUrl ? 'Upload a different resume for this role' : 'Upload resume (PDF/image, up to 8MB)'}
                  <input type="file" accept="application/pdf,image/png,image/jpeg" className="hidden"
                    onChange={e => e.target.files?.[0] && handleResumeOverrideFile(e.target.files[0])} />
                </label>
              </div>
            )}
          </div>

          {mode === 'edit' && customFields.length > 0 && (
            <div className="space-y-4 pt-2 border-t border-stone-100">
              <p className="text-xs font-semibold text-stone-500 uppercase tracking-wide">Additional requirements from {job.company}</p>
              {customFields.map(field => (
                <div key={field.id}>
                  <label className="block text-sm font-medium text-stone-700 mb-1">{field.label}{field.required && ' *'}</label>
                  {field.type === 'text' ? (
                    <input
                      type="text" required={field.required}
                      value={answers[field.id] || ''}
                      onChange={e => setAnswers(prev => ({ ...prev, [field.id]: e.target.value }))}
                      className="w-full border border-stone-200 rounded-lg p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                    />
                  ) : (
                    <div className="space-y-1.5">
                      {answers[field.id] && (
                        <a href={answers[field.id]} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm border border-stone-200 rounded-lg p-2.5 text-brand-700 hover:underline">
                          <FileText size={14} /> {answerFileNames[field.id] || 'Uploaded file'}
                        </a>
                      )}
                      <label className="flex items-center justify-center gap-1.5 border border-dashed border-stone-300 rounded-lg p-2.5 text-sm font-medium text-stone-600 hover:bg-stone-50 cursor-pointer transition-colors">
                        <UploadCloud size={14} />
                        {uploadingField === field.id ? 'Uploading…' : answers[field.id] ? 'Replace file' : 'Upload file'}
                        <input type="file" accept="application/pdf,image/png,image/jpeg" className="hidden"
                          onChange={e => e.target.files?.[0] && handleFieldFile(field.id, field.label, e.target.files[0])} />
                      </label>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {mode === 'quick' && customFields.length > 0 && (
            <p className="text-xs text-amber-600 bg-amber-50 border border-amber-100 rounded-lg p-3">
              {job.company} asks for {customFields.length} additional item{customFields.length === 1 ? '' : 's'} — switch to "Customize for this role" to provide {customFields.length === 1 ? 'it' : 'them'}.
            </p>
          )}
        </div>

        <div className="p-4 bg-stone-50 border-t border-stone-100 flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 font-medium text-sm text-stone-600 hover:bg-stone-100 rounded-lg transition-colors">Cancel</button>
          <button
            onClick={handleSubmit}
            disabled={!canSubmit || submitting || (mode === 'quick' && customFields.length > 0)}
            className="px-5 py-2 font-medium text-sm text-white bg-brand-700 hover:bg-brand-800 rounded-lg transition-colors shadow-sm flex items-center gap-2 disabled:opacity-50"
          >
            {submitting ? 'Submitting…' : 'Submit Application'} <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
};
