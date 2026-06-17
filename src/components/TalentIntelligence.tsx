import React, { useState } from 'react';
import { Application, StudentProfile } from '../types';
import { useAppContext } from '../store/AppContext';
import { BrainCircuit, ChevronDown, ChevronUp, CheckCircle, Info } from 'lucide-react';

interface ATSProps {
  jobId: string;
}

export const TalentIntelligence: React.FC<ATSProps> = ({ jobId }) => {
  const { applications, students } = useAppContext();
  
  const jobApps = applications.filter(a => a.jobId === jobId).sort((a, b) => (b.atsMatchPercentage || 0) - (a.atsMatchPercentage || 0));
  
  const [expandedApp, setExpandedApp] = useState<string | null>(null);

  if (jobApps.length === 0) return null;

  return (
    <div className="bg-white p-6 border border-stone-100 rounded-2xl shadow-sm relative overflow-hidden">
      <div className="absolute top-0 right-0 p-8 opacity-5">
        <BrainCircuit size={100} strokeWidth={1.5} className="text-brand-700" />
      </div>
      
      <div className="relative z-10 flex flex-col md:flex-row items-start justify-between mb-6 border-b border-stone-100 pb-4">
        <div>
          <h3 className="text-lg font-semibold text-stone-900 flex items-center gap-2">
            <BrainCircuit size={20} className="text-brand-700" />
            AI Intelligence
          </h3>
          <p className="text-sm text-stone-500 mt-1">AI-powered candidate matching via Gemini</p>
        </div>
        <div className="text-xs font-medium text-stone-500 mt-4 md:mt-0 bg-stone-50 px-3 py-1.5 rounded-full border border-stone-200">
          {jobApps.length} candidate{jobApps.length === 1 ? '' : 's'} analyzed
        </div>
      </div>
      
      <div className="space-y-3">
        {jobApps.map((app) => {
          const student = students.find(s => s.id === app.studentId);
          if (!student) return null;
          
          const isExpanded = expandedApp === app.id;
          const matchPercent = app.atsMatchPercentage || 0;
          
          return (
            <div key={app.id} className="border border-stone-100 rounded-xl p-4 transition-colors hover:border-stone-200">
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="flex items-center gap-4 w-full md:w-auto">
                  <div className="flex items-baseline gap-1">
                    <span className={`text-2xl font-serif font-bold tracking-tight ${matchPercent >= 80 ? 'text-emerald-600' : matchPercent >= 50 ? 'text-brand-700' : 'text-amber-600'}`}>
                      {matchPercent}
                    </span>
                    <span className="text-xs font-medium text-stone-400">%</span>
                  </div>
                  <div>
                    <h4 className="font-semibold text-stone-900 text-base">{student.name}</h4>
                    <p className="text-xs text-stone-500 mt-0.5">SRS: {student.srsScore} | {student.department.split(' ')[0]}</p>
                  </div>
                </div>
                
                <button 
                  onClick={() => setExpandedApp(isExpanded ? null : app.id)}
                  className="w-full md:w-auto bg-stone-50 border border-stone-200 px-4 py-2 rounded-lg text-sm font-medium text-stone-700 hover:bg-stone-100 transition-colors flex items-center justify-center gap-1.5"
                >
                  {isExpanded ? 'Collapse' : 'Inspect'}
                  {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </button>
              </div>
              
              {isExpanded && (
                <div className="mt-4 pt-4 border-t border-stone-50 grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h5 className="text-xs font-semibold uppercase tracking-wider text-stone-500 mb-2">Synthesis</h5>
                    <p className="text-sm text-stone-700 leading-relaxed bg-stone-50 p-4 rounded-xl border border-stone-100">{app.atsMatchReason}</p>
                  </div>
                  
                  <div className="space-y-4">
                    {app.atsMatchSkills && app.atsMatchSkills.length > 0 && (
                      <div>
                        <h5 className="text-xs font-semibold uppercase tracking-wider text-emerald-600 mb-2 flex items-center gap-1.5">
                          <CheckCircle size={14} /> Present Traits
                        </h5>
                        <div className="flex flex-wrap gap-2">
                          {app.atsMatchSkills.map(skill => (
                            <span key={skill} className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-md text-xs font-medium">
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    {app.atsMissingSkills && app.atsMissingSkills.length > 0 && (
                      <div>
                        <h5 className="text-xs font-semibold uppercase tracking-wider text-amber-600 mb-2 flex items-center gap-1.5">
                          <Info size={14} /> Absent Traits
                        </h5>
                        <div className="flex flex-wrap gap-2">
                          {app.atsMissingSkills.map(skill => (
                            <span key={skill} className="bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-1 rounded-md text-xs font-medium">
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
