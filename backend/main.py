import logging
import os

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from schemas import (
    AnalyzeRequest,
    AnalysisResponse,
    DeliverableItem,
    ClientQuestion,
    RequirementItem,
    RescanRequest,
    RescanResponse,
    RescanChange,
    RescanChangeType
)

from llm_client import (
    analyze_with_llm,
    LLMServiceError
)

from verifier import verify_requirements
from scoring import calculate_scope_risk


# --------------------------------------------------
# 1. Application Configuration
# --------------------------------------------------

logging.basicConfig(level=logging.INFO)

logger = logging.getLogger(__name__)

app = FastAPI(
    title="BriefReady API",
    description="Turn vague client requests into grounded, editable briefs.",
    version="1.0.0"
)


# --------------------------------------------------
# 2. CORS Configuration
# --------------------------------------------------

raw_origins = os.getenv(
    "CORS_ORIGINS",
    "http://localhost:5173,http://127.0.0.1:5173"
)

allowed_origins = [
    origin.strip().rstrip("/")
    for origin in raw_origins.split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"]
)


# --------------------------------------------------
# 3. Health Check Endpoint
# --------------------------------------------------

@app.get("/api/health")
async def health_check():

    return {
        "status": "ok",
        "message": "BriefReady backend is running."
    }


# --------------------------------------------------
# 4. Build the Editable Draft Brief
# --------------------------------------------------

def build_draft_brief(
    requirements: list[RequirementItem]
) -> str:

    lines = ["PROJECT BRIEF", ""]

    for requirement in requirements:

        status = requirement.status.value.upper()

        lines.append(
            f"[{status}] {requirement.item}"
        )

        if requirement.status.value == "missing":

            lines.append("  Details: To be confirmed.")

        elif requirement.quote_verified is True:

            lines.append(
                f'  Client quote: "{requirement.source_quote}"'
            )

        else:

            lines.append(
                "  Evidence: To be confirmed."
            )

        if requirement.vague_terms:

            terms = ", ".join(requirement.vague_terms)

            lines.append(
                f"  Vague wording: {terms}"
            )

        if requirement.verification_warning:

            lines.append(
                f"  Warning: {requirement.verification_warning}"
            )

        lines.append("")

    # AnalysisResponse limits this field to 8000 characters
    return "\n".join(lines)[:8000]


# --------------------------------------------------
# 5. Construct the Final Analysis Response
# --------------------------------------------------

def build_analysis_response(
    source_text: str,
    original_request: str,
    llm_analysis
) -> AnalysisResponse:

    # Step 1: Verify LLM-generated requirements
    requirements = verify_requirements(
        source_text,
        llm_analysis.requirements
    )

    # Step 2: Calculate deterministic scope risk
    scope_risk = calculate_scope_risk(
        requirements
    )

    # Step 3: Convert LLM deliverables into final models
    deliverables = [
        DeliverableItem(
            title=item.title,
            related_category=item.related_category
        )
        for item in llm_analysis.deliverables
    ]

    # Step 4: Convert LLM questions into final models
    questions = [
        ClientQuestion(
            question=item.question,
            priority=item.priority,
            related_category=item.related_category
        )
        for item in llm_analysis.questions
    ]

    # Step 5: Construct editable brief
    draft_brief = build_draft_brief(
        requirements
    )

    # Step 6: Return the complete response
    return AnalysisResponse(
        original_request=original_request,
        draft_brief=draft_brief,
        requirements=requirements,
        deliverables=deliverables,
        questions=questions,
        scope_risk=scope_risk
    )


# --------------------------------------------------
# 6. Analyze Endpoint
# --------------------------------------------------

@app.post(
    "/api/analyze",
    response_model=AnalysisResponse
)
async def analyze_request(
    request: AnalyzeRequest
):

    try:

        logger.info("Starting new BriefReady analysis.")

        # Step 1: Get structured analysis from the LLM
        llm_analysis = await analyze_with_llm(
            request.client_request
        )

        # Step 2: Verify, score and construct response
        result = build_analysis_response(
            source_text=request.client_request,
            original_request=request.client_request,
            llm_analysis=llm_analysis
        )

        logger.info("BriefReady analysis completed successfully.")

        return result

    except LLMServiceError as error:

        logger.error("LLM service unavailable: %s", error)

        raise HTTPException(
            status_code=503,
            detail="AI analysis is temporarily unavailable. Please try again."
        )

    except Exception:

        logger.exception("Unexpected error during analysis.")

        raise HTTPException(
            status_code=500,
            detail="An unexpected error occurred while analysing the request."
        )


# --------------------------------------------------
# 7. Build Before-and-After Rescan Diff
# --------------------------------------------------

def build_rescan_changes(
    previous_requirements: list[RequirementItem],
    updated_requirements: list[RequirementItem]
) -> list[RescanChange]:

    changes = []

    unmatched_new = set(
        range(len(updated_requirements))
    )

    # Compare each previous requirement with updated ones
    for old_item in previous_requirements:

        matching_index = None

        # First try to find the same requirement description
        for index in unmatched_new:

            new_item = updated_requirements[index]

            same_category = (
                old_item.category == new_item.category
            )

            same_description = (
                " ".join(old_item.item.casefold().split())
                ==
                " ".join(new_item.item.casefold().split())
            )

            if same_category and same_description:

                matching_index = index
                break

        # If description changed, try matching by category
        if matching_index is None:

            for index in unmatched_new:

                new_item = updated_requirements[index]

                if old_item.category == new_item.category:

                    matching_index = index
                    break

        # No matching requirement exists in the new result
        if matching_index is None:

            changes.append(
                RescanChange(
                    change_type=RescanChangeType.REMOVED,
                    before=old_item,
                    after=None
                )
            )

            continue

        # Retrieve the matching updated requirement
        new_item = updated_requirements[matching_index]

        unmatched_new.remove(matching_index)

        # Compare the previous and updated objects
        if (
            old_item.model_dump(mode="json")
            !=
            new_item.model_dump(mode="json")
        ):

            changes.append(
                RescanChange(
                    change_type=RescanChangeType.UPDATED,
                    before=old_item,
                    after=new_item
                )
            )

    # Any unmatched new requirements are additions
    for index in unmatched_new:

        changes.append(
            RescanChange(
                change_type=RescanChangeType.ADDED,
                before=None,
                after=updated_requirements[index]
            )
        )

    return changes


# --------------------------------------------------
# 8. Rescan Endpoint
# --------------------------------------------------

@app.post(
    "/api/rescan",
    response_model=RescanResponse
)
async def rescan_request(
    request: RescanRequest
):

    try:

        logger.info("Starting client-reply rescan.")

        previous_analysis = request.previous_analysis

        # Step 1: Combine the original request and new reply
        combined_request = (
            previous_analysis.original_request
            + "\n"
            + request.client_reply
        )

        # Step 2: Reanalyse the combined information
        llm_analysis = await analyze_with_llm(
            combined_request
        )

        # Step 3: Verify new quotations and recalculate risk
        updated_analysis = build_analysis_response(
            source_text=combined_request,
            original_request=previous_analysis.original_request,
            llm_analysis=llm_analysis
        )

        # Step 4: Compare previous and updated requirements
        changes = build_rescan_changes(
            previous_analysis.requirements,
            updated_analysis.requirements
        )

        # Step 5: Return updated analysis and its diff
        result = RescanResponse(
            updated_analysis=updated_analysis,
            changes=changes
        )

        logger.info("Client-reply rescan completed successfully.")

        return result

    except LLMServiceError as error:

        logger.error("LLM service unavailable during rescan: %s", error)

        raise HTTPException(
            status_code=503,
            detail="AI rescan is temporarily unavailable. Please try again."
        )

    except Exception:

        logger.exception("Unexpected error during rescan.")

        raise HTTPException(
            status_code=500,
            detail="An unexpected error occurred while rescanning."
        )
