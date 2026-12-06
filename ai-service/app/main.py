import os
from datetime import datetime, timezone

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI

load_dotenv()  # must run before the service modules read their settings

from app.schemas.analysis import CollegeAnalysisRequest, CollegeAnalysisResponse
from app.services import gemini
from app.services.analyzer import analyze_college

OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://127.0.0.1:11434")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "llama3.2:3b")
OLLAMA_TIMEOUT_SECONDS = float(os.getenv("OLLAMA_TIMEOUT_SECONDS", "120"))

app = FastAPI(title="Campus Partnership AI Service", version="0.1.0")


@app.get("/health")
async def health():
    ollama_status = "unavailable"
    try:
        async with httpx.AsyncClient(timeout=3) as client:
            response = await client.get(f"{OLLAMA_BASE_URL}/api/tags")
            response.raise_for_status()
            models = response.json().get("models", [])
            model_names = [model.get("name") for model in models]
            ollama_status = "connected" if OLLAMA_MODEL in model_names else "model_not_found"
    except (httpx.HTTPError, ValueError):
        pass

    return {
        "status": "ok",
        "service": "ai-service",
        "gemini": "configured" if gemini.api_key() else "not_configured",
        "geminiModel": gemini.model_name() if gemini.api_key() else None,
        "ollama": ollama_status,
        "model": OLLAMA_MODEL,
        "timestamp": datetime.now(timezone.utc).isoformat()
    }


@app.post("/analyze/college", response_model=CollegeAnalysisResponse)
async def analyze_college_route(request: CollegeAnalysisRequest):
    return await analyze_college(request)
