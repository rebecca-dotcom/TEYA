# TEYA Connect

TEYA's official digital platform — members, events, finance, documents, elections, and announcements in one app.

## Modules

- **Executive Dashboard** — live counts of members, upcoming events, finance balance, active elections, and recent announcements
- **Members** — registration with digital membership card (QR code)
- **Committees** — create and list committees
- **Events & Attendance** — create events, check members in by scanning their QR (or typing their code), duplicate check-in prevention
- **Documents** — upload/download constitution, meeting minutes, reports, handover docs, letters (authenticated download, not publicly exposed)
- **Finance** — record income/expenses by category, running balance, treasurer view
- **Elections** — create an election with candidates, open voting, one vote per member, live results for President/Secretary, results public once closed
- **Announcements** — post/pin announcements, shown on the dashboard
- **Team** (President only) — promote members to Secretary/Treasurer

**Roles**: first account to register (at `/register`) becomes President. President/Secretary manage members, events, committees, documents, elections, and announcements. President/Treasurer manage finance. All signed-in users can view everything. The President can promote a member to Secretary/Treasurer from the **Team** screen.

## Logins for regular members

Regular members do not self-register. Instead:

1. President or Secretary adds the person on the **Members** page ("+ Register member")
2. Click **Create login** next to their name — the system assigns the next simple username (`user1`, `user2`, `user3`, …) with the password `admin` for everyone
3. Write down the generated username/password (shown once) and hand it to the member — they sign in at the plain Login page with just those two fields

This is intentionally low-friction for members who aren't tech-comfortable — no email required, no password rules to explain. The tradeoff: a shared default password is a real weak point (anyone who knows a valid username can log in as that member until they're aware of/change it), acceptable for a low-stakes youth-association app but worth knowing about. If this becomes something people rely on for anything sensitive, add forced password change on first login.

The `/register` page still exists for the one-time founding President account — it's not linked from the Login page so regular members won't stumble onto it.

## Stack

- Backend: FastAPI + SQLAlchemy, SQLite for local dev (swap to Postgres by setting `DATABASE_URL`)
- Frontend: React + TypeScript (Vite), `html5-qrcode` for camera scanning
- Auth: JWT
- File uploads stored under `backend/uploads/<organization_id>/`, served only via an authenticated download endpoint

## Running locally

**Backend**

```bash
cd backend
python -m venv venv
./venv/Scripts/pip install -r requirements.txt   # macOS/Linux: venv/bin/pip
./venv/Scripts/python -m uvicorn app.main:app --reload --reload-dir app --port 8000
```

API docs at http://localhost:8000/docs

**Frontend**

```bash
cd frontend
npm install
npm run dev
```

App at http://localhost:5173

## Deploying (Render)

Deploy the backend first, then the frontend, then circle back to link them.

**1. Database**
- Render dashboard → **New → PostgreSQL** (free tier is fine to start)
- Once created, copy the **Internal Database URL**

**2. Backend — New → Web Service**
- Connect your GitHub repo, set **Root Directory** to `backend`
- Runtime: Python 3
- Build Command: `pip install -r requirements.txt`
- Start Command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- Environment variables:
  - `DATABASE_URL` = the Postgres Internal Database URL from step 1
  - `JWT_SECRET` = any long random string (not the dev default)
  - `FRONTEND_URL` = leave as `http://localhost:5173` for now, you'll update it in step 4
- Deploy, then note the backend's URL (e.g. `https://teya-backend.onrender.com`)

**3. Frontend — New → Static Site**
- Connect the same repo, **Root Directory** = `frontend`
- Build Command: `npm install && npm run build`
- Publish Directory: `dist`
- Environment variable: `VITE_API_URL` = the backend URL from step 2
- Deploy, then note the frontend's URL

**4. Link them back up**
- Go back to the backend service's environment variables, set `FRONTEND_URL` to the frontend's real URL, save (Render redeploys automatically)

**5. Create the founding account**
- Visit `https://your-frontend-url/register` once and create the President account — this is the one time anyone uses that page. From then on, the President creates member logins from the **Members** screen as described above.

**Known limitation:** uploaded Documents are stored on the backend's local disk, which Render wipes on every redeploy/restart — that data isn't as durable as everything else (which lives in Postgres). Fine to launch with, but if the Documents module becomes something people actually rely on, ask me to wire it up to persistent storage (Render disk add-on or S3-compatible storage like Cloudflare R2).

## Design notes / known simplifications

- Amounts in Finance are stored as whole-number units (no cents/decimals) — fine for simple bookkeeping, would need revisiting for precise accounting.
- Login is username + password (no email required) so it's easy to hand out to members — see "Logins for regular members" above for the tradeoffs of the shared default password.
- No real migration system — the app calls `create_all` on startup, which only adds new tables, never alters existing ones. Fine solo/pre-launch; add Alembic before this has real production data you can't just recreate.
- Elections: one vote per signed-in user per election, tied to the user account (not a separate eligibility list). Good enough for an executive/committee election among account holders.
- `--reload-dir app` matters when running uvicorn manually — without it, uvicorn also watches `venv/`, and a `pip install` mid-session can trigger a broken reload.
- The `Organization` model already exists, so this can become multi-tenant (other youth associations, churches, student orgs) without a schema rewrite — just add an org switcher and org-scoped signup.

## Suggested next steps

- Swap SQLite → Postgres and deploy (Render/Railway/Azure) once you're ready to onboard the real executive team
- Add Alembic migrations before real data accumulates
- Add a proper members directory / profile photos if you want the "digital ID" to double as a mobile-friendly membership card
- Add email notifications for announcements and election results
