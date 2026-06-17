export type Role = 'MASTER_ADMIN' | 'INSTITUTION_ADMIN' | 'PLACEMENT' | 'FACULTY' | 'STUDENT';

// Firestore returns a real Timestamp object (with .toDate()/.toMillis()) for
// any field written with serverTimestamp() - which is every createdAt/appliedAt
// below. It's briefly `null` in the local cache right after a write, before
// the server has acknowledged it. Always read these through formatTimestamp().
export type FirestoreTimestamp = { toDate: () => Date; toMillis: () => number } | null;

// A user with no institutionId yet is unassigned and sees the "pending" screen
// until a Master/Institution Admin invites them or imports their roll number.
export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  institutionId?: string | null;
  avatar?: string;
}

export interface StudentProfile extends User {
  rollNumber: string;
  department: string;
  scores: {
    technical: number;
    communication: number;
    behavioral: number;
    certifications: number;
  };
  srsScore: number;
  yellowCards: number;
  redCards: number;
  isBanned: boolean;
  resumeUrl?: string;
  resumeFileName?: string;
  phone?: string;
  linkedinUrl?: string;
  portfolioUrl?: string;
  skills: string[];
}

// A field a recruiter can require on top of the default profile - e.g.
// "Why this role?" (text) or "Portfolio PDF" (file). Defined per-job by
// whoever posts it.
export interface JobCustomField {
  id: string;
  label: string;
  type: 'text' | 'file';
  required: boolean;
}

export interface Job {
  id: string;
  title: string;
  company: string;
  description: string;
  location?: string;
  salaryPackage?: string;
  aiKeywords?: string[];
  requirements: {
    minSrs: number;
    departments: string[];
    skills: string[];
  };
  postedBy: string; 
  postedByName: string; 
  authorRole: Role;
  institutionId: string | null; // null = global, multi-institution drive (Master Admin only)
  createdAt: FirestoreTimestamp;
  customSteps: string[];
  status: 'OPEN' | 'CLOSED';
  customFields?: JobCustomField[];
}

export interface Application {
  id: string;
  jobId: string;
  studentId: string;
  institutionId: string | null;
  status: string; 
  appliedAt: FirestoreTimestamp;
  atsMatchPercentage?: number;
  atsMatchReason?: string;
  atsMatchSkills?: string[];
  atsMissingSkills?: string[];
  feedback?: string;
  resumeUrl?: string;
  resumeFileName?: string;
  answers?: Record<string, string>; // JobCustomField.id -> text value or uploaded file URL
}

export interface Notice {
  id: string;
  title: string;
  content: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  postedBy: string;
  postedByName: string;
  institutionId: string | null; // null = visible to every institution
  createdAt: FirestoreTimestamp;
}

export interface MockInterviewResult {
  id: string;
  studentId: string;
  jobId: string;
  score: number;
  feedback: string;
  date: string;
}

// --- Onboarding / tenant provisioning entities ---

export interface Institution {
  id: string;
  name: string;
  domain: string; // e.g. "nshm.edu.in" - informational, not auth-enforced
  createdAt: FirestoreTimestamp;
  createdBy: string;
}

// Created by a Master/Institution Admin so a named person becomes
// INSTITUTION_ADMIN / PLACEMENT / FACULTY the moment they sign in with that email.
export interface StaffInvite {
  id: string;
  email: string;
  role: Role;
  institutionId: string;
  status: 'pending' | 'claimed';
  createdBy: string;
  createdByName: string;
  createdAt: FirestoreTimestamp;
  claimedAt?: string;
}

// One row per CSV-imported student. Claimed automatically the first time
// that email signs in with Google, which creates their real students/{uid} doc.
export interface RosterEntry {
  id: string;
  email: string;
  rollNumber: string;
  name: string;
  department: string;
  institutionId: string;
  status: 'pending' | 'claimed';
  createdBy: string;
  createdAt: FirestoreTimestamp;
  claimedAt?: string;
}
