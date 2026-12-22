import type { QuestionPriority, RequirementCategory } from "./api";

// Local, user-editable copies. The pristine backend analysis is never mutated.
export interface LocalDeliverable {
  id: string;
  title: string;
  completed: boolean;
  category: RequirementCategory | null;
}

export interface LocalQuestion {
  id: string;
  question: string;
  priority: QuestionPriority;
}

export interface WorkspaceEdits {
  brief: string;
  deliverables: LocalDeliverable[];
  questions: LocalQuestion[];
}
