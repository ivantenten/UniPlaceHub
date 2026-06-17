import React, { useState } from 'react';
import { useAppContext } from '../../store/AppContext';
import { CheckCircle, AlertCircle, FileText } from 'lucide-react';
import { formatTimestamp } from '../../lib/utils';
import { ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, Radar } from 'recharts';
import { Job } from '../../types';
import { ApplyModal } from '../ApplyModal';

export const StudentDashboard: React.FC = () => {
  const { currentUser, students, jobs, applications } = useAppContext();
  const [applyingForJob, setApplyingForJob] = useState<Job | null>(null);

  const profile = students.find(s => s.id === currentUser.id);

  if (!profile) return <div className="text-sm font-medium text-red-500 p-8">Profile not found. Please contact administration.</div>;

  const radarData = [
    { subject: 'Technical', A: profile.scores.technical, fullMark: 100 },
    { subject: 'Comm.', A: profile.scores.communication, fullMark: 100 },
    { subject: 'Behavioral', A: profile.scores.behavioral, fullMark: 100 },
    { subject: 'Certifications', A: profile.scores.certifications, fullMark: 100 },
  ];

  const myApps = applications.filter(a => a.studentId === profile.id);

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {applyingForJob && (
        <ApplyModal job={applyingForJob} profile={profile} onClose={() => setApplyingForJob(null)} />
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* SRS Card */}
        <div className="md:col-span-2 bg-white rounded-2xl p-8 border border-stone-100 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <div>
              <h2 className="text-lg font-semibold text-stone-900">Student Readiness Score</h2>
              <p className="text-sm text-stone-500 mb-6">Your overall evaluation metric</p>
              <div className="flex items-baseline gap-2">
                <span className="text-7xl font-serif font-semibold text-stone-900 tracking-tight">{profile.srsScore}</span>
                <span className="text-xl font-medium text-stone-400">/ 100</span>
              </div>
            </div>
            
            <div className="text-right flex flex-col items-end">
               <span className="text-sm text-stone-500 font-medium mb-2">Resume</span>
               {profile.resumeUrl ? (
                 <a href={profile.resumeUrl} target="_blank" rel="noopener noreferrer" className="text-brand-700 text-sm font-medium hover:underline flex items-center gap-1.5">
                   <FileText size={14} /> {profile.resumeFileName || 'View resume'}
                 </a>
               ) : (
                 <span className="text-amber-600 text-sm font-medium flex items-center gap-1"><AlertCircle size={14}/> No resume yet</span>
               )}
               <span className="text-xs text-stone-400 mt-1">Manage under My Profile</span>
            </div>
          </div>
          
          <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-6 pt-6 border-t border-stone-100">
            <div>
              <div className="text-sm text-stone-500 mb-1">Technical</div>
              <div className="font-semibold text-stone-900 text-lg">{profile.scores.technical}%</div>
            </div>
            <div>
              <div className="text-sm text-stone-500 mb-1">Communication</div>
              <div className="font-semibold text-stone-900 text-lg">{profile.scores.communication}%</div>
            </div>
            <div>
              <div className="text-sm text-stone-500 mb-1">Behavioral</div>
              <div className="font-semibold text-stone-900 text-lg">{profile.scores.behavioral}%</div>
            </div>
            <div>
              <div className="text-sm text-stone-500 mb-1">Certs</div>
              <div className="font-semibold text-stone-900 text-lg">{profile.scores.certifications}%</div>
            </div>
          </div>
        </div>

        {/* Radar Chart */}
        <div className="bg-white rounded-2xl p-6 border border-stone-100 shadow-sm flex flex-col relative min-h-[300px]">
          <h3 className="text-lg font-semibold text-stone-900">Skills Radar</h3>
          <p className="text-sm text-stone-500 mb-4">Competency breakdown</p>
          <div className="flex-1 -mx-4">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="65%" data={radarData}>
                <PolarGrid stroke="#e7e5e4" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: '#78716c', fontSize: 12 }} />
                <Radar name="Student" dataKey="A" stroke="#6B2230" strokeWidth={2} fill="#9A3F4C" fillOpacity={0.18} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-stone-100 shadow-sm p-6 overflow-hidden flex flex-col">
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-stone-900">Open Opportunities</h3>
            <p className="text-sm text-stone-500">Drives matching your profile</p>
          </div>
          <div className="space-y-3 flex-1 overflow-y-auto">
            {jobs.filter(j => j.status === 'OPEN').map(job => {
              const hasApplied = myApps.some(a => a.jobId === job.id);
              const eligible = profile.srsScore >= job.requirements.minSrs;
              return (
                <div key={job.id} className="border border-stone-100 rounded-xl p-4 flex flex-col md:flex-row gap-4 items-start md:items-center justify-between hover:border-stone-200 transition-colors">
                  <div>
                    <h4 className="text-base font-semibold text-stone-900">{job.title}</h4>
                    <p className="text-sm text-stone-500 mb-2">{job.company}</p>
                    
                    {job.aiKeywords && job.aiKeywords.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mb-3">
                        {job.aiKeywords.slice(0, 3).map(k => (
                          <span key={k} className="px-1.5 py-0.5 bg-purple-50 text-purple-700 text-[10px] uppercase font-bold tracking-wider rounded border border-purple-100">{k}</span>
                        ))}
                        {job.aiKeywords.length > 3 && <span className="text-[10px] text-stone-400 font-medium">+{job.aiKeywords.length - 3} more</span>}
                      </div>
                    )}

                    <div className="flex gap-4">
                      <div className="flex flex-col">
                        <span className="text-xs text-stone-400">Min SRS</span>
                        <span className="text-sm font-medium text-stone-700">{job.requirements.minSrs}</span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-xs text-stone-400">Posted by</span>
                        <span className="text-sm font-medium text-stone-700">{job.postedByName || 'Staff'}</span>
                      </div>
                    </div>
                  </div>
                  <div>
                    {hasApplied ? (
                      <span className="flex items-center gap-1.5 text-sm font-medium text-brand-700 bg-brand-50 px-3 py-1.5 rounded-lg border border-brand-100">
                        <CheckCircle size={16} /> Applied
                      </span>
                    ) : eligible ? (
                      <button 
                        onClick={() => setApplyingForJob(job)}
                        className="bg-stone-900 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-stone-800 transition-colors shadow-sm"
                      >
                        Apply Now
                      </button>
                    ) : (
                      <span className="flex items-center gap-1.5 text-sm font-medium text-amber-600 bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-100">
                        <AlertCircle size={16} /> Ineligible
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
            {jobs.filter(j => j.status === 'OPEN').length === 0 && (
              <div className="text-center py-8 text-stone-400 text-sm">
                No open opportunities available.
              </div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-stone-100 shadow-sm p-6 overflow-hidden flex flex-col">
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-stone-900">My Applications</h3>
            <p className="text-sm text-stone-500">Track your progress</p>
          </div>
          <div className="space-y-3 flex-1 overflow-y-auto">
            {myApps.map(app => {
              const job = jobs.find(j => j.id === app.jobId);
              if (!job) return null;
              return (
                <div key={app.id} className="border border-stone-100 rounded-xl p-4 flex flex-col hover:border-stone-200 transition-colors">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h4 className="text-base font-semibold text-stone-900">{job.title}</h4>
                      <p className="text-sm text-stone-500">{job.company}</p>
                    </div>
                    <span className="bg-stone-50 border border-stone-200 px-3 py-1 rounded-full text-xs font-medium text-stone-700">
                      {app.status}
                    </span>
                  </div>
                  <div className="flex gap-4 mt-1 border-t border-stone-50 pt-3">
                    <div className="flex flex-col">
                      <span className="text-xs text-stone-400 mb-0.5">Applied on</span>
                      <span className="text-sm font-medium text-stone-700">{formatTimestamp(app.appliedAt)}</span>
                    </div>
                  </div>
                  
                  {app.feedback && (
                    <div className="mt-3 p-3 rounded-lg border border-amber-100 bg-amber-50 text-amber-800 text-sm font-medium flex items-start gap-2">
                       <AlertCircle size={16} className="mt-0.5 flex-shrink-0"/> 
                       <div className="flex flex-col">
                         <span className="text-xs font-bold uppercase tracking-wider mb-0.5">Placement Team Feedback</span>
                         <span className="text-amber-900 leading-snug">{app.feedback}</span>
                       </div>
                    </div>
                  )}

                  {(app.status === 'Shortlisted' || app.status === 'Interview') && (
                    <div className="mt-3 p-3 rounded-lg border border-brand-100 bg-brand-50 text-brand-800 text-sm font-medium flex items-center gap-2">
                       <CheckCircle size={16}/> Congratulations! You are moving forward.
                    </div>
                  )}
                </div>
              );
            })}
            {myApps.length === 0 && (
              <div className="text-center py-8 text-stone-400 text-sm">
                You haven't applied to any drives yet.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

