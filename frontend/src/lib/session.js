// Session-only persistence: sessionStorage is private to this browser tab and is
// cleared when the tab closes. Nothing leaves the browser.
const KEY = "briefready.session.v1";

export function loadSession() {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    return data && data.v === 1 ? data : null;
  } catch {
    return null;
  }
}

export function saveSession(data) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ v: 1, ...data }));
  } catch {
    /* storage unavailable or full: the app still works without it */
  }
}

export function clearSession() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
