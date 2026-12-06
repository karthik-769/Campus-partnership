"""Google Gemini call. Only an allow-list of fields leaves this computer."""
import os

import httpx

from app.schemas.analysis import CollegeAnalysisRequest

DEFAULT_MODEL = "gemini-3.1-flash-lite"
API_ROOT = "https://generativelanguage.googleapis.com/v1beta/models"

# Contacts, notes, provenance and database ids are deliberately absent.
COLLEGE_FIELDS = ("name", "institutionType", "city", "district", "state", "branches", "departments", "studentStrengthIndicators", "placementRequirements", "internshipRequirements", "trainingRequirements", "collaborationGoals")
METRIC_FIELDS = ("academicYear", "branch", "eligibleCount", "placedCount", "placementRate", "recruiterNames", "packageMetrics", "retrievedAt", "verificationStatus", "dataOrigin")
PROGRAM_FIELDS = ("name", "skills", "targetBranches", "targetAudience", "duration", "deliveryMode", "expectedOutcomes")


def api_key() -> str:
    return os.getenv("GEMINI_API_KEY", "").strip()


def model_name() -> str:
    return os.getenv("GEMINI_MODEL", "").strip() or DEFAULT_MODEL


def _pick(record: dict, fields: tuple[str, ...]) -> dict:
    return {key: record[key] for key in fields if key in record}


def public_request(request: CollegeAnalysisRequest) -> CollegeAnalysisRequest:
    college = _pick(request.college, COLLEGE_FIELDS)
    source = request.college.get("source") or {}
    college["source"] = _pick(source, ("dataOrigin", "verificationStatus", "retrievedAt"))
    return CollegeAnalysisRequest(
        college=college,
        placement_metrics=[_pick(item, METRIC_FIELDS) for item in request.placement_metrics],
        training_programs=[_pick(item, PROGRAM_FIELDS) for item in request.training_programs],
    )


async def generate(client: httpx.AsyncClient, system: str, prompt: str) -> str:
    response = await client.post(
        f"{API_ROOT}/{model_name()}:generateContent",
        # The key goes in a header so it never appears in URLs or access logs.
        headers={"x-goog-api-key": api_key()},
        json={
            "systemInstruction": {"parts": [{"text": system}]},
            "contents": [{"role": "user", "parts": [{"text": prompt}]}],
            "generationConfig": {"responseMimeType": "application/json"},
        },
    )
    response.raise_for_status()
    try:
        parts = response.json()["candidates"][0]["content"]["parts"]
        return "".join(part.get("text", "") for part in parts if not part.get("thought"))
    except (KeyError, IndexError, TypeError) as error:
        raise ValueError("Gemini returned no usable content") from error
