import React, { useState } from 'react';
import { useAppContext } from '../../store/AppContext';
import { TalentIntelligence } from '../TalentIntelligence';
import { PlusCircle, Search, Filter, Briefcase, Users, CheckCircle, ChevronRight, X, Download, MessageSquare } from 'lucide-react';
import { Job, Application, StudentProfile } from '../../types';
import { PostJobModal } from './PostJobModal';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';

export const PlacementDashboard: React.FC = () => {
  const { jobs, applications, students, currentUser, updateApplicationStatus } = useAppContext();
  const [selectedJob, setSelectedJob] = useState<string | null>(jobs[0]?.id || null);
  const [isAddingJob, setIsAddingJob] = useState(false);
  const [feedbackAppId, setFeedbackAppId] = useState<string | null>(null);
  const [feedbackText, setFeedbackText] = useState('');
  const [filterQuery, setFilterQuery] = useState('');
  const [filterDept, setFilterDept] = useState('');
  const [filterMinSrs, setFilterMinSrs] = useState(0);

  const activeJob = jobs.find(j => j.id === selectedJob);
  const jobApps = applications.filter(a => a.jobId === selectedJob);

  const departmentOptions = Array.from(new Set(students.map(s => s.department).filter(Boolean))).sort();

  const matchesFilters = (app: Application) => {
    const student = students.find(s => s.id === app.studentId);
    if (!student) return false;
    if (filterDept && student.department !== filterDept) return false;
    if (student.srsScore < filterMinSrs) return false;
    if (filterQuery && !student.name.toLowerCase().includes(filterQuery.toLowerCase())) return false;
    return true;
  };
  const filtersActive = !!filterQuery || !!filterDept || filterMinSrs > 0;

  const exportCandidates = () => {
    if (!activeJob) return;

    // Build CSV content
    const headers = ['Name', 'Email', 'Roll Number', 'Department', 'SRS Score', 'Status', 'Resume URL'];
    
    const rows = jobApps.map(app => {
      const student = students.find(s => s.id === app.studentId);
      if (!student) return null;
      return [
        student.name,
        student.email,
        student.rollNumber || 'N/A',
        student.department || 'N/A',
        student.srsScore,
        app.status,
        student.resumeUrl || 'Not Uploaded'
      ].map(val => `"${val}"`).join(','); 
    }).filter(row => row !== null);

    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${activeJob.company.replace(/\s+/g, '_')}_Candidates.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const saveFeedback = async () => {
    if (feedbackAppId && activeJob) {
       const appRef = doc(db, 'applications', feedbackAppId);
       await updateDoc(appRef, { feedback: feedbackText });
       setFeedbackAppId(null);
       setFeedbackText('');
    }
  };

  const handleDragStart = (e: React.DragEvent, appId: string) => {
    e.dataTransfer.setData('appId', appId);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent, step: string) => {
    e.preventDefault();
    const appId = e.dataTransfer.getData('appId');
    if (appId && activeJob) {
      updateApplicationStatus(activeJob.id, appId, step);
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {isAddingJob && <PostJobModal onClose={() => setIsAddingJob(false)} />}
      
      {feedbackAppId && (
        <div className="fixed inset-0 bg-stone-900/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
             <div className="p-4 border-b border-stone-100 flex justify-between items-center">
               <h3 className="font-semibold">Candidate Feedback</h3>
               <button onClick={() => setFeedbackAppId(null)} className="text-stone-400 hover:text-stone-600"><X size={18}/></button>
             </div>
             <div className="p-4">
               <textarea 
                 rows={4} 
                 className="w-full border border-stone-200 rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                 placeholder="Leave feedback for the candidate..."
                 value={feedbackText}
                 onChange={e => setFeedbackText(e.target.value)}
               />
             </div>
             <div className="p-4 bg-stone-50 border-t border-stone-100 flex justify-end gap-2">
               <button onClick={() => setFeedbackAppId(null)} className="px-4 py-2 text-sm text-stone-600 hover:bg-stone-100 rounded-lg">Cancel</button>
               <button onClick={saveFeedback} className="px-4 py-2 text-sm text-white bg-brand-700 hover:bg-brand-800 rounded-lg">Save Feedback</button>
             </div>
          </div>
        </div>
      )}

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-stone-200 pb-6">
        <div>
          <h2 className="text-2xl font-serif font-semibold text-stone-900">Placement Dashboard</h2>
          <p className="text-sm text-stone-500 mt-1">Manage placement drives and candidate pipelines.</p>
        </div>
        {(currentUser.role === 'PLACEMENT' || currentUser.role === 'MASTER_ADMIN' || currentUser.role === 'INSTITUTION_ADMIN') && (
          <button 
            onClick={() => setIsAddingJob(true)}
            className="bg-brand-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-brand-800 transition-colors flex items-center gap-2 shadow-sm"
          >
            <PlusCircle size={16} />
            Post New Drive
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Left Column: Job List */}
        <div className="lg:col-span-1 bg-white border border-stone-100 shadow-sm rounded-2xl flex flex-col h-[700px] overflow-hidden">
          <div className="p-5 border-b border-stone-100 bg-stone-50/50">
            <h3 className="font-semibold text-stone-900 flex items-center gap-2">
              <Briefcase size={18} className="text-brand-700" />
              Active Drives
            </h3>
          </div>
          <div className="overflow-y-auto flex-1 p-2 space-y-1">
            {jobs.map(job => (
              <button
                key={job.id}
                onClick={() => setSelectedJob(job.id)}
                className={`w-full text-left p-4 rounded-xl transition-all border ${
                  selectedJob === job.id 
                    ? 'border-brand-200 bg-brand-50 text-brand-900 shadow-sm' 
                    : 'border-transparent hover:bg-stone-50 text-stone-700'
                }`}
              >
                <div className="relative z-10">
                  <div className="flex items-center justify-between gap-2">
                    <div className={`font-semibold text-base ${selectedJob === job.id ? 'text-brand-900' : 'text-stone-900'}`}>{job.company}</div>
                    {job.status === 'CLOSED' && (
                      <span className="text-[10px] font-bold uppercase tracking-wide text-stone-400 bg-stone-100 px-1.5 py-0.5 rounded shrink-0">Closed</span>
                    )}
                  </div>
                  <div className={`text-sm mt-0.5 mb-2 ${selectedJob === job.id ? 'text-brand-800' : 'text-stone-500'}`}>{job.title}</div>
                  
                  {job.aiKeywords && job.aiKeywords.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      {job.aiKeywords.slice(0, 3).map(k => (
                        <span key={k} className="px-1.5 py-0.5 bg-purple-50 text-purple-700 text-[10px] uppercase font-bold tracking-wider rounded border border-purple-100">{k}</span>
                      ))}
                    </div>
                  )}

                  <div className="mt-4 flex items-center justify-between">
                    <span className={`text-xs font-medium flex items-center gap-1.5 ${selectedJob === job.id ? 'text-brand-900' : 'text-stone-500'}`}>
                      <Users size={14} />
                      {applications.filter(a => a.jobId === job.id).length} Applicants
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Right Column: Pipeline Kanban */}
        <div className="lg:col-span-3 flex flex-col gap-6">
          {activeJob ? (
            <>
              {/* ATS Section */}
              <TalentIntelligence jobId={activeJob.id} />

              {/* Kanban Section */}
              <div className="bg-white border border-stone-100 shadow-sm rounded-2xl flex flex-col overflow-hidden min-h-[500px]">
                <div className="p-6 border-b border-stone-100 bg-stone-50/50 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h3 className="text-lg font-semibold text-stone-900">{activeJob.company} Pipeline</h3>
                    <p className="text-sm text-stone-500 mt-1">Managing {jobApps.length} candidates across {activeJob.customSteps.length} stages.</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => updateDoc(doc(db, 'jobs', activeJob.id), { status: activeJob.status === 'OPEN' ? 'CLOSED' : 'OPEN' })}
                      className={`flex items-center gap-1.5 px-3 py-1.5 border text-xs font-medium rounded-lg transition-colors shadow-sm ${
                        activeJob.status === 'OPEN'
                          ? 'bg-white border-stone-200 text-stone-700 hover:bg-stone-50'
                          : 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                      }`}
                    >
                      {activeJob.status === 'OPEN' ? 'Close Drive' : 'Reopen Drive'}
                    </button>
                    <button 
                      onClick={exportCandidates}
                      disabled={jobApps.length === 0}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-stone-200 text-stone-700 text-xs font-medium rounded-lg hover:bg-stone-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                    >
                      <Download size={14} />
                      Export (CSV)
                    </button>
                  </div>
                </div>

                <div className="px-6 py-4 border-b border-stone-100 bg-white flex flex-wrap items-center gap-3">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-400" size={14} />
                    <input
                      type="text" placeholder="Search candidate name" value={filterQuery}
                      onChange={e => setFilterQuery(e.target.value)}
                      className="pl-8 pr-3 py-1.5 border border-stone-200 rounded-lg text-sm w-48 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                    />
                  </div>
                  <select
                    value={filterDept} onChange={e => setFilterDept(e.target.value)}
                    className="border border-stone-200 rounded-lg text-sm py-1.5 px-2.5 text-stone-700"
                  >
                    <option value="">All departments</option>
                    {departmentOptions.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                  <div className="flex items-center gap-2 text-sm text-stone-600">
                    <Filter size={14} className="text-stone-400" />
                    Min SRS
                    <input
                      type="number" min={0} max={100} value={filterMinSrs}
                      onChange={e => setFilterMinSrs(Number(e.target.value))}
                      className="w-16 border border-stone-200 rounded-lg text-sm py-1.5 px-2 text-center"
                    />
                  </div>
                  {filtersActive && (
                    <button
                      onClick={() => { setFilterQuery(''); setFilterDept(''); setFilterMinSrs(0); }}
                      className="text-xs font-medium text-brand-700 hover:text-brand-900"
                    >
                      Clear filters
                    </button>
                  )}
                </div>

                <div className="flex-1 overflow-x-auto p-6 bg-stone-50/30">
                  <div className="flex gap-4 h-full min-h-[400px]">
                     {activeJob.customSteps.map(step => {
                       const stepApps = jobApps.filter(a => a.status === step && matchesFilters(a));
                       return (
                         <div 
                           key={step} 
                           className="flex-shrink-0 w-80 bg-stone-100/50 border border-stone-200 rounded-xl flex flex-col"
                           onDragOver={handleDragOver}
                           onDrop={(e) => handleDrop(e, step)}
                         >
                            <div className="p-3 border-b border-stone-200 flex justify-between items-center bg-stone-50 rounded-t-xl">
                              <h4 className="font-medium text-stone-700">{step}</h4>
                              <span className="text-xs bg-white text-stone-500 px-2.5 py-1 rounded-full border border-stone-200 shadow-sm">{stepApps.length}</span>
                            </div>
                            <div className="flex-1 p-3 space-y-3 overflow-y-auto">
                               {stepApps.map(app => {
                                 const student = students.find(s => s.id === app.studentId);
                                 if(!student) return null;
                                 return (
                                   <div 
                                     key={app.id} 
                                     draggable 
                                     onDragStart={(e) => handleDragStart(e, app.id)}
                                     className="bg-white p-3.5 rounded-lg border border-stone-200 shadow-sm cursor-grab hover:border-brand-300 transition-colors"
                                   >
                                      <div className="flex justify-between items-start mb-2">
                                        <div className="font-semibold text-stone-900 text-sm">{student.name}</div>
                                        <div className="text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">SRS: {student.srsScore}</div>
                                      </div>
                                      <div className="text-xs text-stone-500 mb-3">{student.department?.split(' ')[0]}</div>

                                      {app.answers && Object.keys(app.answers).length > 0 && activeJob.customFields && (
                                        <details className="mb-3 -mt-1">
                                          <summary className="text-xs font-medium text-brand-700 cursor-pointer select-none">
                                            {Object.keys(app.answers).length} response{Object.keys(app.answers).length === 1 ? '' : 's'}
                                          </summary>
                                          <div className="mt-2 space-y-1.5 pl-2 border-l-2 border-stone-100">
                                            {activeJob.customFields.filter(f => app.answers?.[f.id]).map(f => (
                                              <div key={f.id} className="text-xs">
                                                <span className="text-stone-400">{f.label}: </span>
                                                {f.type === 'file' ? (
                                                  <a href={app.answers![f.id]} target="_blank" rel="noopener noreferrer" className="text-brand-700 hover:underline font-medium">View file</a>
                                                ) : (
                                                  <span className="text-stone-700 font-medium">{app.answers![f.id]}</span>
                                                )}
                                              </div>
                                            ))}
                                          </div>
                                        </details>
                                      )}

                                      <div className="flex items-center justify-between border-t border-stone-50 pt-3">
                                         {(app.resumeUrl || student.resumeUrl) ? (
                                           <a href={app.resumeUrl || student.resumeUrl} target="_blank" rel="noopener noreferrer" className="text-brand-700 hover:text-brand-900 text-xs font-medium flex items-center gap-1 truncate max-w-[140px]" title={app.resumeUrl ? "Tailored Resume" : "Default Profile Resume"}>
                                             <Download size={12} className="shrink-0" /> {(app.resumeFileName || student.resumeFileName) || (app.resumeUrl ? 'Tailored Resume' : 'Resume')}
                                           </a>
                                         ) : <span className="text-xs text-stone-400">No Resume</span>}

                                         <button 
                                           onClick={() => {
                                             setFeedbackAppId(app.id);
                                             setFeedbackText(app.feedback || '');
                                           }}
                                           className={`text-xs flex items-center gap-1 font-medium ${app.feedback ? 'text-amber-600' : 'text-stone-500 hover:text-stone-700'}`}
                                         >
                                            <MessageSquare size={13} /> Feedback
                                         </button>
                                      </div>
                                   </div>
                                 );
                               })}
                            </div>
                         </div>
                       );
                     })}
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="bg-white border border-stone-100 shadow-sm rounded-2xl h-[700px] flex flex-col items-center justify-center text-stone-400">
              <Briefcase size={48} strokeWidth={1.5} className="mb-4 text-stone-300" />
              <p className="text-sm font-medium text-stone-500">Select a drive to view intelligence</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
