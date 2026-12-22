import unicodedata

from schemas import (
    LLMRequirementItem,
    RequirementItem,
    RequirementStatus
)


# --------------------------------------------------
# 1. Known vague expressions
# --------------------------------------------------

VAGUE_TERMS = [
    "modern",
    "simple",
    "sleek",
    "clean",
    "professional",
    "quickly",
    "quick",
    "fast",
    "soon",
    "user-friendly",
    "intuitive",
    "easy",
    "seamless",
    "robust",
    "scalable",
    "premium",
    "beautiful",
    "attractive",
    "high-quality",
    "efficient",
    "flexible"
]


# --------------------------------------------------
# 2. Text Normalisation
# --------------------------------------------------

def normalize_text(text: str) -> str:

    # Standardise Unicode characters
    text = unicodedata.normalize("NFKC", text)

    # Make comparison case-insensitive
    text = text.casefold()

    # Replace punctuation with spaces
    characters = []

    for char in text:
        if unicodedata.category(char).startswith("P"):
            characters.append(" ")
        else:
            characters.append(char)

    text = "".join(characters)

    # Collapse consecutive whitespace
    text = " ".join(text.split())

    return text


# --------------------------------------------------
# 3. Verify whether a quotation exists
# --------------------------------------------------

def quote_exists(
    original_text: str,
    quote: str | None
) -> bool:

    # Missing or empty quotation cannot be verified
    if not quote:
        return False

    # Normalise both strings
    normalized_original = normalize_text(original_text)
    normalized_quote = normalize_text(quote)

    # Empty normalized quotes must never pass
    if not normalized_quote:
        return False

    # Add boundaries to prevent partial-word matches
    original_with_boundaries = " " + normalized_original + " "
    quote_with_boundaries = " " + normalized_quote + " "

    return quote_with_boundaries in original_with_boundaries


# --------------------------------------------------
# 4. Detect vague expressions
# --------------------------------------------------

def find_vague_terms(text: str) -> list[str]:

    normalized_text = " " + normalize_text(text) + " "

    found_terms = []

    for term in VAGUE_TERMS:

        normalized_term = normalize_text(term)
        search_term = " " + normalized_term + " "

        if search_term in normalized_text:
            found_terms.append(term)

    return found_terms


# --------------------------------------------------
# 5. Build the verified vague-term list
# --------------------------------------------------

def get_verified_vague_terms(
    original_quote: str,
    llm_vague_terms: list[str]
) -> list[str]:

    # Detect vague expressions independently
    detected_terms = find_vague_terms(original_quote)

    # Keep only unique terms
    result = []
    seen = set()

    # Add terms found by our deterministic scanner
    for term in detected_terms:
        normalized_term = normalize_text(term)

        if normalized_term not in seen:
            result.append(term)
            seen.add(normalized_term)

    # Check additional terms proposed by the LLM
    for term in llm_vague_terms:

        # A vague term must actually occur in the verified quote
        if quote_exists(original_quote, term):

            normalized_term = normalize_text(term)

            if normalized_term and normalized_term not in seen:
                result.append(term.strip())
                seen.add(normalized_term)

    return result


# --------------------------------------------------
# 6. Verify one LLM requirement
# --------------------------------------------------

def verify_requirement(
    original_request: str,
    llm_item: LLMRequirementItem
) -> RequirementItem:

    # Missing requirements have no source evidence to verify
    if llm_item.status == RequirementStatus.MISSING:

        return RequirementItem(
            status=RequirementStatus.MISSING,
            category=llm_item.category,
            item=llm_item.item,
            priority=llm_item.priority,
            source_quote=None,
            vague_terms=[],
            suggested_question=llm_item.suggested_question,
            quote_verified=None,
            verification_warning=None
        )

    # Check whether the quotation exists in the original request
    verified = quote_exists(
        original_request,
        llm_item.source_quote
    )

    # Keep the original status if the quote passes
    if verified:
        final_status = llm_item.status
        warning = None

    # Downgrade unverified requirements
    else:
        final_status = RequirementStatus.UNCLEAR

        warning = (
            "The source quote could not be verified "
            "against the original client request. "
            "This requirement has been marked Unclear."
        )

    # Scan vague terms only from verified source evidence
    if verified:
        final_vague_terms = get_verified_vague_terms(
            llm_item.source_quote,
            llm_item.vague_terms
        )
    else:
        final_vague_terms = []

    # Construct the backend-verified model
    return RequirementItem(
        status=final_status,
        category=llm_item.category,
        item=llm_item.item,
        priority=llm_item.priority,
        source_quote=llm_item.source_quote,
        vague_terms=final_vague_terms,
        suggested_question=llm_item.suggested_question,
        quote_verified=verified,
        verification_warning=warning
    )


# --------------------------------------------------
# 7. Verify all LLM requirements
# --------------------------------------------------

def verify_requirements(
    original_request: str,
    llm_requirements: list[LLMRequirementItem]
) -> list[RequirementItem]:

    verified_requirements = []

    for llm_item in llm_requirements:

        verified_item = verify_requirement(
            original_request,
            llm_item
        )

        verified_requirements.append(verified_item)

    return verified_requirements