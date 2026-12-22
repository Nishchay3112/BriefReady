# BriefReady: Round 2 submission notes

Team NullPointers · Nishchay Khurana (solo) · CodeUnited India 2026, Round 2: The Build

## 1. Working project link

`[PLACEHOLDER: add the public Vercel URL once deployed and tested]`

No sign-in is required. Backend: `[PLACEHOLDER: Render URL]`

## 2. Source repository

`[PLACEHOLDER: add the public repository URL]`

## 3. Completed Round 2 features

**How these were tested.** The frontend was driven in headless Chromium (desktop and phone width) against the real FastAPI app, including the real quote verifier and scope-risk scoring. The AI provider call was replaced by a canned fixture because no Groq/Gemini access was available in the test environment, so AI answer quality is **not** covered by these tests.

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
| Production build | `npm run build` succeeds |

## 4. Technology and implementation details

- Frontend: React (JavaScript), Vite, Tailwind CSS v4, Lucide icons.
- Backend (unchanged): FastAPI, Pydantic, Groq primary and Gemini fallback, deterministic quote verifier, deterministic scope-risk scoring.
- All network access is in one module, `frontend/src/services/api.ts`. No AI calls or keys in the browser.
- The pristine backend response is kept in state and is what gets sent as `previous_analysis`. User edits live in a separate copy.
- Re-scan sends the accumulated replies because the backend recombines `original_request + "\n" + client_reply`.
- The score and risk level are displayed as returned. The frontend does not recompute them.

## 5. Meaningful changes from the Round 1 plan

- Built: paste-to-brief flow, quote verifier, re-scan and diff, scope-risk score, Markdown/WhatsApp/Email export.
- Not built: optional Postgres save and edit history (cut line in the Round 1 plan). State is session-only.
- Fallback provider is Gemini only. OpenRouter, mentioned in the plan, is not in the backend.
- Basic rate limiting, mentioned in the Round 1 security slide, is not present in the supplied backend.
- Added: "Show in request" quote locating, a page-load backend ping, export-format previews, a summary dashboard, filters, tab-session autosave, download and print.
- The Round 1 validation targets (10 public briefs, builder feedback, re-scan accuracy on 5 pairs) have not been run. No results are claimed.

## 6. Three Round 3 improvements (future, not Round 2 functionality)

1. Persistent, versioned brief history with the ability to compare and restore earlier versions.
2. A client-facing clarification workflow where clients answer the prioritised questions and their replies feed back into the brief.
3. Advanced evidence analysis: detecting contradictory statements, tracking evidence locations, and improving requirement-classification reliability (including more robust re-scan diff matching).

## 7. Not yet verified (do before submitting)

- A full run with live Groq/Gemini keys: real classification quality and re-scan diffs on real requests.
- Safari, Firefox and a physical phone (only Chromium at desktop and 390px width was tested).
- The Download button producing a file.
- The deployed Vercel and Render setup, including `CORS_ORIGINS`.

## 8. AI-assistance and reused-material disclosure

- Claude was used as a coding assistant to write the frontend from the owner's specification. `[Owner: add what you personally reviewed, changed or wrote.]`
- Round 1 disclosures still apply: Claude for slide drafting, Gemini for research verification and planning review.
- Third-party: React, Vite, Tailwind CSS, Lucide, Google Fonts (Figtree, Source Serif 4). No app boilerplate.
- The sample request is adapted from a public Reddit post (r/slavelabour, Dec 2024).
