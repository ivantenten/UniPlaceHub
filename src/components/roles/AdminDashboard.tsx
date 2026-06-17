import React, { useMemo, useState } from 'react';
import { useAppContext } from '../../store/AppContext';
import { Shield, Users, Activity, Briefcase, Search } from 'lucide-react';
import { EditStudentModal } from './EditStudentModal';
import { StudentProfile } from '../../types';

const TERMINAL_SUCCESS_STATUSES = ['Selected', 'Joined'];

export const AdminDashboard: React.FC = () => {
  const { students, jobs, applications, currentUser } = useAppContext();
  const [searchQuery, setSearchQuery] = useState('');
  const [editingStudent, setEditingStudent] = useState<StudentProfile | null>(null);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return students;
    return students.filter(s =>
      s.name.toLowerCase().includes(q) ||
      (s.rollNumber && s.rollNumber.toLowerCase().includes(q)) ||
      (s.department && s.department.toLowerCase().includes(q))
    );
  }, [students, searchQuery]);

  const placementRate = useMemo(() => {
    if (students.length === 0) return 0;
    const placed = students.filter(s =>
      applications.some(a => a.studentId === s.id && TERMINAL_SUCCESS_STATUSES.includes(a.status))
    ).length;
    return Math.round((placed / students.length) * 100);
  }, [students, applications]);

  const canEdit = currentUser.role === 'MASTER_ADMIN' || currentUser.role === 'INSTITUTION_ADMIN';

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {editingStudent && (
        <EditStudentModal student={editingStudent} onClose={() => setEditingStudent(null)} />
      )}

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-serif font-semibold text-stone-900">Admin Dashboard</h2>
          <p className="text-sm text-stone-500 mt-1">Platform overview and student governance.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-6 rounded-2xl border border-stone-100 flex flex-col gap-2 shadow-sm">
          <div className="text-brand-700 mb-2"><Users size={24} strokeWidth={1.5} /></div>
          <div>
            <div className="text-3xl font-serif font-semibold text-stone-900">{students.length}</div>
            <div className="text-sm text-stone-500 font-medium">Total Students</div>
          </div>
        </div>
        <div className="bg-brand-700 p-6 rounded-2xl border border-brand-800 text-white flex flex-col gap-2 shadow-sm">
          <div className="text-brand-100 mb-2"><Briefcase size={24} strokeWidth={1.5} /></div>
          <div>
            <div className="text-3xl font-serif font-semibold">{jobs.length}</div>
            <div className="text-sm text-brand-100 font-medium">Active Drives</div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-stone-100 flex flex-col gap-2 shadow-sm">
          <div className="text-brand-700 mb-2"><Activity size={24} strokeWidth={1.5} /></div>
          <div>
            <div className="text-3xl font-serif font-semibold text-stone-900">{placementRate}%</div>
            <div className="text-sm text-stone-500 font-medium">Placement Rate</div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-stone-100 flex flex-col gap-2 shadow-sm">
          <div className="text-emerald-600 mb-2"><Shield size={24} strokeWidth={1.5} /></div>
          <div>
            <div className="text-3xl font-serif font-semibold text-stone-900">Secured</div>
            <div className="text-sm text-stone-500 font-medium">Access governed by institution-scoped rules</div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-stone-100 shadow-sm overflow-hidden">
        <div className="p-6 flex flex-col md:flex-row justify-between items-start md:items-center border-b border-stone-100 gap-4">
          <div>
             <h3 className="text-lg font-semibold text-stone-900">Student Directory</h3>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" size={16} strokeWidth={2} />
            <input
              type="text"
              placeholder="Search by name, roll, or dept..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-stone-50 border border-stone-200 text-sm rounded-lg pl-9 pr-4 py-2 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 w-64 text-stone-900 placeholder-stone-400"
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-stone-50 text-stone-500 font-medium border-b border-stone-200">
              <tr>
                <th className="px-6 py-4">Name</th>
                <th className="px-6 py-4">Roll No</th>
                <th className="px-6 py-4">SRS Score</th>
                <th className="px-6 py-4">Flags</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredStudents.map(s => (
                <tr key={s.id} className="hover:bg-stone-50/50 transition-colors">
                  <td className="px-6 py-4 font-medium text-stone-900">{s.name}</td>
                  <td className="px-6 py-4 text-stone-500">{s.rollNumber}</td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${s.srsScore >= 70 ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                      {s.srsScore}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex gap-1.5 items-center">
                      {s.yellowCards > 0 ? <span className="w-2.5 h-2.5 rounded-full bg-amber-400" title={`${s.yellowCards} yellow card(s)`}></span> : null}
                      {s.redCards > 0 && <span className="w-2.5 h-2.5 rounded-full bg-red-600" title={`${s.redCards} red card(s)`}></span>}
                      {s.yellowCards === 0 && s.redCards === 0 && <span className="text-xs text-stone-400">Clear</span>}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    {canEdit ? (
                      <button onClick={() => setEditingStudent(s)} className="text-brand-700 hover:text-brand-900 text-sm font-medium transition-colors">Edit</button>
                    ) : (
                      <span className="text-stone-400 text-xs font-medium">View Only</span>
                    )}
                  </td>
                </tr>
              ))}
              {filteredStudents.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-stone-400">
                    {students.length === 0 ? 'No students yet — import a roster from Team & Roster.' : 'No students found matching your search.'}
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
