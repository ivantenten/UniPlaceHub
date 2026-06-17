import React, { useState, useMemo } from 'react';
import { useAppContext } from '../../store/AppContext';
import { Users, Search, AlertTriangle } from 'lucide-react';
import { EditStudentModal } from './EditStudentModal';
import { StudentProfile } from '../../types';

export const FacultyDashboard: React.FC = () => {
  const { students, currentUser } = useAppContext();
  const [searchQuery, setSearchQuery] = useState('');
  const [editingStudent, setEditingStudent] = useState<StudentProfile | null>(null);

  const filteredStudents = useMemo(() => {
    return students.filter(s => {
      const q = searchQuery.toLowerCase();
      return (
        s.name.toLowerCase().includes(q) ||
        (s.rollNumber && s.rollNumber.toLowerCase().includes(q)) ||
        (s.department && s.department.toLowerCase().includes(q))
      );
    });
  }, [students, searchQuery]);

  const canManage = currentUser.role === 'MASTER_ADMIN' || currentUser.role === 'INSTITUTION_ADMIN' || currentUser.role === 'FACULTY';

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {editingStudent && (
        <EditStudentModal student={editingStudent} onClose={() => setEditingStudent(null)} />
      )}

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-serif font-semibold text-stone-900">Students Directory</h2>
          <p className="text-sm text-stone-500 mt-1">Manage student roster, skills, and eligibility.</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-stone-100 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-stone-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <h3 className="font-semibold text-lg text-stone-900 flex items-center gap-2">
            <Users size={20} className="text-brand-700" />
            Active Directory
          </h3>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" size={16} strokeWidth={2} />
            <input
              type="text"
              placeholder="Search by name, roll, or dept..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-stone-50 border border-stone-200 text-sm rounded-lg px-4 py-2 pl-9 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 w-64 md:w-80 text-stone-900 placeholder-stone-400 transition-all"
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-stone-50 text-stone-500 font-medium border-b border-stone-200">
              <tr>
                <th className="px-6 py-4">Student</th>
                <th className="px-6 py-4">Department</th>
                <th className="px-6 py-4">SRS Score</th>
                <th className="px-6 py-4">Context Cards</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredStudents.map(s => (
                <tr key={s.id} className="hover:bg-stone-50/50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="font-medium text-stone-900">{s.name}</div>
                    <div className="text-xs text-stone-500 mt-0.5">{s.rollNumber || 'No Roll #'}</div>
                  </td>
                  <td className="px-6 py-4 text-stone-600 font-medium">{s.department || '-'}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1.5">
                      <span className={`font-semibold ${s.srsScore >= 70 ? 'text-emerald-600' : s.srsScore >= 40 ? 'text-amber-600' : 'text-red-600'}`}>
                        {s.srsScore}
                      </span>
                      <span className="text-xs text-stone-400">/ 100</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex gap-2">
                       {s.yellowCards > 0 && <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-amber-100 text-amber-800"><AlertTriangle size={12} /> {s.yellowCards}</span>}
                       {s.redCards > 0 && <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-800"><AlertTriangle size={12} /> {s.redCards}</span>}
                       {s.yellowCards === 0 && s.redCards === 0 && <span className="text-stone-400 text-xs">Clear</span>}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    {canManage ? (
                      <button onClick={() => setEditingStudent(s)} className="text-brand-700 hover:text-brand-900 font-medium transition-colors bg-brand-50 px-3 py-1.5 rounded-lg border border-transparent hover:border-brand-100">
                        Manage
                      </button>
                    ) : (
                      <span className="text-stone-400 text-xs font-medium">View Only</span>
                    )}
                  </td>
                </tr>
              ))}
              {filteredStudents.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-stone-400">
                     No students found matching your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
