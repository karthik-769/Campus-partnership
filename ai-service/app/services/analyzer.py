"""Gemini first when a key is set; the local Ollama model if Gemini cannot answer."""
import json
import logging

import httpx
from fastapi import HTTPException
from pydantic import ValidationError

from app.prompts.college_analysis import SYSTEM_PROMPT, build_analysis_prompt
from app.schemas.analysis import CollegeAnalysisRequest, CollegeAnalysisResponse
from app.services import gemini, ollama

log = logging.getLogger("uvicorn.error")
GEMINI_TIMEOUT_SECONDS = 30.0


async def _with_gemini(request: CollegeAnalysisRequest) -> CollegeAnalysisResponse:
    safe = gemini.public_request(request)
    prompt = build_analysis_prompt(safe)
    async with httpx.AsyncClient(timeout=GEMINI_TIMEOUT_SECONDS) as client:
        content = await gemini.generate(client, SYSTEM_PROMPT, prompt)
    result = CollegeAnalysisResponse.model_validate(json.loads(content))
    return ollama._enrich_analysis(result, request)


def _reason(error: Exception) -> str:
    if isinstance(error, httpx.HTTPStatusError):
        code = error.response.status_code
        return "Gemini rate limit reached" if code == 429 else f"Gemini returned HTTP {code}"
    if isinstance(error, httpx.TimeoutException):
        return "Gemini timed out"
    if isinstance(error, httpx.HTTPError):
        return "Gemini could not be reached"
    return "Gemini reply failed validation"


async def analyze_college(request: CollegeAnalysisRequest) -> CollegeAnalysisResponse:
    fallback_reason = None
    if gemini.api_key():
        try:
            result = await _with_gemini(request)
            result.model_used, result.fallback_reason = gemini.model_name(), None
            return result
        except (httpx.HTTPError, ValueError, ValidationError) as error:
            fallback_reason = _reason(error)
            log.warning("%s; using Ollama instead", fallback_reason)

    try:
        result = await ollama.analyze_with_ollama(request)
    except HTTPException as error:
        if not fallback_reason:
            raise
        raise HTTPException(status_code=error.status_code, detail=f"{fallback_reason}. Fallback also failed: {error.detail}") from error
    # Set after validation so a model cannot claim to be another one.
    result.model_used, result.fallback_reason = ollama.OLLAMA_MODEL, fallback_reason
    return result
