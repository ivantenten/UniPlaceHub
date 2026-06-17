import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, StudentProfile, Job, Application, Notice, Role, Institution, StaffInvite, RosterEntry } from '../types';
import { calculateSRS } from '../lib/utils';
import { getMatchAnalysis } from '../lib/gemini';
import { apiPost, ApiError } from '../lib/api';
import { auth, db, loginWithGoogle, logout as firebaseLogout } from '../lib/firebase';
import {
  collection, doc, updateDoc, addDoc, deleteDoc,
  onSnapshot, query, where, orderBy, serverTimestamp, writeBatch
} from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';

function mergeById<T extends { id: string }>(...lists: T[][]): T[] {
  const map = new Map<string, T>();
  lists.forEach(list => list.forEach(item => map.set(item.id, item)));
  return Array.from(map.values());
}

interface AppContextType {
  currentUser: User | null;
  loading: boolean;
  bootstrapError: string | null;
  login: () => Promise<void>;
  logout: () => Promise<void>;

  students: StudentProfile[];
  jobs: Job[];
  applications: Application[];
  notices: Notice[];
  institutions: Institution[];
  invites: StaffInvite[];
  roster: RosterEntry[];

  updateStudentScore: (id: string, scores: StudentProfile['scores']) => Promise<void>;
  updateStudentProfile: (id: string, data: { department: string; scores: StudentProfile['scores']; yellowCards: number; redCards: number }) => Promise<void>;
  updateMyProfile: (data: { phone?: string; linkedinUrl?: string; portfolioUrl?: string; resumeUrl?: string; resumeFileName?: string; skills?: string[] }) => Promise<void>;
  addNotice: (notice: Partial<Notice> & { postAsGlobal?: boolean }) => Promise<void>;
  addJob: (job: Partial<Job> & { postAsGlobal?: boolean }) => Promise<void>;
  applyForJob: (jobId: string, studentId: string, extra?: { answers?: Record<string, string>; resumeUrl?: string; resumeFileName?: string }) => Promise<string>;
  updateApplicationStatus: (jobId: string, appId: string, status: string) => Promise<void>;

  createInstitution: (name: string, domain: string) => Promise<void>;
  inviteStaff: (email: string, role: Role, institutionId: string) => Promise<void>;
  importRoster: (rows: { email: string; rollNumber: string; name: string; department: string }[], institutionId: string) => Promise<number>;
  cancelInvite: (id: string) => Promise<void>;
  cancelRosterEntry: (id: string) => Promise<void>;
  bulkSyncScores: (rows: { rollNumber: string; technical: number; communication: number; behavioral: number; certifications: number }[]) => Promise<{ updated: number; notFound: string[]; duplicatesResolved: string[] }>;
}

export const AppContext = createContext<AppContextType | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [bootstrapError, setBootstrapError] = useState<string | null>(null);

  const [students, setStudents] = useState<StudentProfile[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [invites, setInvites] = useState<StaffInvite[]>([]);
  const [roster, setRoster] = useState<RosterEntry[]>([]);

  // 1. Auth -> server-side bootstrap (resolves role/institution from an invite
  //    or roster row via the Admin SDK) -> live subscription to our own user doc.
  useEffect(() => {
    let unsubUserDoc: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      if (unsubUserDoc) { unsubUserDoc(); unsubUserDoc = null; }

      if (!firebaseUser) {
        setCurrentUser(null);
        setBootstrapError(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        await apiPost('/api/bootstrap', {});
        setBootstrapError(null);
        unsubUserDoc = onSnapshot(doc(db, 'users', firebaseUser.uid), (snap) => {
          if (snap.exists()) {
            const d = snap.data() as any;
            setCurrentUser({
              id: firebaseUser.uid,
              name: d.name || firebaseUser.displayName || 'User',
              email: d.email || firebaseUser.email || '',
              role: d.role,
              institutionId: d.institutionId ?? null,
            });
          }
          setLoading(false);
        });
      } catch (e) {
        setBootstrapError(e instanceof ApiError ? e.message : 'Could not set up your account. Please try again.');
        setCurrentUser(null);
        setLoading(false);
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubUserDoc) unsubUserDoc();
    };
  }, []);

  // 2. Institution-scoped data subscriptions.
  useEffect(() => {
    if (!currentUser) {
      setStudents([]); setJobs([]); setApplications([]); setNotices([]);
      setInstitutions([]); setInvites([]); setRoster([]);
      return;
    }

    const isMaster = currentUser.role === 'MASTER_ADMIN';
    const isStaff = ['MASTER_ADMIN', 'INSTITUTION_ADMIN', 'PLACEMENT', 'FACULTY'].includes(currentUser.role);
    const myInstitutionId = currentUser.institutionId ?? null;
    const unsubs: Array<() => void> = [];

    // --- students: staff get an institution-scoped directory; students get just themselves ---
    if (isStaff) {
      const studentsQuery = isMaster
        ? collection(db, 'students')
        : query(collection(db, 'students'), where('institutionId', '==', myInstitutionId));
      unsubs.push(onSnapshot(studentsQuery, (snap) => {
        setStudents(snap.docs.map(d => ({ id: d.id, ...d.data() } as StudentProfile)));
      }));
    } else {
      unsubs.push(onSnapshot(doc(db, 'students', currentUser.id), (snap) => {
        setStudents(snap.exists() ? [{ id: snap.id, ...snap.data() } as StudentProfile] : []);
      }));
    }

    // --- jobs: own institution + global multi-institution drives ---
    if (isMaster) {
      unsubs.push(onSnapshot(query(collection(db, 'jobs'), orderBy('createdAt', 'desc')), (snap) => {
        setJobs(snap.docs.map(d => ({ id: d.id, ...d.data() } as Job)));
      }));
    } else {
      let ownJobs: Job[] = [], globalJobs: Job[] = [];
      const publish = () => setJobs(mergeById(ownJobs, globalJobs));
      unsubs.push(onSnapshot(query(collection(db, 'jobs'), where('institutionId', '==', myInstitutionId)), (snap) => {
        ownJobs = snap.docs.map(d => ({ id: d.id, ...d.data() } as Job)); publish();
      }));
      if (myInstitutionId !== null) {
        unsubs.push(onSnapshot(query(collection(db, 'jobs'), where('institutionId', '==', null)), (snap) => {
          globalJobs = snap.docs.map(d => ({ id: d.id, ...d.data() } as Job)); publish();
        }));
      }
    }

    // --- applications: students see their own; staff see their institution's ---
    if (isMaster) {
      unsubs.push(onSnapshot(collection(db, 'applications'), (snap) => {
        setApplications(snap.docs.map(d => ({ id: d.id, ...d.data() } as Application)));
      }));
    } else if (isStaff) {
      unsubs.push(onSnapshot(query(collection(db, 'applications'), where('institutionId', '==', myInstitutionId)), (snap) => {
        setApplications(snap.docs.map(d => ({ id: d.id, ...d.data() } as Application)));
      }));
    } else {
      unsubs.push(onSnapshot(query(collection(db, 'applications'), where('studentId', '==', currentUser.id)), (snap) => {
        setApplications(snap.docs.map(d => ({ id: d.id, ...d.data() } as Application)));
      }));
    }

    // --- notices: own institution + global announcements ---
    if (isMaster) {
      unsubs.push(onSnapshot(collection(db, 'notices'), (snap) => {
        setNotices(snap.docs.map(d => ({ id: d.id, ...d.data() } as Notice)));
      }));
    } else {
      let ownNotices: Notice[] = [], globalNotices: Notice[] = [];
      const publish = () => setNotices(mergeById(ownNotices, globalNotices));
      unsubs.push(onSnapshot(query(collection(db, 'notices'), where('institutionId', '==', myInstitutionId)), (snap) => {
        ownNotices = snap.docs.map(d => ({ id: d.id, ...d.data() } as Notice)); publish();
      }));
      if (myInstitutionId !== null) {
        unsubs.push(onSnapshot(query(collection(db, 'notices'), where('institutionId', '==', null)), (snap) => {
          globalNotices = snap.docs.map(d => ({ id: d.id, ...d.data() } as Notice)); publish();
        }));
      }
    }

    // --- onboarding collections: staff only ---
    if (isMaster) {
      unsubs.push(onSnapshot(collection(db, 'institutions'), (snap) => {
        setInstitutions(snap.docs.map(d => ({ id: d.id, ...d.data() } as Institution)));
      }));
    }
    if (isStaff) {
      const instFilter = isMaster ? null : myInstitutionId;
      const invitesQuery = instFilter ? query(collection(db, 'invites'), where('institutionId', '==', instFilter)) : collection(db, 'invites');
      const rosterQuery = instFilter ? query(collection(db, 'roster'), where('institutionId', '==', instFilter)) : collection(db, 'roster');
      if (isMaster || myInstitutionId) {
        unsubs.push(onSnapshot(invitesQuery, (snap) => {
          setInvites(snap.docs.map(d => ({ id: d.id, ...d.data() } as StaffInvite)));
        }));
        unsubs.push(onSnapshot(rosterQuery, (snap) => {
          setRoster(snap.docs.map(d => ({ id: d.id, ...d.data() } as RosterEntry)));
        }));
      }
    }

    return () => unsubs.forEach(u => u());
  }, [currentUser]);

  const login = async () => { await loginWithGoogle(); };
  const logout = async () => { await firebaseLogout(); };

  const updateStudentScore = async (id: string, newScores: StudentProfile['scores']) => {
    await updateDoc(doc(db, 'students', id), { scores: newScores, srsScore: calculateSRS(newScores) });
  };

  const updateStudentProfile = async (id: string, data: { department: string; scores: StudentProfile['scores']; yellowCards: number; redCards: number }) => {
    await updateDoc(doc(db, 'students', id), {
      department: data.department,
      scores: data.scores,
      srsScore: calculateSRS(data.scores),
      yellowCards: data.yellowCards,
      redCards: data.redCards,
    });
  };

  const updateMyProfile = async (data: { phone?: string; linkedinUrl?: string; portfolioUrl?: string; resumeUrl?: string; resumeFileName?: string; skills?: string[] }) => {
    if (!currentUser) return;
    const payload: Record<string, unknown> = {};
    // Only send fields actually provided - onlyChanged() in firestore.rules
    // checks the keys present in this write, so undefined keys must be omitted
    // entirely rather than sent as `undefined`.
    (Object.keys(data) as (keyof typeof data)[]).forEach(k => {
      if (data[k] !== undefined) payload[k] = data[k];
    });
    await updateDoc(doc(db, 'students', currentUser.id), payload);
  };

  const addNotice = async (notice: Partial<Notice> & { postAsGlobal?: boolean }) => {
    if (!currentUser) return;
    const institutionId = currentUser.role === 'MASTER_ADMIN' && notice.postAsGlobal ? null : (currentUser.institutionId ?? null);
    await addDoc(collection(db, 'notices'), {
      title: notice.title,
      content: notice.content,
      priority: notice.priority || 'LOW',
      postedBy: currentUser.id,
      postedByName: currentUser.name,
      institutionId,
      createdAt: serverTimestamp(),
    });
  };

  const addJob = async (job: Partial<Job> & { postAsGlobal?: boolean }) => {
    if (!currentUser) return;
    const institutionId = currentUser.role === 'MASTER_ADMIN' && job.postAsGlobal ? null : (currentUser.institutionId ?? null);
    await addDoc(collection(db, 'jobs'), {
      title: job.title,
      company: job.company,
      description: job.description,
      location: job.location || '',
      salaryPackage: job.salaryPackage || '',
      aiKeywords: job.aiKeywords || [],
      requirements: job.requirements,
      postedBy: currentUser.id,
      postedByName: currentUser.name,
      authorRole: currentUser.role,
      institutionId,
      createdAt: serverTimestamp(),
      status: 'OPEN',
      customSteps: job.customSteps || ['Applied', 'Shortlisted', 'Interview', 'Selected', 'Joined'],
      customFields: job.customFields || [],
    });
  };

  const applyForJob = async (jobId: string, studentId: string, extra?: { answers?: Record<string, string>; resumeUrl?: string; resumeFileName?: string }) => {
    const job = jobs.find(j => j.id === jobId);
    const analysis = await getMatchAnalysis(jobId);
    const payload: Record<string, unknown> = {
      jobId,
      studentId,
      institutionId: job?.institutionId ?? null,
      status: 'Applied',
      appliedAt: serverTimestamp(),
      atsMatchPercentage: analysis.matchPercentage,
      atsMatchReason: analysis.reason,
      atsMatchSkills: analysis.matchedSkills,
      atsMissingSkills: analysis.missingSkills,
    };
    if (extra?.answers && Object.keys(extra.answers).length > 0) payload.answers = extra.answers;
    if (extra?.resumeUrl) payload.resumeUrl = extra.resumeUrl;
    if (extra?.resumeFileName) payload.resumeFileName = extra.resumeFileName;
    const ref = await addDoc(collection(db, 'applications'), payload);
    return ref.id;
  };

  const updateApplicationStatus = async (_jobId: string, appId: string, status: string) => {
    await updateDoc(doc(db, 'applications', appId), { status });
  };

  // ---------- onboarding ----------
  const createInstitution = async (name: string, domain: string) => {
    if (!currentUser) return;
    await addDoc(collection(db, 'institutions'), { name, domain, createdAt: serverTimestamp(), createdBy: currentUser.id });
  };

  const inviteStaff = async (email: string, role: Role, institutionId: string) => {
    if (!currentUser) return;
    await addDoc(collection(db, 'invites'), {
      email: email.trim().toLowerCase(),
      role,
      institutionId,
      status: 'pending',
      createdBy: currentUser.id,
      createdByName: currentUser.name,
      createdAt: serverTimestamp(),
    });
  };

  const importRoster = async (rows: { email: string; rollNumber: string; name: string; department: string }[], institutionId: string) => {
    if (!currentUser) return 0;
    let added = 0;
    for (const row of rows) {
      if (!row.email) continue;
      await addDoc(collection(db, 'roster'), {
        email: row.email.trim().toLowerCase(),
        rollNumber: row.rollNumber,
        name: row.name,
        department: row.department,
        institutionId,
        status: 'pending',
        createdBy: currentUser.id,
        createdAt: serverTimestamp(),
      });
      added++;
    }
    return added;
  };

  const cancelInvite = async (id: string) => { await deleteDoc(doc(db, 'invites', id)); };
  const cancelRosterEntry = async (id: string) => { await deleteDoc(doc(db, 'roster', id)); };

  const bulkSyncScores = async (rows: { rollNumber: string; technical: number; communication: number; behavioral: number; certifications: number }[]) => {
    // De-duplicate by roll number first - if the same roll number appears
    // more than once in the batch, the LAST occurrence wins (e.g. a
    // corrected re-export further down the sheet overrides an earlier row).
    const byRoll = new Map<string, typeof rows[number]>();
    const seenMoreThanOnce = new Set<string>();
    for (const row of rows) {
      const key = row.rollNumber.trim().toUpperCase();
      if (!key) continue;
      if (byRoll.has(key)) seenMoreThanOnce.add(key);
      byRoll.set(key, row);
    }

    const rollToStudent = new Map<string, StudentProfile>(students.map(s => [s.rollNumber.trim().toUpperCase(), s] as [string, StudentProfile]));
    const matched: { id: string; scores: StudentProfile['scores'] }[] = [];
    const notFound: string[] = [];

    byRoll.forEach((row, rollKey) => {
      const student = rollToStudent.get(rollKey);
      const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(Number(n) || 0)));
      const scores = {
        technical: clamp(row.technical),
        communication: clamp(row.communication),
        behavioral: clamp(row.behavioral),
        certifications: clamp(row.certifications),
      };
      if (student) matched.push({ id: student.id, scores });
      else notFound.push(row.rollNumber);
    });

    // Firestore batches cap at 500 ops; chunk conservatively at 400.
    for (let i = 0; i < matched.length; i += 400) {
      const chunk = matched.slice(i, i + 400);
      const batch = writeBatch(db);
      chunk.forEach(({ id, scores }) => {
        batch.update(doc(db, 'students', id), { scores, srsScore: calculateSRS(scores) });
      });
      await batch.commit();
    }

    return { updated: matched.length, notFound, duplicatesResolved: Array.from(seenMoreThanOnce) };
  };

  return (
    <AppContext.Provider value={{
      currentUser, loading, bootstrapError, login, logout,
      students, jobs, applications, notices, institutions, invites, roster,
      updateStudentScore, updateStudentProfile, updateMyProfile, addNotice, addJob, applyForJob, updateApplicationStatus,
      createInstitution, inviteStaff, importRoster, cancelInvite, cancelRosterEntry, bulkSyncScores,
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useAppContext must be used within AppProvider");
  return ctx;
};
