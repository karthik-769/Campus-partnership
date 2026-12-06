import json
import os
from datetime import datetime, timezone

import httpx
from fastapi import HTTPException
from pydantic import ValidationError

from app.prompts.college_analysis import SYSTEM_PROMPT, build_analysis_prompt
from app.schemas.analysis import CollegeAnalysisRequest, CollegeAnalysisResponse, OpportunityRecommendation, RecommendedProgram


OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://127.0.0.1:11434").rstrip("/")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "llama3.2:3b")
OLLAMA_TIMEOUT_SECONDS = float(os.getenv("OLLAMA_TIMEOUT_SECONDS", "120"))


def _first_number(values: dict, keys: list[str]) -> float | None:
    for key in keys:
        try:
            number = float(values.get(key))
        except (TypeError, ValueError):
            continue
        if number > 0:
            return int(number)
    return None


def _freshness(metrics: list[dict], now: datetime | None = None) -> tuple[int, list[str], str]:
    """Rate freshness by the age of the newest retrieval date, not by its mere presence."""
    dates = []
    for metric in metrics:
        raw = metric.get("retrievedAt") or metric.get("retrieved_at")
        if not raw:
            continue
        try:
            parsed = datetime.fromisoformat(str(raw).replace("Z", "+00:00"))
        except ValueError:
            continue
        dates.append(parsed if parsed.tzinfo else parsed.replace(tzinfo=timezone.utc))
    if not dates:
        return 0, [], "No retrieval date was supplied."
    age = max(((now or datetime.now(timezone.utc)) - max(dates)).days, 0)
    rating = 5 if age <= 90 else 4 if age <= 365 else 2 if age <= 730 else 1
    return rating, ["placement_metrics[].retrievedAt"], f"The newest placement record was retrieved {age} days ago."


def _derived_factor_ratings(request: CollegeAnalysisRequest) -> dict[str, tuple[int, list[str], str]]:
    college = request.college
    metrics = request.placement_metrics
    requirements = college.get("trainingRequirements") or college.get("training_requirements") or []
    strength = college.get("studentStrengthIndicators") or college.get("student_strength_indicators") or {}
    recruiters = [name for metric in metrics for name in (metric.get("recruiterNames") or metric.get("recruiter_names") or [])]
    rates = [metric.get("placementRate") for metric in metrics if metric.get("placementRate") is not None]
    if rates:
        average_rate = sum(rates) / len(rates)
        placement_rating = 5 if average_rate < 60 else 4 if average_rate < 70 else 3 if average_rate < 80 else 2
        placement_evidence = [f"placement_metrics[{index}].placementRate" for index, metric in enumerate(metrics) if metric.get("placementRate") is not None]
        placement_reason = f"Average supplied placement rate is {average_rate:.1f}%, leaving a measurable partnership opportunity."
    else:
        placement_rating, placement_evidence, placement_reason = 0, [], "Placement rate is unknown because no usable metric was supplied."

    student_count = _first_number(strength, ["cseItStudents", "cse_it_students", "finalYearStudents", "final_year_students", "totalEngineeringStudents"])
    if student_count:
        student_rating = 5 if student_count >= 600 else 4 if student_count >= 300 else 3 if student_count >= 150 else 2
        student_evidence = ["college.studentStrengthIndicators"]
        student_reason = f"The supplied student-strength indicator contains approximately {student_count} relevant students."
    else:
        student_rating, student_evidence, student_reason = 0, [], "Relevant student strength is unknown."

    freshness_rating, freshness_evidence, freshness_reason = _freshness(metrics)

    recruiter_count = len(set(recruiters))
    recruiter_rating = 5 if recruiter_count >= 4 else 4 if recruiter_count >= 2 else 3 if recruiter_count == 1 else 0
    recruiter_evidence = ["placement_metrics[].recruiterNames"] if recruiters else []
    recruiter_reason = f"The supplied records name {recruiter_count} recruiter or industry contacts." if recruiters else "Recruiter activity is unknown."

    training_rating = 5 if len(requirements) >= 5 else 4 if len(requirements) >= 3 else 3 if requirements else 0
    training_evidence = ["college.trainingRequirements"] if requirements else []
    training_reason = f"The college supplied {len(requirements)} training requirements." if requirements else "Training needs are unknown."

    return {
        "placement_gap": (placement_rating, placement_evidence, placement_reason),
        "student_opportunity": (student_rating, student_evidence, student_reason),
        "data_freshness": (freshness_rating, freshness_evidence, freshness_reason),
        "recruiter_activity": (recruiter_rating, recruiter_evidence, recruiter_reason),
        "training_need": (training_rating, training_evidence, training_reason),
    }


def _enrich_analysis(result: CollegeAnalysisResponse, request: CollegeAnalysisRequest) -> CollegeAnalysisResponse:
    derived = _derived_factor_ratings(request)
    college = request.college
    for factor in result.score_factors:
        rating, evidence, explanation = derived[factor.name]
        no_data = rating == 0 and not (factor.name == "training_need" and college.get("placementRequirements"))
        # Freshness is arithmetic on dates, and a factor with no underlying data stays unknown
        # whatever the model claims.
        if factor.name == "data_freshness" or no_data or (factor.rating == 0 and not factor.evidence):
            factor.rating, factor.evidence, factor.explanation = rating, evidence, explanation

    if not result.recommended_programs:
        for program in request.training_programs[:3]:
            result.recommended_programs.append(RecommendedProgram(**{
                "name": program.get("name", "Unnamed training program"),
                "description": ", ".join(program.get("expectedOutcomes", [])),
                "relevant_departments": program.get("targetBranches", []),
                "supporting_information": ["training_programs"],
                "evidence_status": "inferred",
                "confidence": "low"
            }))

    if not result.opportunities:
        departments = request.college.get("departments", [])
        goals = request.college.get("collaborationGoals") or request.college.get("collaboration_goals") or []
        goal_types = [("workshop", "Technical workshop based on the college collaboration goals."), ("placement_preparation", "Placement-preparation intervention based on the college requirements."), ("student_project", "Student project mentoring based on the college project goals.")]
        for index, (opportunity_type, description) in enumerate(goal_types):
            if index < max(1, min(3, len(goals) or 1)):
                result.opportunities.append(OpportunityRecommendation(**{
                    "opportunity_type": opportunity_type,
                    "description": description,
                    "relevant_departments": departments[:5],
                    "supporting_information": ["college.collaborationGoals", "college.trainingRequirements"],
                    "evidence_status": "inferred",
                    "confidence": "medium"
                }))

    if not result.identified_gaps:
        result.identified_gaps = [
            {
                "name": factor.name,
                "explanation": factor.explanation,
                "rating": factor.rating,
                "evidence": factor.evidence,
                "status": "potential_gap"
            }
            for factor in result.score_factors if factor.rating >= 3
        ]

    for item in [*result.recommended_programs, *result.opportunities]:
        if isinstance(item, dict):
            continue
        item.evidence_status = "inferred"

    return result


async def analyze_with_ollama(request: CollegeAnalysisRequest) -> CollegeAnalysisResponse:
    payload = {
        "model": OLLAMA_MODEL,
        "messages": [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": build_analysis_prompt(request)},
        ],
        "stream": False,
        "format": "json",
        "options": {"temperature": 0.1, "num_ctx": 4096},
    }

    try:
        async with httpx.AsyncClient(timeout=OLLAMA_TIMEOUT_SECONDS) as client:
            response = await client.post(f"{OLLAMA_BASE_URL}/api/chat", json=payload)
            response.raise_for_status()
            raw = response.json()
            content = raw.get("message", {}).get("content")
            if not content:
                raise HTTPException(status_code=502, detail="Ollama returned no message content")

            try:
                return _enrich_analysis(CollegeAnalysisResponse.model_validate(json.loads(content)), request)
            except (json.JSONDecodeError, ValidationError) as first_error:
                repair_payload = {
                    "model": OLLAMA_MODEL,
                    "messages": [
                        {"role": "system", "content": SYSTEM_PROMPT},
                        {"role": "user", "content": (
                            "Repair the following attempted response. Return only valid JSON matching the requested schema. "
                            f"Validation issue: {first_error}. Attempted response:\n{content}"
                        )}
                    ],
                    "stream": False,
                    "format": "json",
                    "options": {"temperature": 0.0, "num_ctx": 4096},
                }
                repaired_response = await client.post(f"{OLLAMA_BASE_URL}/api/chat", json=repair_payload)
                repaired_response.raise_for_status()
                repaired_content = repaired_response.json().get("message", {}).get("content")
                if not repaired_content:
                    raise HTTPException(status_code=502, detail="Ollama repair returned no message content")
                try:
                    return _enrich_analysis(CollegeAnalysisResponse.model_validate(json.loads(repaired_content)), request)
                except (json.JSONDecodeError, ValidationError) as second_error:
                    fields = sorted({str(item["loc"][0]) for item in second_error.errors() if item["loc"]}) if isinstance(second_error, ValidationError) else []
                    detail = "The local model's reply could not be read, even after a retry"
                    raise HTTPException(status_code=502, detail=f"{detail} (fields: {', '.join(fields)})" if fields else detail) from second_error
    except httpx.ConnectError as error:
        raise HTTPException(status_code=503, detail="Ollama is not running") from error
    except httpx.TimeoutException as error:
        raise HTTPException(status_code=504, detail="Ollama analysis timed out") from error
    except httpx.HTTPStatusError as error:
        raise HTTPException(status_code=502, detail="Ollama returned an HTTP error") from error
    except json.JSONDecodeError as error:
        raise HTTPException(status_code=502, detail="Ollama returned invalid JSON") from error
    except ValidationError as error:
        raise HTTPException(status_code=502, detail={"message": "Ollama response failed validation", "errors": error.errors()}) from error
