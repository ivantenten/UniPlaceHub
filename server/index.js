// UniPlace Hub trusted backend.
//
// Two jobs, both things the browser must never be trusted to do itself:
//   1. Turn a freshly-signed-in Google account into a real users/{uid} (and,
//      for students, students/{uid}) document - by looking up a StaffInvite
//      or RosterEntry that an admin created earlier, using the Firebase
//      Admin SDK, which bypasses firestore.rules entirely. The client has
//      NO write access to create these documents - see firestore.rules.
//   2. Hold the GEMINI_API_KEY and make the actual Gemini calls, so the key
//      never ships inside the browser bundle.
//
// Run with: node server/index.js  (after `npm run build` for production,
// or alongside `npm run dev` for local development - see README.md)

import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { initializeApp, cert, applicationDefault } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { GoogleGenAI } from '@google/genai';
import firebaseConfig from '../firebase-applet-config.json' with { type: 'json' };

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 8787;
const MASTER_ADMIN_EMAIL = process.env.MASTER_ADMIN_EMAIL || 'mail2viswakesh@gmail.com';
// Keep this on while you're trying the app out. Turn it off (set to "false")
// once real invites/roster rows are the only intended way in.
const ALLOW_SELF_SERVE_SIGNUP = process.env.ALLOW_SELF_SERVE_SIGNUP !== 'false';

// ---------- Firebase Admin (bypasses Firestore rules - server-trust only) ----------
function loadCredential() {
  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    return cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON));
  }
  // GOOGLE_APPLICATION_CREDENTIALS (a file path) or Cloud Run's built-in
  // service identity are both picked up automatically by applicationDefault().
  return applicationDefault();
}

const adminApp = initializeApp({
  credential: loadCredential(),
  projectId: firebaseConfig.projectId,
});
const auth = getAuth(adminApp);
const db = getFirestore(adminApp, firebaseConfig.firestoreDatabaseId);

// ---------- Gemini (key lives only here) ----------
// gemini-2.5-flash is on Google's deprecation list for mid-2026 - pointed at
// the current GA flash model instead. Override via env if Google ships a
// newer one again; don't let this drift back to a hardcoded retiring id.
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash';
const genai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

const app = express();
app.use(cors());
app.use(express.json({ limit: '256kb' }));

async function requireUser(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Missing Authorization bearer token.' });
  try {
    req.user = await auth.verifyIdToken(token);
    next();
  } catch (err) {
    res.status(401).json({ error: 'Invalid or expired session. Please sign in again.' });
  }
}

// =====================================================================
// POST /api/bootstrap
// Idempotent. Call right after sign-in. Resolves (and if necessary
// creates) the caller's role + institution from an invite or roster row.
// =====================================================================
app.post('/api/bootstrap', requireUser, async (req, res) => {
  const { uid, email, name, email_verified } = req.user;
  if (!email_verified) return res.status(403).json({ error: 'Email not verified by your identity provider.' });

  try {
    const userRef = db.collection('users').doc(uid);
    const existing = await userRef.get();
    if (existing.exists) {
      return res.json({ ...existing.data(), isNew: false });
    }

    // 1) A staff invite (Institution Admin / Placement / Faculty) waiting on this email?
    const inviteSnap = await db.collection('invites')
      .where('email', '==', email).where('status', '==', 'pending').limit(1).get();

    if (!inviteSnap.empty) {
      const inviteDoc = inviteSnap.docs[0];
      const invite = inviteDoc.data();
      const userData = {
        name: name || invite.email.split('@')[0],
        email,
        role: invite.role,
        institutionId: invite.institutionId,
        createdAt: FieldValue.serverTimestamp(),
      };
      const batch = db.batch();
      batch.set(userRef, userData);
      batch.update(inviteDoc.ref, { status: 'claimed', claimedAt: FieldValue.serverTimestamp() });
      await batch.commit();
      return res.json({ ...userData, isNew: true });
    }

    // 2) A CSV-imported student roster row waiting on this email?
    const rosterSnap = await db.collection('roster')
      .where('email', '==', email).where('status', '==', 'pending').limit(1).get();

    if (!rosterSnap.empty) {
      const rosterDoc = rosterSnap.docs[0];
      const roster = rosterDoc.data();
      const userData = {
        name: roster.name || name || email.split('@')[0],
        email,
        role: 'STUDENT',
        institutionId: roster.institutionId,
        createdAt: FieldValue.serverTimestamp(),
      };
      const studentData = {
        ...userData,
        rollNumber: roster.rollNumber,
        department: roster.department,
        scores: { technical: 0, communication: 0, behavioral: 0, certifications: 0 },
        srsScore: 0,
        yellowCards: 0,
        redCards: 0,
        isBanned: false,
        skills: [],
      };
      const batch = db.batch();
      batch.set(userRef, userData);
      batch.set(db.collection('students').doc(uid), studentData);
      batch.update(rosterDoc.ref, { status: 'claimed', claimedAt: FieldValue.serverTimestamp() });
      await batch.commit();
      return res.json({ ...userData, isNew: true });
    }

    // 3) The one hard-seeded root account.
    if (email === MASTER_ADMIN_EMAIL) {
      const userData = { name: name || 'Master Admin', email, role: 'MASTER_ADMIN', institutionId: null, createdAt: FieldValue.serverTimestamp() };
      await userRef.set(userData);
      return res.json({ ...userData, isNew: true });
    }

    // 4) Nobody was expecting this email.
    if (!ALLOW_SELF_SERVE_SIGNUP) {
      return res.status(403).json({ error: 'No invite or student roster entry found for this email. Ask your placement office to add you, then sign in again.' });
    }

    const userData = { name: name || email.split('@')[0], email, role: 'STUDENT', institutionId: null, createdAt: FieldValue.serverTimestamp() };
    const studentData = {
      ...userData,
      rollNumber: 'UNASSIGNED', department: 'Unassigned',
      scores: { technical: 0, communication: 0, behavioral: 0, certifications: 0 },
      srsScore: 0, yellowCards: 0, redCards: 0, isBanned: false, skills: [],
    };
    const batch = db.batch();
    batch.set(userRef, userData);
    batch.set(db.collection('students').doc(uid), studentData);
    await batch.commit();
    return res.json({ ...userData, isNew: true, unassigned: true });
  } catch (err) {
    console.error('bootstrap failed', err);
    res.status(500).json({ error: 'Could not set up your account. Please try again.' });
  }
});

// =====================================================================
// POST /api/extract-skills  { description }
// =====================================================================
app.post('/api/extract-skills', requireUser, async (req, res) => {
  const description = (req.body?.description || '').slice(0, 6000);
  if (!description.trim()) return res.json({ skills: [] });
  try {
    const response = await genai.models.generateContent({
      model: GEMINI_MODEL,
      contents: `Extract the top 5 to 10 most important technical and soft skills from this job description. Return ONLY a comma-separated list of short keywords, nothing else.\n\nJob Description:\n${description}`,
    });
    const text = response.text || '';
    const skills = text.split(',').map(s => s.trim()).filter(Boolean).slice(0, 10);
    res.json({ skills });
  } catch (err) {
    console.error('extract-skills failed', err);
    res.json({ skills: [] }); // never block job posting just because the AI step hiccuped
  }
});

// =====================================================================
// POST /api/match-analysis  { jobId }
// Caller is always analysed against the job as THEMSELVES (uid from the
// verified token) - never an arbitrary student id, so this doubles as the
// fix for "Impersonated Application"-style AI score spoofing too.
// =====================================================================
app.post('/api/match-analysis', requireUser, async (req, res) => {
  const fallback = {
    matchPercentage: 50,
    reason: 'AI analysis is temporarily unavailable. A placement team member will review this application manually.',
    matchedSkills: [],
    missingSkills: [],
  };
  try {
    const { jobId } = req.body || {};
    const [studentSnap, jobSnap] = await Promise.all([
      db.collection('students').doc(req.user.uid).get(),
      db.collection('jobs').doc(jobId).get(),
    ]);
    if (!studentSnap.exists || !jobSnap.exists) return res.json(fallback);
    const student = studentSnap.data();
    const job = jobSnap.data();

    const prompt = `You are a campus recruitment analyst. Compare this candidate to this job and respond with ONLY raw JSON (no markdown fences), matching exactly this shape:
{"matchPercentage": <integer 0-100>, "reason": "<2-3 sentence synthesis>", "matchedSkills": ["..."], "missingSkills": ["..."]}

Job title: ${job.title}
Company: ${job.company}
Job description: ${(job.description || '').slice(0, 3000)}
Required skills: ${(job.requirements?.skills || []).join(', ')}

Candidate department: ${student.department}
Candidate self-reported skills: ${(student.skills || []).join(', ') || 'none listed'}
Candidate readiness sub-scores (0-100): technical ${student.scores?.technical}, communication ${student.scores?.communication}, behavioral ${student.scores?.behavioral}, certifications ${student.scores?.certifications}`;

    const response = await genai.models.generateContent({ model: GEMINI_MODEL, contents: prompt });
    const raw = (response.text || '').trim().replace(/^```json/i, '').replace(/```$/, '').trim();
    const parsed = JSON.parse(raw);
    res.json({
      matchPercentage: Math.max(0, Math.min(100, Number(parsed.matchPercentage) || 50)),
      reason: String(parsed.reason || fallback.reason).slice(0, 800),
      matchedSkills: Array.isArray(parsed.matchedSkills) ? parsed.matchedSkills.slice(0, 12) : [],
      missingSkills: Array.isArray(parsed.missingSkills) ? parsed.missingSkills.slice(0, 12) : [],
    });
  } catch (err) {
    console.error('match-analysis failed', err);
    res.json(fallback);
  }
});

// ---------- serve the built frontend in production ----------
const distDir = path.resolve(__dirname, '..', 'dist');
app.use(express.static(distDir));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) return next();
  res.sendFile(path.join(distDir, 'index.html'), err => { if (err) next(); });
});

app.listen(PORT, () => {
  console.log(`UniPlace Hub server listening on port ${PORT}`);
});
