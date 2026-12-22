import type {
  QuestionPriority,
  RequirementCategory,
  RequirementPriority,
} from "../types/api";

export const CATEGORY_LABELS: Record<RequirementCategory, string> = {
  pages: "Pages",
  features: "Features",
  design_style: "Design style",
  content_owner: "Content owner",
  deadline: "Deadline",
  definition_of_done: "Definition of done",
  budget: "Budget",
  constraints: "Constraints",
  hosting_domain: "Hosting and domain",
  integrations: "Integrations",
  other: "Other",
};

export const REQ_PRIORITY_LABELS: Record<RequirementPriority, string> = {
  high: "High priority",
  medium: "Medium priority",
  low: "Low priority",
};

export const QUESTION_PRIORITIES: QuestionPriority[] = ["P1", "P2", "P3"];

export const QUESTION_PRIORITY_LABELS: Record<QuestionPriority, string> = {
  P1: "Critical",
  P2: "Important",
  P3: "Lower priority",
};

// Matches the backend, which counts Unicode code points (Python len), not UTF-16 units.
export const charCount = (text: string): number => Array.from(text).length;

let counter = 0;
export const uid = (): string => `id${++counter}${Math.random().toString(36).slice(2, 7)}`;
