# BriefReady: Round 2 submission notes

Team NullPointers · Nishchay Khurana (solo) · CodeUnited India 2026, Round 2: The Build

## 1. Working project link

https://briefready-frontend-self.vercel.app/

No sign-in is required. Backend: https://briefready-backend-l7qy.onrender.com

*Note: The backend runs on Render's free tier, so the first request after idle may take 30–60 seconds to wake up. The header displays "Connecting to server…" while the page-load ping runs.*

## 2. Source repository

https://github.com/Nishchay3112/BriefReady

## 3. Completed Round 2 features

**How these were tested.** The frontend was driven in headless Chromium (desktop and phone width) against the real FastAPI app, including the real quote verifier and scope-risk scoring. Automated UI tests used a canned AI fixture; live deployment on Render and Vercel with `CORS_ORIGINS` and live Groq/Gemini API keys has since been verified end-to-end.

| Feature | Result |
|---|---|
| Opens directly on the paste screen, no sign-in | Tested |
| Paste, 8,000-character counter, empty and over-limit validation | Tested |
| Load sample request (restaurant example) plus two more examples; Analyse calls the real backend | Tested |
| Loading state, duplicate-submit lock, network-error and 503 messages, retry | Tested |
| Confirmed / Unclear / Missing sections, quotes, vague terms, warnings, "To be confirmed." | Tested. Verified badge shown only for backend-verified quotes; a backend-downgraded quote appeared under Unclear with a warning. |
| "Show in request" quote highlight and vague-term highlight | Tested |
| Editable draft brief; verification badges unaffected by edits | Tested |
| Deliverables checklist (tick, add, remove) | Tested. Inline title editing not separately tested. |
| Client questions: edit, reprioritise, add, copy (clipboard contents checked) | Tested |
| Scope-risk score, level and breakdown from backend values | Tested |
| Markdown, WhatsApp, Email, brief-only, questions-only exports and clipboard copy | Tested (preview text and clipboard content) |
| Client-reply re-scan: overwrite warning, accumulated replies, before/after diff, risk timeline | Tested |
| Summary dashboard, search and category filters, collapsible sections | Tested |
| Tab-session autosave and restore after refresh | Tested |
| Light / dark / system theme with persistence; contrast audit in both themes | Tested. Only disabled buttons fall below contrast thresholds. |
| Print / Save as PDF layout | Tested that the print layout replaces the app UI; a PDF was not generated. |
| Client and sender names in exports | Tested |
| Download button (.md / .txt file) | Implemented, not tested |
| Production build & deployment (Vercel + Render) | `npm run build` succeeds; deployed and live with `CORS_ORIGINS` verified |

## 4. Technology and implementation details

- Frontend: React (JavaScript), Vite, Tailwind CSS v4, Lucide icons.
- Backend: FastAPI, Pydantic, Groq primary and Gemini fallback, deterministic quote verifier, deterministic scope-risk scoring.
- All network access is in one module, `frontend/src/services/api.js`. No AI calls or keys in the browser.
- The pristine backend response is kept in state and is what gets sent as `previous_analysis`. User edits live in a separate copy.
- Re-scan sends the accumulated replies because the backend recombines `original_request + "\n" + client_reply`.
- The score and risk level are displayed as returned. The frontend does not recompute them.

## 5. Meaningful changes from the Round 1 plan

- Built: paste-to-brief flow, quote verifier, re-scan and diff, scope-risk score, Markdown/WhatsApp/Email export.
- Not built: optional Postgres save and edit history (cut line in the Round 1 plan). State is session-only.
- Fallback provider is Gemini only. OpenRouter, mentioned in the plan, is not in the backend.
- Basic rate limiting, mentioned in the Round 1 security slide, is not present in the deployed backend.
- Added: "Show in request" quote locating, a page-load backend ping, export-format previews, a summary dashboard, filters, tab-session autosave, download and print.
- The Round 1 validation targets (10 public briefs, builder feedback, re-scan accuracy on 5 pairs) have not been run. No results are claimed.

## 6. Three Round 3 improvements (future, not Round 2 functionality)

1. Persistent, versioned brief history with the ability to compare and restore earlier versions.
2. A client-facing clarification workflow where clients answer the prioritised questions and their replies feed back into the brief.
3. Advanced evidence analysis: detecting contradictory statements, tracking evidence locations, and improving requirement-classification reliability (including more robust re-scan diff matching).

## 7. Known testing limitations

- Live Groq/Gemini calls and deployed Vercel/Render `CORS_ORIGINS` wiring are verified; broader classification quality across diverse real-world requests has not been benchmarked.
- Only Chromium (desktop and 390px width) was tested; Safari, Firefox, and a physical phone have not been checked separately.
- The Download button (`.md` / `.txt` file) and Print-to-PDF file export have not been manually verified end-to-end.

## 8. AI-assistance and reused-material disclosure

- Claude was used as a coding assistant to write the frontend from the owner's specification; the project owner handled architecture planning, backend setup, API integration, environment configuration, deployment, and live end-to-end verification across Render and Vercel.
- Round 1 disclosures still apply: Claude for slide drafting, Gemini for research verification and planning review.
- Third-party: React, Vite, Tailwind CSS, Lucide, Google Fonts (Figtree, Source Serif 4). No app boilerplate.
- The sample request is adapted from a public Reddit post (r/slavelabour, Dec 2024).