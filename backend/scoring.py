
from schemas import (
    RequirementItem,
    RequirementCategory,
    RequirementStatus,
    RiskLevel,
    ScopeRisk,
    ScopeRiskBreakdown
)


# --------------------------------------------------
# 1. Check whether a category is fully resolved
# --------------------------------------------------

def is_category_resolved(
    requirements: list[RequirementItem],
    category: RequirementCategory
) -> bool:

    matching_items = [
        item for item in requirements
        if item.category == category
    ]

    if not matching_items:
        return False

    return all(
        item.status == RequirementStatus.CONFIRMED
        and item.quote_verified is True
        for item in matching_items
    )


# --------------------------------------------------
# 2. Calculate the complete scope-risk score
# --------------------------------------------------

def calculate_scope_risk(
    requirements: list[RequirementItem]
) -> ScopeRisk:

    # Deadline: maximum 25 points
    if is_category_resolved(requirements, RequirementCategory.DEADLINE):
        deadline_points = 0
    else:
        deadline_points = 25

    # Definition of Done: maximum 25 points
    if is_category_resolved(requirements, RequirementCategory.DEFINITION_OF_DONE):
        definition_of_done_points = 0
    else:
        definition_of_done_points = 25

    # Content Owner: maximum 20 points
    if is_category_resolved(requirements, RequirementCategory.CONTENT_OWNER):
        content_owner_points = 0
    else:
        content_owner_points = 20

    # Budget AND Constraints: maximum 15 points
    budget_resolved = is_category_resolved(
        requirements,
        RequirementCategory.BUDGET
    )

    constraints_resolved = is_category_resolved(
        requirements,
        RequirementCategory.CONSTRAINTS
    )

    if budget_resolved and constraints_resolved:
        budget_constraints_points = 0
    else:
        budget_constraints_points = 15

    # Pages AND Features: maximum 15 points
    pages_resolved = is_category_resolved(
        requirements,
        RequirementCategory.PAGES
    )

    features_resolved = is_category_resolved(
        requirements,
        RequirementCategory.FEATURES
    )

    if pages_resolved and features_resolved:
        pages_features_points = 0
    else:
        pages_features_points = 15

    # Calculate total score
    score = (
        deadline_points
        + definition_of_done_points
        + content_owner_points
        + budget_constraints_points
        + pages_features_points
    )

    # Determine risk level
    if score <= 30:
        risk_level = RiskLevel.LOW
    elif score <= 60:
        risk_level = RiskLevel.MEDIUM
    else:
        risk_level = RiskLevel.HIGH

    # Construct the final risk breakdown
    breakdown = ScopeRiskBreakdown(
        deadline_points=deadline_points,
        definition_of_done_points=definition_of_done_points,
        content_owner_points=content_owner_points,
        budget_constraints_points=budget_constraints_points,
        pages_features_points=pages_features_points
    )

    # Return a validated ScopeRisk object
    return ScopeRisk(
        score=score,
        risk_level=risk_level,
        breakdown=breakdown
    )