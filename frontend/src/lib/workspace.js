import { uid } from "./format";
const norm = (s) => s.trim().toLowerCase().replace(/\s+/g, " ");
// Build editable local state from a backend analysis. When re-scanning, ticked
// deliverables keep their tick if an identically named item comes back.
export function editsFromAnalysis(analysis, previous) {
    const done = new Set((previous?.deliverables ?? []).filter((d) => d.completed).map((d) => norm(d.title)));
    return {
        brief: analysis.draft_brief,
        deliverables: analysis.deliverables.map((d) => ({
            id: uid(),
            title: d.title,
            completed: d.completed || done.has(norm(d.title)),
            category: d.related_category,
        })),
        questions: analysis.questions.map((q) => ({
            id: uid(),
            question: q.question,
            priority: q.priority,
        })),
    };
}
// Stable fingerprint (ignores ids) used to detect unsaved edits.
export function fingerprint(edits) {
    return JSON.stringify([
        edits.brief,
        edits.deliverables.map((d) => [d.title, d.completed]),
        edits.questions.map((q) => [q.question, q.priority]),
    ]);
}
