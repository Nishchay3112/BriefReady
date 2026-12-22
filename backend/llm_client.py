import importlib
import logging
import os

from dotenv import load_dotenv
from groq import AsyncGroq, GroqError
from pydantic import ValidationError

# fallback
try:
    genai = importlib.import_module("google.genai")
    genai_errors = importlib.import_module("google.genai.errors")
    types = importlib.import_module("google.genai.types")
    _GENAI_IMPORT_ERROR = None
except (ImportError, AttributeError) as error:
    genai = None
    genai_errors = None
    types = None
    _GENAI_IMPORT_ERROR = error

from schemas import (
    LLMAnalysis,
    LLMRequirementItem,
    LLMDeliverableItem,
    LLMClientQuestion,
    RequirementStatus,
    RequirementCategory,
    RequirementPriority,
    QuestionPriority
)

from prompts import SYSTEM_PROMPT, build_user_prompt


# --------------------------------------------------
# 1. Configuration
# --------------------------------------------------

load_dotenv()

logger = logging.getLogger(__name__)

GROQ_API_KEY = os.getenv("GROQ_API_KEY")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

GROQ_MODEL = os.getenv(
    "GROQ_MODEL",
    "openai/gpt-oss-120b"
)

GEMINI_MODEL = os.getenv(
    "GEMINI_MODEL",
    "gemini-3.8-flash"
)

USE_MOCK_LLM = os.getenv(
    "USE_MOCK_LLM",
    "false"
).lower() in ("true", "1", "yes")

MAX_SCHEMA_ATTEMPTS = 2


# --------------------------------------------------
# 2. Custom Errors
# --------------------------------------------------

class LLMServiceError(Exception):
    pass


class InvalidLLMOutputError(Exception):
    pass


# --------------------------------------------------
# 3. Mock Mode
# --------------------------------------------------

def build_mock_analysis(client_request: str) -> LLMAnalysis:

    cleaned_request = client_request.strip()
    quote = cleaned_request[:500]

    return LLMAnalysis(
        requirements=[
            LLMRequirementItem(
                status=RequirementStatus.UNCLEAR,
                category=RequirementCategory.OTHER,
                item="Mock mode: request requires manual review.",
                priority=RequirementPriority.HIGH,
                source_quote=quote,
                vague_terms=[],
                suggested_question=(
                    "Could you clarify the exact project "
                    "deliverables and acceptance criteria?"
                )
            )
        ],

        deliverables=[
            LLMDeliverableItem(
                title="Clarify project scope and deliverables",
                related_category=RequirementCategory.OTHER
            )
        ],

        questions=[
            LLMClientQuestion(
                question=(
                    "What exact deliverables and acceptance "
                    "criteria should the project satisfy?"
                ),
                priority=QuestionPriority.P1,
                related_category=RequirementCategory.OTHER
            )
        ]
    )


# --------------------------------------------------
# 4. Build API Messages
# --------------------------------------------------

def build_messages(
    client_request: str,
    is_retry: bool = False
) -> list[dict]:

    user_prompt = build_user_prompt(client_request)

    if is_retry:
        user_prompt += """

IMPORTANT: Your previous response did not pass the
application's Pydantic validation.

Re-analyse the original client request and generate
the complete response again.

Follow the required JSON schema exactly.
Do not omit required fields or introduce extra fields.

Return JSON only.
"""

    return [
        {
            "role": "system",
            "content": SYSTEM_PROMPT
        },
        {
            "role": "user",
            "content": user_prompt
        }
    ]


# --------------------------------------------------
# 5. Groq API Call
# --------------------------------------------------

async def call_groq(
    client_request: str,
    is_retry: bool = False
) -> str | None:

    messages = build_messages(
        client_request,
        is_retry
    )

    async with AsyncGroq(
        api_key=GROQ_API_KEY,
        timeout=40.0,
        max_retries=1
    ) as client:

        response = await client.chat.completions.create(
            model=GROQ_MODEL,
            messages=messages,

            response_format={
                "type": "json_schema",
                "json_schema": {
                    "name": "briefready_analysis",
                    "strict": False,
                    "schema": LLMAnalysis.model_json_schema()
                }
            },

            temperature=0.2,
            max_completion_tokens=4000
        )

    if not response.choices:
        return None

    return response.choices[0].message.content


# --------------------------------------------------
# 6. Gemini API Call (Fallback)
# --------------------------------------------------

async def call_gemini(
    client_request: str,
    is_retry: bool = False
) -> str | None:

    user_prompt = build_user_prompt(client_request)

    if is_retry:
        user_prompt += """

IMPORTANT: Your previous response did not pass the
application's Pydantic validation.

Re-analyse the original client request and return
the complete response using the required schema.

Return JSON only.
"""

    async with genai.Client(
        api_key=GEMINI_API_KEY
    ).aio as client:

        response = await client.models.generate_content(

            model=GEMINI_MODEL,

            contents=user_prompt,

            config=types.GenerateContentConfig(
                system_instruction=SYSTEM_PROMPT,
                response_mime_type="application/json",
                response_schema=LLMAnalysis,
                temperature=0.2,
                max_output_tokens=4000
            )
        )

    return response.text


# --------------------------------------------------
# 7. Call Provider + Validate Response
# --------------------------------------------------

async def call_with_schema_retry(
    provider_name: str,
    provider_function,
    client_request: str
) -> LLMAnalysis:

    for attempt in range(MAX_SCHEMA_ATTEMPTS):

        raw_response = await provider_function(
            client_request,
            is_retry=(attempt > 0)
        )

        try:

            # Convert JSON into a validated Pydantic object
            analysis = LLMAnalysis.model_validate_json(
                raw_response or ""
            )

            return analysis

        except ValidationError as error:

            if attempt == MAX_SCHEMA_ATTEMPTS - 1:

                raise InvalidLLMOutputError(
                    f"{provider_name} returned invalid "
                    "structured output after retry."
                ) from error

            logger.warning(
                "%s response failed validation. Retrying once.",
                provider_name
            )

    raise InvalidLLMOutputError(
        "No valid LLM response was obtained."
    )


# --------------------------------------------------
# 8. Main LLM Function
# --------------------------------------------------

async def analyze_with_llm(
    client_request: str
) -> LLMAnalysis:

    if not client_request or not client_request.strip():
        raise ValueError("Client request cannot be empty.")

    # Use mock mode when explicitly enabled
    if USE_MOCK_LLM:

        logger.info("Using mock LLM mode.")

        return build_mock_analysis(client_request)

    last_error = None

    # ----------------------------------------------
    # Try Groq first
    # ----------------------------------------------

    if GROQ_API_KEY:

        try:

            logger.info("Trying Groq primary provider.")

            return await call_with_schema_retry(
                "Groq",
                call_groq,
                client_request
            )

        except (GroqError, InvalidLLMOutputError, TimeoutError) as error:

            last_error = error

            logger.warning(
                "Groq failed (%s). Attempting Gemini fallback.",
                type(error).__name__
            )

    # ----------------------------------------------
    # Try Gemini if Groq fails
    # ----------------------------------------------

    if GEMINI_API_KEY:

        try:

            logger.info("Trying Gemini fallback provider.")

            return await call_with_schema_retry(
                "Gemini",
                call_gemini,
                client_request
            )

        except (
            genai_errors.APIError,
            InvalidLLMOutputError,
            TimeoutError
        ) as error:

            last_error = error

            logger.error(
                "Gemini also failed (%s).",
                type(error).__name__
            )

    # ----------------------------------------------
    # Neither provider succeeded
    # ----------------------------------------------

    if not GROQ_API_KEY and not GEMINI_API_KEY:

        raise LLMServiceError(
            "No LLM API key configured. "
            "Set GROQ_API_KEY or GEMINI_API_KEY."
        )

    raise LLMServiceError(
        "AI analysis is temporarily unavailable. "
        "Please try again shortly."
    ) from last_error
