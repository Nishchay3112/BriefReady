from __future__ import annotations

from enum import Enum

from pydantic import BaseModel, ConfigDict, Field, model_validator


MAX_REQUEST_LENGTH = 8000


# Common base Model
class AppBaseModel(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
        str_strip_whitespace=True,
        validate_assignment=True
    )


# Enums
class RequirementStatus(str, Enum):
    CONFIRMED = "confirmed"
    UNCLEAR = "unclear"
    MISSING = "missing"


class RequirementCategory(str, Enum):
    PAGES = "pages"
    FEATURES = "features"
    DESIGN_STYLE = "design_style"
    CONTENT_OWNER = "content_owner"
    DEADLINE = "deadline"
    DEFINITION_OF_DONE = "definition_of_done"
    BUDGET = "budget"
    CONSTRAINTS = "constraints"
    HOSTING_DOMAIN = "hosting_domain"
    INTEGRATIONS = "integrations"
    OTHER = "other"


class RequirementPriority(str, Enum):
    HIGH = "high"
    MEDIUM = "medium"
    LOW = "low"


class QuestionPriority(str, Enum):
    P1 = "P1"
    P2 = "P2"
    P3 = "P3"


class RiskLevel(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"


class RescanChangeType(str, Enum):
    ADDED = "added"
    UPDATED = "updated"
    REMOVED = "removed"


# User Input

class AnalyzeRequest(AppBaseModel):
    client_request: str = Field(
        min_length=1,
        max_length=MAX_REQUEST_LENGTH
    )


# LLM output models unverified
class LLMRequirementItem(AppBaseModel):
    status: RequirementStatus
    category: RequirementCategory
    item: str = Field(min_length=1, max_length=500)
    priority: RequirementPriority

    source_quote: str | None = Field(
        default=None,
        min_length=1,
        max_length=2000
    )

    vague_terms: list[str] = Field(default_factory=list)

    suggested_question: str | None = Field(
        default=None,
        min_length=1,
        max_length=500
    )


class LLMDeliverableItem(AppBaseModel):
    title: str = Field(min_length=1, max_length=300)
    related_category: RequirementCategory | None = None


class LLMClientQuestion(AppBaseModel):
    question: str = Field(min_length=1, max_length=500)
    priority: QuestionPriority
    related_category: RequirementCategory | None = None


class LLMAnalysis(AppBaseModel):
    requirements: list[LLMRequirementItem]
    deliverables: list[LLMDeliverableItem]
    questions: list[LLMClientQuestion]



# Backend-Verified Output Models
class RequirementItem(AppBaseModel):
    status: RequirementStatus
    category: RequirementCategory
    item: str = Field(min_length=1, max_length=500)
    priority: RequirementPriority

    source_quote: str | None = Field(
        default=None,
        min_length=1,
        max_length=2000
    )

    vague_terms: list[str] = Field(default_factory=list)

    suggested_question: str | None = Field(
        default=None,
        min_length=1,
        max_length=500
    )

    quote_verified: bool | None

    verification_warning: str | None = Field(
        default=None,
        min_length=1,
        max_length=300
    )


class DeliverableItem(AppBaseModel):
    title: str = Field(min_length=1, max_length=300)
    related_category: RequirementCategory | None = None
    completed: bool = False


class ClientQuestion(AppBaseModel):
    question: str = Field(min_length=1, max_length=500)
    priority: QuestionPriority
    related_category: RequirementCategory | None = None



# Scope Risk Models
class ScopeRiskBreakdown(AppBaseModel):
    deadline_points: int = Field(ge=0, le=25)
    definition_of_done_points: int = Field(ge=0, le=25)
    content_owner_points: int = Field(ge=0, le=20)
    budget_constraints_points: int = Field(ge=0, le=15)
    pages_features_points: int = Field(ge=0, le=15)


class ScopeRisk(AppBaseModel):
    score: int = Field(ge=0, le=100)
    risk_level: RiskLevel
    breakdown: ScopeRiskBreakdown

    @model_validator(mode="after")
    def score_must_match_breakdown(self) -> ScopeRisk:
        total = (
            self.breakdown.deadline_points
            + self.breakdown.definition_of_done_points
            + self.breakdown.content_owner_points
            + self.breakdown.budget_constraints_points
            + self.breakdown.pages_features_points
        )

        if self.score != total:
            raise ValueError(
                "Score must equal the sum of risk breakdown points"
            )

        return self



# Final Analysis Response
class AnalysisResponse(AppBaseModel):
    original_request: str = Field(
        min_length=1,
        max_length=MAX_REQUEST_LENGTH
    )

    draft_brief: str = Field(
        min_length=1,
        max_length=MAX_REQUEST_LENGTH
    )

    requirements: list[RequirementItem]
    deliverables: list[DeliverableItem]
    questions: list[ClientQuestion]

    scope_risk: ScopeRisk


# Client Reply / Rescan Models

class RescanRequest(AppBaseModel):
    client_reply: str = Field(
        min_length=1,
        max_length=MAX_REQUEST_LENGTH
    )

    previous_analysis: AnalysisResponse

    @model_validator(mode="after")
    def combined_source_must_fit_limit(self) -> RescanRequest:
        combined_length = (
            len(self.previous_analysis.original_request)
            + 1
            + len(self.client_reply)
        )

        if combined_length > MAX_REQUEST_LENGTH:
            raise ValueError(
                "Original request and client reply together "
                "must not exceed 8000 characters"
            )

        return self


class RescanChange(AppBaseModel):
    change_type: RescanChangeType

    before: RequirementItem | None = None
    after: RequirementItem | None = None


class RescanResponse(AppBaseModel):
    updated_analysis: AnalysisResponse
    changes: list[RescanChange]