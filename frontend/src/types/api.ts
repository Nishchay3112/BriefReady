// Mirrors backend/schemas.py exactly. The Python models are the source of truth.

export const MAX_REQUEST_LENGTH = 8000;

export type RequirementStatus = "confirmed" | "unclear" | "missing";

export type RequirementCategory =
  | "pages"
  | "features"
  | "design_style"
  | "content_owner"
  | "deadline"
  | "definition_of_done"
  | "budget"
  | "constraints"
  | "hosting_domain"
  | "integrations"
  | "other";

export type RequirementPriority = "high" | "medium" | "low";
export type QuestionPriority = "P1" | "P2" | "P3";
export type RiskLevel = "low" | "medium" | "high";
export type RescanChangeType = "added" | "updated" | "removed";

export interface RequirementItem {
  status: RequirementStatus;
  category: RequirementCategory;
  item: string;
  priority: RequirementPriority;
  source_quote: string | null;
  vague_terms: string[];
  suggested_question: string | null;
  quote_verified: boolean | null;
  verification_warning: string | null;
}

export interface DeliverableItem {
  title: string;
  related_category: RequirementCategory | null;
  completed: boolean;
}

export interface ClientQuestion {
  question: string;
  priority: QuestionPriority;
  related_category: RequirementCategory | null;
}

export interface ScopeRiskBreakdown {
  deadline_points: number;
  definition_of_done_points: number;
  content_owner_points: number;
  budget_constraints_points: number;
  pages_features_points: number;
}

export interface ScopeRisk {
  score: number;
  risk_level: RiskLevel;
  breakdown: ScopeRiskBreakdown;
}

export interface AnalysisResponse {
  original_request: string;
  draft_brief: string;
  requirements: RequirementItem[];
  deliverables: DeliverableItem[];
  questions: ClientQuestion[];
  scope_risk: ScopeRisk;
}

export interface AnalyzeRequest {
  client_request: string;
}

export interface RescanRequest {
  client_reply: string;
  previous_analysis: AnalysisResponse;
}

export interface RescanChange {
  change_type: RescanChangeType;
  before: RequirementItem | null;
  after: RequirementItem | null;
}

export interface RescanResponse {
  updated_analysis: AnalysisResponse;
  changes: RescanChange[];
}
