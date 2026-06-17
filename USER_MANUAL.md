# UniPlace Hub: Comprehensive User Manual

Welcome to **UniPlace Hub**, the next-generation student placement readiness and governance platform. This manual provides a detailed breakdown of core workflows, role-specific navigations, and system acronyms.

---

## 1. Glossary, Abbreviations, and Acronyms

* **SRS (Student Readiness Score):** A weighted, aggregated metric (0-100) combining Technical (30%), Communication (30%), Behavioral (20%), and Certification (20%) scores. Determines eligibility for placement drives. Recalculated automatically whenever a Faculty member updates the four sub-scores.
* **ATS (Applicant Tracking System):** The module used by the Placement Team to manage job postings and candidate pipelines.
* **AI Match / Talent Intelligence:** A Gemini-powered comparison of a student's profile against a job's requirements, run automatically the moment a student applies. Yields a match percentage, a short synthesis, and present/absent skill traits.
* **Drive / Exhibition:** A job opportunity or placement event posted by corporate recruiters or campus placement teams. A Master Admin can mark a drive as **multi-institution**, making it visible to every onboarded college instead of just one.
* **Pipeline:** The distinct stages of an application (e.g., Applied, Shortlisted, Interview, Offered) defined by the job poster.
* **Flags / Cards:** Faculty-assigned disciplinary or intervention markers (Yellow Cards = Warning, Red Cards = Critical/Blocker).
* **SSO (Single Sign-On):** Sign-in is Google SSO. What you become *after* signing in (which role, which institution) depends on whether you were invited or rostered first — see section 2.
* **Staff Invite:** A pending record (email + role + institution) created by an Admin. The moment that exact email signs in with Google, it becomes a real account with that role — no password to set, nothing else to configure.
* **Roster Entry:** One row of a CSV student roster, imported by Faculty/Placement/Admin. Claimed automatically the first time that email signs in.
* **My Profile / Saved Defaults:** A student's own resume, phone, LinkedIn, portfolio link, and skills list — set once under "My Profile," then reused automatically every time they apply ("Quick Apply"), unless they choose to customize a specific application.
* **Custom Field:** An extra question or file a recruiter attaches to a specific drive (e.g. "Portfolio PDF," "Why this role?"). Defined when posting the drive; answered by students on the apply form.

---

## 2. General Access & System Onboarding

UniPlace Hub has exactly one sign-in method — Google SSO — for every role. What
makes someone a Faculty member, a Placement officer, or a Student is not a
form they fill in; it's whether an Admin already created a **Staff Invite**
or **Roster Entry** for their exact email address before they ever signed in.
The server checks for one of those, in order, the moment you sign in (see
`server/index.js`, `/api/bootstrap`), and the client itself never has
permission to write its own role — that write only ever happens server-side.

### 2.1 Account Creation & Sign-Up Process
1. **Master Admin:** Exactly one email is hard-seeded as Master Admin, via the
   `MASTER_ADMIN_EMAIL` environment variable on the server. That account
   becomes `MASTER_ADMIN` automatically the first time it signs in — no invite
   needed, no other setup. Everyone else needs to come through steps 2-4.
2. **Institution Admin:** A Master Admin opens **Institutions**, creates the
   college, then clicks "Invite Institution Admin" and enters that person's
   email. They become `INSTITUTION_ADMIN` for that college the moment they
   sign in with Google using that exact email.
3. **Faculty & Placement Team:** An Institution Admin (or Master Admin) opens
   **Team & Roster** → "Invite staff", picks Faculty or Placement Team, and
   enters an email. Same claim-on-sign-in mechanic.
4. **Students:**
   * **Roster import:** On **Team & Roster**, an Admin or Faculty member
     uploads a CSV with columns *roll number, name, department, email* (in
     that order). Each row becomes a pending Roster Entry.
   * **Activation:** The student visits UniPlace Hub and signs in with that
     exact email via Google. Their `students/{uid}` record is created
     automatically with the roll number/department from the CSV and SRS
     sub-scores starting at 0.
   * Until that happens, the row just sits in "Awaiting first sign-in" on the
     Team & Roster screen — nothing else to do.
5. **Unrecognized emails:** If `ALLOW_SELF_SERVE_SIGNUP=true` on the server
   (the default, meant for trying the app out), a sign-in with no invite or
   roster match becomes an "unassigned" student who sees an **Almost there**
   screen until someone roster-imports their real email. If that flag is set
   to `false`, the sign-in is rejected outright with a message pointing them
   to their placement office.

### 2.2 Profile Edits, Passwords, and Corrections
* **Password Reset:** There's no password — sign-in is entirely Google SSO,
  so "resetting access" means resolving it the normal way through your Google
  account, not through UniPlace Hub.
* **Profile Corrections:** If a student finds an error in their Roll Number,
  Department, or restricted data, they cannot edit it themselves (the
  security rules explicitly block this — a student can only touch their own
  resume, phone, LinkedIn, portfolio link, and a self-reported `skills`
  list, all under "My Profile"; never their roll number, department, SRS,
  or cards). They must ask their Faculty or Institution Admin to open
  **Manage** on their row in the Students Directory and correct it.

---

## 3. Master Admin Guide

The Master Admin acts as the architectural owner and multi-tenant overseer of the entire UniPlace Hub platform. They have visibility across ALL onboarded institutions, drives, and pipelines.

### 3.1 Initial Setup & Access
* The Master Admin signs in with the single Google account matching the
  `MASTER_ADMIN_EMAIL` configured on the server — see section 2.1. There is
  no separate password; account security is whatever 2-step verification you
  have set on that Google account.

### 3.2 Operational Workflows & "Doing Things"
* **Onboarding a college:** Open **Institutions** → "New Institution", enter
  its name and (optionally) email domain. Then click "Invite Institution
  Admin" on that row and enter the first admin's email — they're live the
  moment they sign in.
* **Inviting staff / importing rosters on a college's behalf:** Open **Team &
  Roster**, pick the institution from "Acting on behalf of", and invite
  Faculty/Placement staff or import a CSV roster exactly as that college's
  own Institution Admin would.
* **Global Placements & Drive Management:** When posting a drive from the
  Placement Drives screen, a Master Admin sees an extra "Multi-institution
  drive" checkbox — checking it makes the drive visible to every onboarded
  college instead of one.
* **System Health:** The Admin Dashboard shows total students, active drives,
  and a placement rate computed live from how many students have an
  application in a terminal "Selected" or "Joined" stage.
* **Emergency Interventions:** A Master Admin can edit any student's profile
  or SRS sub-scores from the Students Directory regardless of institution,
  and is the only role that can delete an institution's users outright.

---

## 4. College Admin (Institution Admin) Guide

Operates similarly to the Master Admin, but restricted entirely to their specific Institution — the security rules enforce this at the database level, not just in the UI.

* **Primary Function:** Overseeing college-specific faculty, placement teams, and student cohorts.
* **Inviting staff:** Open **Team & Roster** → "Invite staff" to add Faculty or Placement Team members by email — no separate institution picker needed, it's always your own college.
* **Importing students:** Same screen, "Import student roster" — upload a CSV (roll number, name, department, email) and review the preview before confirming.
* **Bulk updating scores:** Further down the same screen, "Bulk update SRS scores" — either upload a CSV (roll number, technical, communication, behavioral, certifications) or just type rows directly into the grid. Each row shows live whether it matched a real student by roll number; unmatched roll numbers are skipped, and if the same roll number appears twice, the last row's values win (clearly flagged before you sync). Nothing is written until you click "Sync."
* **Accessing Directories:** Use the 'Students Directory' tab to monitor SRS scores across your institution. Institution Admins can edit profile mapping errors and SRS sub-scores the same way Faculty can.

---

## 5. Placement Team Guide

The Placement Team acts as the "Curator" of opportunities and manages corporate relations.

### 5.1 Posting and Updating Opportunities (Drives)
* **Creating a Drive:** 
  1. Navigate to the **Placement Drives** tab.
  2. Click the **"Post New Drive"** button (top right).
  3. Fill in the required fields: Company Name, Job Title, Job Description (Gemini extracts the key skills from this automatically), Minimum SRS Requirement, and Eligible Departments.
  4. Optionally add **Additional Requirements** — extra text questions or file uploads (e.g. "Portfolio PDF," "Why this role?") that show up on the student's apply form, each markable as required or optional.
  5. Save. The drive instantly becomes visible to eligible students, starting in the "Applied" stage of the default pipeline (Applied → Shortlisted → Interview → Selected → Joined).
* **Closing a Drive:** Select the drive, then click "Close Drive" in the pipeline header. Closed drives drop off students' "Open Opportunities" list but stay visible to staff with full history. "Reopen Drive" reverses it.
* Full field editing (changing the SRS cutoff or pipeline stage names after posting) isn't supported yet — close the drive and post a new one if requirements change.

### 5.2 Managing the Candidate Pipeline
* **Viewing Applicants:** Click on an active drive from the left column. The right column will load the specific Applicant Tracking System (ATS).
* **Filtering Candidates:** Above the pipeline, filter by department, a minimum SRS score, or search by name — useful once a drive has dozens of applicants. Filters apply across every stage column at once; "Clear filters" resets them.
* **Moving Candidates:** The pipeline is a drag-and-drop board — drag a candidate's card from one stage column into another (e.g., from "Applied" into "Interview") to move them.
* **AI Talent Intelligence:** At the top of the pipeline, review the Gemini-powered match analysis, generated automatically the moment a student applies. Expand ("Inspect") any candidate to view *Present Traits*, *Absent Traits*, and the AI-generated Synthesis explaining why the student matches or misses the employer's exact criteria. If Gemini is briefly unavailable, candidates show a neutral 50% pending manual review rather than a wrong score.
* **Reviewing responses:** If the drive has Additional Requirements, each candidate's card shows a "N responses" expander with their answers — text inline, files as a "View file" link.
* **Leaving Feedback:** Click "Feedback" on any candidate card to leave a note the student will see on their own Applications tab.

---

## 6. Faculty Guide

Faculties act as individual mentors and academic evaluators within their respective departments.

### 6.1 Dashboard & Roster
* Navigate to the **Students Directory** tab to view the "Department Roster".
* Use the search bar to rapidly locate students by Name or Roll Number.

### 6.2 Updating Scores & Interventions
* **SRS Component Modification:** Faculty members are responsible for updating the four core pillars of the SRS (Technical 30%, Communication 30%, Behavioral 20%, Certifications 20%).
* **Applying Updates:** Click "Manage" on a student's row. Drag each sub-score slider — the modal shows the resulting SRS recalculating live underneath, so you see the effect before you save. Confirm once to review, again to commit.
* **Assigning Flags:** In the same modal, faculties can set Yellow Cards (warnings for attendance/behavior) or Red Cards (severe infractions blocking placement eligibility).

---

## 7. Student Guide

The Student perspective is designed to minimize anxiety and clearly illustrate readiness.

### 7.1 Dashboard Tracking
* **Skills Radar:** Upon login, view your SRS Score and Skills Radar chart. Identify weak areas (e.g., Communication vs. Technical).
* **Checking Eligibility:** The "Open Opportunities" feed automatically compares your SRS against the company's minimum requirement. If eligible, an "Apply Now" button appears. If not, an "Ineligible" warning is displayed.

### 7.2 My Profile (set this up first)
Before applying anywhere, open **My Profile** and fill in:
* **Resume** — upload a PDF or image (up to 8MB). This becomes your saved default.
* **Phone, LinkedIn, Portfolio/GitHub** — optional, but recruiters increasingly expect them.
* **Skills** — a self-reported list (up to 25), separate from the SRS scores Faculty maintain.

Click **Save Profile**. Everything here is reused automatically every time you apply — this is what makes "Quick Apply" one click.

### 7.3 Applying to Jobs
* Find an eligible job under "Open Opportunities" and click **Apply Now**.
* You'll see two tabs:
  * **Quick Apply** — submits instantly using your saved profile (resume + details). Use this when the drive has no special requirements.
  * **Customize for this role** — lets you upload a different resume just for this one application (your saved default is untouched), and fill in any **Additional Requirements** the recruiter attached to the drive (a text answer or a file, each possibly marked required). If a drive has any additional requirements, Quick Apply is disabled until you switch to this tab and provide them.
* Click **Submit Application**. Your profile data, current SRS, and AI match analysis are bundled and sent to the Placement Team's ATS; the status immediately turns to "Applied."

### 7.4 Managing Applications & Profile
* **Track Progress:** Scroll to your "My Applications" archive to track where your profile currently stands (e.g., "Shortlisted"). 
* **Updating Credentials:** If you obtain a new certification, present the credential to your Department Faculty so they can push an update to your SRS metric. This ensures the Placement Team only sees verified student data. Your own skills list and resume, on the other hand, you can update yourself any time under My Profile.

---

## 8. Notice Board

Available to every role from the sidebar. Any staff member (Faculty,
Placement, or Admin) can click "Post Notice", write a title and body, and
pick a priority (Low/Medium/High, shown as a coloured badge). A Master Admin
gets an extra "Post to every institution" checkbox for announcements that
should reach every college at once, the same multi-tenant pattern used by
multi-institution drives. Students and staff alike see notices for their own
institution plus any global ones, newest first.

---

## 9. A Note on Resume/File Privacy

Uploaded resumes and application files are protected the same way a shared
Google Drive link is: anyone signed in to UniPlace Hub who has the exact file
link can open it, but that link is never shown to anyone outside the file
owner's own institution in the first place — Firestore (where those links
live) is what enforces that boundary, not the file storage itself. In
practice this means a faculty member at College B could never stumble onto
College A's resumes through the app, but it isn't a cryptographic guarantee
against a leaked link. See the comments at the top of `storage.rules` if
you want to understand or tighten this further.
