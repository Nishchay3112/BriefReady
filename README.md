# BriefReady

> Turn vague client messages into grounded, editable briefs. Never guess, always quote.

Team NullPointers · CodeUnited India 2026

## Live links

- **App (no sign-in required):** https://briefready-frontend-self.vercel.app/
- **Backend API:** https://briefready-backend-l7qy.onrender.com
- **Source repository:** https://github.com/Nishchay3112/BriefReady

*Note: The backend runs on Render's free tier, so the first request after idle may take 30–60 seconds to wake up. The header displays "Connecting to server…" while the page-load ping runs.*

## What it does

Freelancers, student developers and small agencies get requests like "Build a modern website quickly" over WhatsApp, email or Discord. Pages, features, content ownership, deadline, budget and "what counts as done" are all left open.

BriefReady takes the pasted message and returns:

- **Confirmed** requirements, each with an exact client quote the backend has verified.
- **Unclear** requirements: vague wording ("modern", "quickly") or quotes that failed verification.
- **Missing** decisions, shown as "To be confirmed" and never guessed.
- An **editable draft brief**, a **deliverables checklist** and **prioritised client questions** (P1, P2, P3).
- A deterministic **scope-risk score** (0 to 100) with a per-dimension breakdown.
- **Client-reply re-scan** with a before/after diff.
- Copy, **download** (.md / .txt) or **print / save as PDF** as Markdown, WhatsApp, Email, brief-only or questions-only, with optional client and sender names filled in.
- An **analysis summary**: confirmed / unclear / missing breakdown, verified-quote count, critical-question count, suggested next steps, and your scope-risk score across each re-scan.
- **Search and category filters** for requirements.
- **Tab-session autosave**: a page refresh doesn't lose your work.
- **Light, dark and system themes**, collapsible sections, extra example messages, keyboard skip link and a back-to-top button.

No sign-in. Session-only state (this tab only). **The LLM proposes. The backend verifies. The user decides.**

## How it works

1. Paste the client message (max 8,000 characters) and click **Analyse request**.
2. The frontend calls `POST /api/analyze`. The backend asks Groq (Gemini as fallback) for structured JSON, validates it with Pydantic, verifies every `source_quote` against the original text, downgrades anything unverified to Unclear, and computes the scope-risk score.
3. Review the result. "Show in request" highlights a quote in the original text; vague terms are highlighted throughout.
4. Edit the brief, tick and edit the checklist, reword or reprioritise the questions.
5. Copy what you need. Optionally paste the client's reply and **Re-scan**.

Edits are local only. They never change the verification badges, which always reflect the backend response.

## Architecture

```
React + Vite + Tailwind (JavaScript)  (frontend/, Vercel)
        │  HTTPS, JSON only (src/services/api.ts)
        ▼
FastAPI + Pydantic  (backend/, Render)
   ├─ llm_client.py  Groq primary, Gemini fallback, 1 schema retry
   ├─ verifier.py    deterministic quote verification
   └─ scoring.py     deterministic scope-risk score
```

No AI calls and no API keys exist in the browser. The frontend never recomputes the score or the verification status.

### Re-scan contract

`POST /api/rescan` recombines `previous_analysis.original_request + "\n" + client_reply`. The frontend therefore keeps every reply from the session, sends them all (joined by newlines) as `client_reply`, and sends the latest unmodified backend analysis as `previous_analysis`. Original request plus replies must fit in 8,000 characters; the UI shows the remaining budget.

## Run locally

### Backend

```bash
cd backend
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env        # then add GROQ_API_KEY and/or GEMINI_API_KEY
uvicorn main:app --reload --port 8000
```

For UI work without provider keys, set `USE_MOCK_LLM=true` in the backend `.env`. Mock mode returns a single placeholder requirement, so it is only useful for checking wiring.

### Frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev                 # http://localhost:5173
```

Production build: `npm run build` preview with `npm run preview`.

## Environment variables

| Where | Variable | Purpose |
|---|---|---|
| frontend | `VITE_API_BASE_URL` | Backend URL, e.g. `http://localhost:8000`. Baked in at build time. |
| backend | `GROQ_API_KEY`, `GEMINI_API_KEY` | Provider keys. Server-side only. |
| backend | `GROQ_MODEL`, `GEMINI_MODEL` | Optional model overrides. |
| backend | `USE_MOCK_LLM` | `true` for placeholder analysis. |
| backend | `CORS_ORIGINS` | Comma-separated allowed origins. Must include the deployed frontend URL. |

Never put provider keys in a `VITE_` variable: those are shipped to the browser.

## API endpoints used

| Method | Path | Notes |
|---|---|---|
| GET | `/api/health` | Pinged on page load to wake a cold-starting host. |
| POST | `/api/analyze` | `{ client_request }` returns `AnalysisResponse`. |
| POST | `/api/rescan` | `{ client_reply, previous_analysis }` returns `{ updated_analysis, changes }`. |

Errors: 422 (invalid or too-long input), 503 (AI providers unavailable), 500 (unexpected). The UI shows the backend's safe message and offers a retry.

## Deploy

**Backend on Render** (web service, root directory `backend`)

- Build: `pip install -r requirements.txt`
- Start: `uvicorn main:app --host 0.0.0.0 --port $PORT`
- Env: `GROQ_API_KEY`, `GEMINI_API_KEY`, `CORS_ORIGINS=https://briefready-frontend-self.vercel.app`

**Frontend on Vercel** (root directory `frontend`)

- Framework preset: Vite. Build: `npm run build`. Output: `dist`.
- Env: `VITE_API_BASE_URL=https://briefready-backend-l7qy.onrender.com`
- Redeploy after changing it. Preview deployments have different URLs, so add them to `CORS_ORIGINS` if you test them.

Free-tier Render sleeps when idle; the first request can be slow. The header shows "Connecting to server…" while the page-load ping runs.

## Privacy and responsible AI

- Pasted text is sent to the configured AI provider (Groq, or Gemini on fallback). Free tiers have their own data policies. The app does not promise zero retention or confidentiality. Do not paste passwords, credentials or NDA-protected material.
- BriefReady has no database. Your work is autosaved only in this browser tab's `sessionStorage` and cleared when the tab closes. Only your theme preference is kept in `localStorage`. Nothing is sent to your client automatically. You review and copy everything yourself.
- Unverified claims are never shown as confirmed. Missing information reads "To be confirmed".
- The client message is treated as untrusted data by the backend prompt.
- Status is always shown with an icon and a text label, not colour alone.

## Disclosures

- Frontend code was produced with Claude as a coding assistant from the project owner's specification; the project owner handled architecture planning, backend setup, API integration, environment configuration, deployment, and live end-to-end verification across Render and Vercel.
- Libraries: React, Vite, Tailwind CSS, Lucide icons. Fonts: Figtree and Source Serif 4 (Google Fonts). No app boilerplate or template was used.
- The sample request is adapted from a public r/slavelabour post (Dec 2024), as in the Round 1 deck.

## Project layout

```
frontend/src
  components/  RequestInput, AnalysisWorkspace, RequirementCard, SourcePanel,
               ScopeRiskPanel, DraftBriefEditor, DeliverablesChecklist,
               ClientQuestions, RescanPanel, ChangeDiff, ExportControls, ui, Toast
  services/api.ts   only place that talks to the backend
  lib/constants.js  shared constants (8,000-character limit)
  lib/              exports, workspace state helpers, formatting, sample request
```