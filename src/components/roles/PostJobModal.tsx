import React, { useState } from 'react';
import { X, Plus, Trash2 } from 'lucide-react';
import { useAppContext } from '../../store/AppContext';
import { extractSkillsFromJD } from '../../lib/gemini';
import { JobCustomField } from '../../types';

let fieldCounter = 0;
const newFieldId = () => `f${Date.now()}_${fieldCounter++}`;

export const PostJobModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { addJob, currentUser } = useAppContext();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    company: '',
    description: '',
    location: '',
    salaryPackage: '',
    minSrs: 0,
    departments: '',
    postAsGlobal: false,
  });
  const [customFields, setCustomFields] = useState<JobCustomField[]>([]);

  const addCustomField = () => setCustomFields([...customFields, { id: newFieldId(), label: '', type: 'text', required: false }]);
  const updateCustomField = (id: string, patch: Partial<JobCustomField>) =>
    setCustomFields(customFields.map(f => f.id === id ? { ...f, ...patch } : f));
  const removeCustomField = (id: string) => setCustomFields(customFields.filter(f => f.id !== id));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const skills = await extractSkillsFromJD(formData.description);

      await addJob({
        title: formData.title,
        company: formData.company,
        description: formData.description,
        location: formData.location,
        salaryPackage: formData.salaryPackage,
        aiKeywords: skills,
        requirements: {
          minSrs: Number(formData.minSrs),
          departments: formData.departments.split(',').map(s => s.trim()).filter(Boolean),
          skills,
        },
        customSteps: ['Applied', 'Shortlisted', 'Interview', 'Selected', 'Joined'],
        postAsGlobal: formData.postAsGlobal,
        customFields: customFields.filter(f => f.label.trim()),
      });

      onClose();
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-stone-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-6 border-b border-stone-100 flex justify-between items-center bg-stone-50/50">
          <h2 className="text-xl font-serif font-semibold text-stone-900">Post New Drive</h2>
          <button onClick={onClose} className="text-stone-400 hover:text-stone-600"><X size={20} /></button>
        </div>
        <div className="p-6 overflow-y-auto">
          <form id="job-form" onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">Company *</label>
                <input required type="text" className="w-full border border-stone-200 rounded-lg p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500" value={formData.company} onChange={e => setFormData({...formData, company: e.target.value})} />
              </div>
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">Job Title *</label>
                <input required type="text" className="w-full border border-stone-200 rounded-lg p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">Location</label>
                <input type="text" className="w-full border border-stone-200 rounded-lg p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500" value={formData.location} onChange={e => setFormData({...formData, location: e.target.value})} />
              </div>
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">Salary Package</label>
                <input type="text" placeholder="e.g. 12 LPA" className="w-full border border-stone-200 rounded-lg p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500" value={formData.salaryPackage} onChange={e => setFormData({...formData, salaryPackage: e.target.value})} />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">Job Description *</label>
              <textarea required rows={5} className="w-full border border-stone-200 rounded-lg p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500" placeholder="AI will automatically extract keywords..." value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">Min SRS Score</label>
                <input type="number" min="0" max="100" className="w-full border border-stone-200 rounded-lg p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500" value={formData.minSrs} onChange={e => setFormData({...formData, minSrs: Number(e.target.value)})} />
              </div>
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">Eligible Departments</label>
                <input type="text" placeholder="CSE, ECE, MECH" className="w-full border border-stone-200 rounded-lg p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500" value={formData.departments} onChange={e => setFormData({...formData, departments: e.target.value})} />
              </div>
            </div>

            <div className="border border-stone-200 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-stone-700">Additional requirements <span className="text-stone-400 font-normal">(optional)</span></label>
                <button type="button" onClick={addCustomField} className="flex items-center gap-1 text-xs font-medium text-brand-700 hover:text-brand-900">
                  <Plus size={13} /> Add field
                </button>
              </div>
              {customFields.length === 0 && (
                <p className="text-xs text-stone-400">e.g. a cover letter, a portfolio file, or "Why this role?" — students will see these on the apply form.</p>
              )}
              {customFields.map(field => (
                <div key={field.id} className="flex items-center gap-2">
                  <input
                    type="text" placeholder="Field label, e.g. Portfolio PDF" value={field.label}
                    onChange={e => updateCustomField(field.id, { label: e.target.value })}
                    className="flex-1 border border-stone-200 rounded-lg p-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                  />
                  <select
                    value={field.type} onChange={e => updateCustomField(field.id, { type: e.target.value as 'text' | 'file' })}
                    className="border border-stone-200 rounded-lg p-2 text-sm"
                  >
                    <option value="text">Text</option>
                    <option value="file">File</option>
                  </select>
                  <label className="flex items-center gap-1.5 text-xs text-stone-500 shrink-0">
                    <input type="checkbox" checked={field.required} onChange={e => updateCustomField(field.id, { required: e.target.checked })} />
                    Required
                  </label>
                  <button type="button" onClick={() => removeCustomField(field.id)} className="text-stone-400 hover:text-red-500 shrink-0"><Trash2 size={15} /></button>
                </div>
              ))}
            </div>

            {currentUser?.role === 'MASTER_ADMIN' && (
              <label className="flex items-center gap-2 text-sm font-medium text-stone-600 bg-stone-50 border border-stone-200 rounded-lg p-3">
                <input type="checkbox" checked={formData.postAsGlobal} onChange={e => setFormData({...formData, postAsGlobal: e.target.checked})} />
                Multi-institution drive — visible to every onboarded college, not just one
              </label>
            )}
          </form>
        </div>
        <div className="p-6 border-t border-stone-100 bg-stone-50 flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 font-medium text-stone-600 hover:bg-stone-100 rounded-lg transition-colors">Cancel</button>
          <button form="job-form" disabled={loading} type="submit" className="px-5 py-2 font-medium text-white bg-brand-700 hover:bg-brand-800 rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2">
            {loading ? 'Processing...' : 'Post Opportunity'}
          </button>
        </div>
      </div>
    </div>
  );
};
