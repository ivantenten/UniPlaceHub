# UniPlace Hub

A multi-tenant student placement readiness and governance platform: role-based
dashboards for Master Admins, Institution Admins, Placement Teams, Faculty,
and Students, built on Firebase (Auth + Firestore) with a small trusted
Express backend for account onboarding and Gemini-powered candidate matching.

This app is **two processes**, not one:

1. **Vite** — serves the React frontend (`npm run dev`, port 3000).
2. **Express** (`server/`) — the only thing that holds your Gemini API key and
   your Firebase Admin credentials. It resolves a new sign-in into a real
   account (via an invite or a CSV roster row) and makes all Gemini calls, so
   neither secret ever reaches the browser.

In dev, Vite proxies `/api/*` to Express automatically (see `vite.config.ts`).
In production, Express serves the built frontend *and* the API from one port.

## 1. One-time Firebase setup

You already have a Firebase project wired up (`firebase-applet-config.json`).
You still need to do this once, from the [Firebase Console](https://console.firebase.google.com):

1. **Enable Google sign-in**: Authentication → Sign-in method → Google.
2. **Create the Firestore database** (if not already created) — match the
   `firestoreDatabaseId` in `firebase-applet-config.json`.
3. **Deploy the security rules**: both `firestore.rules` and `storage.rules` — paste each into its respective Rules tab in the console (Firestore → Rules, and Storage → Rules), or with the Firebase CLI:
   ```
   npm install -g firebase-tools
   firebase login
   firebase deploy --only firestore:rules,storage --project <projectId from firebase-applet-config.json>
   ```
   Do this before inviting real users — the rules are what stop a student from
   editing their own SRS score or anyone else's data. See `security_spec.md`
   for the threat model they implement, and the comments at the top of
   `storage.rules` for an important platform limitation around named
   Firestore databases that shapes how file access is enforced.

   Note: your Firestore runs on a named database, not `(default)` (see
   `firestoreDatabaseId` in `firebase-applet-config.json`). `firebase.json`
   is already configured to target it, but named-database rule deployment
   has had CLI bugs in the past — after deploying, open Firestore → Rules in
   the console and confirm the rules you just wrote are actually showing up
   there before moving on. If they aren't, paste `firestore.rules` directly
   into the console's Rules editor instead.
4. **Enable Cloud Storage** (for resume/document uploads): in the console, go to Storage → Get started, and accept the default bucket (it already matches `storageBucket` in `firebase-applet-config.json`).
5. **Get a service account key** for the trusted backend: Project Settings →
   Service Accounts → Generate new private key. Save the JSON somewhere safe
   (never commit it).

## 2. Local development

```
npm install
cp .env.example .env        # then fill in GEMINI_API_KEY and GOOGLE_APPLICATION_CREDENTIALS
npm run dev:all             # runs Vite + Express together
```

Open http://localhost:3000. Sign in with the Google account matching
`MASTER_ADMIN_EMAIL` in your `.env` — that account becomes `MASTER_ADMIN`
automatically. Everyone else needs to be invited or rostered first (see
`USER_MANUAL.md` section 2).

Run them separately if you prefer two terminals: `npm run dev` and `npm run server`.

## 3. Production

```
npm run build      # builds the frontend into dist/
npm start           # node server/index.js — serves dist/ AND /api/* on one port
```

Set the same environment variables (`GEMINI_API_KEY`, `MASTER_ADMIN_EMAIL`,
`GOOGLE_APPLICATION_CREDENTIALS` or `FIREBASE_SERVICE_ACCOUNT_JSON`,
`ALLOW_SELF_SERVE_SIGNUP`) on whatever host runs this — Cloud Run, Render, a
VPS, etc. On Cloud Run specifically, you can skip the service account file
entirely and just grant the Cloud Run service identity the "Cloud Datastore
User" and "Firebase Authentication Admin" IAM roles instead.

Once your institutions, invites, and student rosters are the real way people
get in, set `ALLOW_SELF_SERVE_SIGNUP=false` so an unrecognized email is
rejected with a clear message instead of silently becoming an unassigned student.

## What's where

- `src/` — the React frontend (Vite + Tailwind v4 + TypeScript).
- `server/` — the trusted backend (Express). Holds secrets, talks to Gemini,
  and is the only thing allowed to create a `users/{uid}` document.
- `firestore.rules` — access control, one rule per attack in `security_spec.md`.
- `firebase-blueprint.json` — the Firestore data model.
- `USER_MANUAL.md` — what each role can do and how to do it.

## Stack

React 19, Vite 6, Tailwind v4, Firebase (client SDK + Admin SDK), Express,
`@google/genai` for Gemini, Recharts for the skills radar, native HTML5 drag
and drop for the candidate pipeline board.
