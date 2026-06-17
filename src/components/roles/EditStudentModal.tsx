import React, { useState } from 'react';
import { X, AlertTriangle } from 'lucide-react';
import { StudentProfile } from '../../types';
import { calculateSRS } from '../../lib/utils';
import { useAppContext } from '../../store/AppContext';

const SCORE_FIELDS: { key: keyof StudentProfile['scores']; label: string; weight: string }[] = [
  { key: 'technical', label: 'Technical', weight: '30%' },
  { key: 'communication', label: 'Communication', weight: '30%' },
  { key: 'behavioral', label: 'Behavioral', weight: '20%' },
  { key: 'certifications', label: 'Certifications', weight: '20%' },
];

export const EditStudentModal: React.FC<{
  student: StudentProfile;
  onClose: () => void;
}> = ({ student, onClose }) => {
  const { updateStudentProfile } = useAppContext();
  const [department, setDepartment] = useState(student.department || '');
  const [scores, setScores] = useState({ ...student.scores });
  const [yellowCards, setYellowCards] = useState(student.yellowCards || 0);
  const [redCards, setRedCards] = useState(student.redCards || 0);

  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);

  const projectedSrs = calculateSRS(scores);

  const handleSave = async () => {
    if (!showConfirm) {
      setShowConfirm(true);
      return;
    }
    setLoading(true);
    try {
      await updateStudentProfile(student.id, { department, scores, yellowCards, redCards });
      onClose();
    } catch (e) {
      console.error(e);
      alert('Error updating student profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-stone-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden max-h-[90vh] flex flex-col">
        <div className="p-4 border-b border-stone-100 flex justify-between items-center bg-stone-50/50 shrink-0">
          <h2 className="text-lg font-semibold text-stone-900">Edit Profile: {student.name}</h2>
          <button onClick={onClose} className="text-stone-400 hover:text-stone-600"><X size={18} /></button>
        </div>

        <div className="p-6 space-y-5 overflow-y-auto">
           {showConfirm && (
             <div className="bg-amber-50 border border-amber-200 text-amber-800 p-3 rounded-lg flex gap-3 text-sm">
               <AlertTriangle size={18} className="flex-shrink-0 text-amber-600 mt-0.5" />
               <p>Are you sure you want to commit these changes? This directly affects the student's eligibility.</p>
             </div>
           )}

           <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">Department</label>
              <input
                type="text"
                disabled={showConfirm}
                className="w-full border border-stone-200 rounded-lg p-2.5 text-sm disabled:bg-stone-50 disabled:text-stone-400"
                value={department}
                onChange={e => setDepartment(e.target.value)}
              />
           </div>

           <div className="border border-stone-200 rounded-xl p-4 space-y-4">
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-medium text-stone-700">Readiness sub-scores</span>
                <span className="text-xs text-stone-400">technical 30% &middot; comm. 30% &middot; behavioral 20% &middot; certs 20%</span>
              </div>
              {SCORE_FIELDS.map(f => (
                <div key={f.key}>
                  <div className="flex justify-between text-xs text-stone-500 mb-1">
                    <span>{f.label} <span className="text-stone-400">({f.weight})</span></span>
                    <span className="font-semibold text-stone-700">{scores[f.key]}%</span>
                  </div>
                  <input
                    type="range" min={0} max={100} disabled={showConfirm}
                    value={scores[f.key]}
                    onChange={e => setScores({ ...scores, [f.key]: Number(e.target.value) })}
                    className="w-full accent-brand-700"
                  />
                </div>
              ))}
              <div className="flex items-baseline justify-between pt-2 border-t border-stone-100">
                <span className="text-sm font-medium text-stone-700">Resulting SRS</span>
                <span className={`text-2xl font-serif font-semibold ${projectedSrs >= 70 ? 'text-emerald-600' : projectedSrs >= 40 ? 'text-amber-600' : 'text-red-600'}`}>{projectedSrs}</span>
              </div>
           </div>

           <div className="grid grid-cols-2 gap-4">
             <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">Yellow Cards</label>
                <input
                  type="number"
                  min="0" disabled={showConfirm}
                  className="w-full border border-stone-200 rounded-lg p-2.5 text-sm disabled:bg-stone-50 disabled:text-stone-400"
                  value={yellowCards}
                  onChange={e => setYellowCards(Number(e.target.value))}
                />
             </div>
             <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">Red Cards</label>
                <input
                  type="number"
                  min="0" disabled={showConfirm}
                  className="w-full border border-stone-200 rounded-lg p-2.5 text-sm disabled:bg-stone-50 disabled:text-stone-400"
                  value={redCards}
                  onChange={e => setRedCards(Number(e.target.value))}
                />
             </div>
           </div>
        </div>

        <div className="p-4 bg-stone-50 border-t border-stone-100 flex justify-end gap-3 shrink-0">
          <button onClick={() => showConfirm ? setShowConfirm(false) : onClose()} className="px-4 py-2 font-medium text-sm text-stone-600 hover:bg-stone-100 rounded-lg transition-colors">
            {showConfirm ? 'Go Back' : 'Cancel'}
          </button>
          <button
            disabled={loading}
            onClick={handleSave}
            className={`px-5 py-2 font-medium text-sm text-white rounded-lg transition-colors flex items-center gap-2 disabled:opacity-50 ${showConfirm ? 'bg-amber-600 hover:bg-amber-700' : 'bg-brand-700 hover:bg-brand-800'}`}
          >
            {loading ? 'Saving...' : (showConfirm ? 'Confirm Update' : 'Review & Save')}
          </button>
        </div>
      </div>
    </div>
  );
};
