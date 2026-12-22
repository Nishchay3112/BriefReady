// The only network layer in the app. All calls go to the FastAPI backend.
const RAW_BASE = import.meta.env?.VITE_API_BASE_URL ?? "http://localhost:8000";
export const API_BASE_URL = RAW_BASE.replace(/\/+$/, "");
export class ApiError extends Error {
    kind;
    status;
    constructor(kind, message, status) {
        super(message);
        this.name = "ApiError";
        this.kind = kind;
        this.status = status;
    }
}
const ANALYSIS_TIMEOUT_MS = 120_000; // providers retry and fail over server-side
const HEALTH_TIMEOUT_MS = 60_000; // allows for a cold-starting free-tier host
// FastAPI returns `detail` as a string (HTTPException) or an array (validation).
function describeValidation(detail) {
    if (Array.isArray(detail) && detail.length > 0) {
        const first = detail[0];
        const msg = (first.msg ?? "").replace(/^Value error,\s*/i, "");
        if (/at most 8000/i.test(msg) || first.type === "string_too_long") {
            return "The text is longer than the 8,000-character limit. Shorten it and try again.";
        }
        if (/at least 1/i.test(msg) || first.type === "string_too_short") {
            return "The text is empty. Paste some content and try again.";
        }
        if (msg)
            return `The server rejected the input: ${msg}`;
    }
    return "The server rejected the input. Check the text and try again.";
}
async function request(path, init, timeoutMs) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    let response;
    try {
        response = await fetch(`${API_BASE_URL}${path}`, {
            ...init,
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            signal: controller.signal,
        });
    }
    catch (error) {
        if (error?.name === "AbortError") {
            throw new ApiError("timeout", "The server took too long to respond. Please try again.");
        }
        throw new ApiError("network", `Can't reach the BriefReady server at ${API_BASE_URL}. Check that the backend is running and that this site is listed in its CORS_ORIGINS, then try again.`);
    }
    finally {
        clearTimeout(timer);
    }
    let body = null;
    try {
        body = await response.json();
    }
    catch {
        body = null;
    }
    if (!response.ok) {
        const detail = body?.detail;
        if (response.status === 422) {
            throw new ApiError("validation", describeValidation(detail), 422);
        }
        if (response.status === 503) {
            throw new ApiError("unavailable", typeof detail === "string"
                ? detail
                : "AI analysis is temporarily unavailable. Please try again.", 503);
        }
        if (response.status >= 500) {
            throw new ApiError("server", typeof detail === "string"
                ? detail
                : "The server hit an unexpected error. Please try again.", response.status);
        }
        throw new ApiError("unexpected", `Unexpected response from the server (HTTP ${response.status}).`, response.status);
    }
    return body;
}
function isAnalysis(value) {
    const v = value;
    return (!!v &&
        typeof v.original_request === "string" &&
        typeof v.draft_brief === "string" &&
        Array.isArray(v.requirements) &&
        Array.isArray(v.deliverables) &&
        Array.isArray(v.questions) &&
        !!v.scope_risk &&
        typeof v.scope_risk.score === "number");
}
function badShape() {
    throw new ApiError("unexpected", "The server returned data in an unexpected format. Please try again.");
}
export async function checkHealth() {
    await request("/api/health", { method: "GET" }, HEALTH_TIMEOUT_MS);
}
export async function analyzeRequest(clientRequest) {
    const payload = { client_request: clientRequest };
    const data = await request("/api/analyze", { method: "POST", body: JSON.stringify(payload) }, ANALYSIS_TIMEOUT_MS);
    return isAnalysis(data) ? data : badShape();
}
export async function rescanWithReply(clientReply, previousAnalysis) {
    const payload = {
        client_reply: clientReply,
        previous_analysis: previousAnalysis,
    };
    const data = await request("/api/rescan", { method: "POST", body: JSON.stringify(payload) }, ANALYSIS_TIMEOUT_MS);
    if (!data || !Array.isArray(data.changes) || !isAnalysis(data.updated_analysis)) {
        badShape();
    }
    return data;
}
