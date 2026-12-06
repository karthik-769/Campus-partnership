from typing import Annotated, Any, Literal, get_args

from pydantic import BaseModel, BeforeValidator, Field, field_validator, model_validator


def _label(*allowed: str):
    """Small models send labels in odd shapes; anything unrecognised becomes "unknown"."""
    def clean(value):
        text = value.strip().lower() if isinstance(value, str) else ""
        return text if text in allowed else "unknown"
    return BeforeValidator(clean)


Confidence = Annotated[Literal["high", "medium", "low", "unknown"], _label("high", "medium", "low")]
EvidenceStatus = Annotated[Literal["verified", "inferred", "unknown"], _label("verified", "inferred")]
SourceStatus = Annotated[Literal["verified", "unverified", "inferred", "unknown"], _label("verified", "unverified", "inferred")]


class CollegeAnalysisRequest(BaseModel):
    college: dict[str, Any]
    placement_metrics: list[dict[str, Any]] = Field(default_factory=list)
    training_programs: list[dict[str, Any]] = Field(default_factory=list)


class EvidenceItem(BaseModel):
    statement: str
    evidence: list[str] = Field(default_factory=list)
    evidence_status: SourceStatus = "unknown"

    @field_validator("evidence", mode="before")
    @classmethod
    def normalize_evidence(cls, value):
        if value is None:
            return []
        return value if isinstance(value, list) else [str(value)]


class ScoreFactor(BaseModel):
    name: Literal[
        "placement_gap",
        "student_opportunity",
        "data_freshness",
        "recruiter_activity",
        "training_need"
    ]
    rating: int = Field(ge=0, le=5)
    explanation: str = ""
    evidence: list[str] = Field(default_factory=list)

    @model_validator(mode="before")
    @classmethod
    def unreadable_rating_is_unknown(cls, value):
        if not isinstance(value, dict):
            return value
        try:
            rating = int(value.get("rating"))
        except (TypeError, ValueError):
            rating = -1
        if 0 <= rating <= 5:
            return {**value, "rating": rating, "explanation": str(value.get("explanation") or "")}
        # No evidence either, so the rating is later derived from the saved data.
        return {**value, "rating": 0, "explanation": "The model did not give a usable rating.", "evidence": []}

    @field_validator("evidence", mode="before")
    @classmethod
    def normalize_evidence(cls, value):
        if value is None:
            return []
        return value if isinstance(value, list) else [str(value)]


class OpportunityRecommendation(BaseModel):
    opportunity_type: Literal[
        "training",
        "workshop",
        "placement_preparation",
        "internship_readiness",
        "guest_lecture",
        "industrial_visit",
        "student_project"
    ]
    description: str
    relevant_departments: list[str] = Field(default_factory=list)
    supporting_information: list[str] = Field(default_factory=list)
    evidence_status: EvidenceStatus = "unknown"
    confidence: Confidence = "unknown"

    @model_validator(mode="before")
    @classmethod
    def normalize_short_opportunity(cls, value):
        if not isinstance(value, dict):
            return value

        normalized = dict(value)
        raw_type = str(normalized.get("opportunity_type", "")).strip().lower()
        aliases = {
            "placement": "placement_preparation",
            "internship": "internship_readiness",
            "technical_training": "training",
            "training program": "training",
            "training_program": "training",
            "technical_workshop": "workshop",
            "project": "student_project",
            "guest lecture": "guest_lecture",
            "industrial visit": "industrial_visit"
        }
        normalized["opportunity_type"] = aliases.get(raw_type, raw_type)
        normalized.setdefault("description", normalized.get("explanation", ""))
        normalized.setdefault("supporting_information", normalized.get("evidence", []))
        normalized.setdefault("relevant_departments", [])
        normalized.setdefault("evidence_status", "inferred")
        if "confidence" not in normalized:
            rating = normalized.get("rating")
            normalized["confidence"] = "high" if rating is not None and rating >= 4 else "medium" if rating is not None and rating >= 2 else "low"
        return normalized

    @field_validator("opportunity_type", mode="before")
    @classmethod
    def normalize_opportunity_type(cls, value):
        return value

    @field_validator("supporting_information", mode="before")
    @classmethod
    def normalize_supporting_information(cls, value):
        if value is None:
            return []
        return value if isinstance(value, list) else [str(value)]


class RecommendedProgram(BaseModel):
    name: str
    description: str = ""
    relevant_departments: list[str] = Field(default_factory=list)
    supporting_information: list[str] = Field(default_factory=list)
    evidence_status: EvidenceStatus = "unknown"
    confidence: Confidence = "unknown"

    @field_validator("supporting_information", mode="before")
    @classmethod
    def normalize_supporting_information(cls, value):
        if value is None:
            return []
        return value if isinstance(value, list) else [str(value)]


class CollegeAnalysisResponse(BaseModel):
    college_summary: str | dict[str, Any]
    placement_analysis: list[EvidenceItem] = Field(default_factory=list)
    identified_gaps: list[str | dict[str, Any]] = Field(default_factory=list)
    recommended_programs: list[RecommendedProgram] = Field(default_factory=list)
    opportunities: list[OpportunityRecommendation] = Field(default_factory=list)
    strengths: list[str | dict[str, Any]] = Field(default_factory=list)
    weaknesses: list[str | dict[str, Any]] = Field(default_factory=list)
    missing_information: list[str | dict[str, Any]] = Field(default_factory=list)
    score_factors: list[ScoreFactor] = Field(default_factory=list)
    model_used: str | None = None
    fallback_reason: str | None = None
    evidence_confidence: Confidence = "unknown"
    recommended_next_actions: list[str | dict[str, Any]] = Field(default_factory=list)

    @model_validator(mode="after")
    def ensure_identified_gaps_are_visible(self):
        # Small models sometimes omit or repeat a factor; keep exactly one of each.
        found = {}
        for factor in self.score_factors:
            found.setdefault(factor.name, factor)
        self.score_factors = [
            found.get(name) or ScoreFactor(name=name, rating=0, explanation="The model did not assess this factor.")
            for name in get_args(ScoreFactor.model_fields["name"].annotation)
        ]

        if self.identified_gaps:
            return self

        fallback = [*self.weaknesses, *self.missing_information]
        if fallback:
            self.identified_gaps = fallback
            return self

        self.identified_gaps = [
            {
                "name": factor.name,
                "explanation": factor.explanation,
                "rating": factor.rating,
                "evidence": factor.evidence,
                "status": "evidence_limited" if factor.rating == 0 else "potential_gap"
            }
            for factor in self.score_factors
            if factor.rating <= 2
        ]
        return self

    @field_validator("score_factors", mode="before")
    @classmethod
    def keep_readable_factors(cls, value):
        if isinstance(value, dict):  # {"placement_gap": {...}} instead of a list
            value = [{**item, "name": name} for name, item in value.items() if isinstance(item, dict)]
        names = get_args(ScoreFactor.model_fields["name"].annotation)
        return [item for item in value or [] if isinstance(item, ScoreFactor) or (isinstance(item, dict) and item.get("name") in names)]

    @field_validator("placement_analysis", mode="before")
    @classmethod
    def normalize_placement_analysis(cls, value):
        items = value if isinstance(value, list) else [value]
        return [item for item in items if isinstance(item, EvidenceItem) or (isinstance(item, dict) and isinstance(item.get("statement"), str))]

    @field_validator("recommended_programs", mode="before")
    @classmethod
    def normalize_recommended_programs(cls, value):
        items = value if isinstance(value, list) else [value]
        return [item for item in items if isinstance(item, RecommendedProgram) or (isinstance(item, dict) and isinstance(item.get("name"), str))]

    @field_validator("opportunities", mode="wrap")
    @classmethod
    def drop_unreadable_opportunities(cls, value, handler):
        kept = []
        for item in value if isinstance(value, list) else [value]:
            try:
                kept.extend(handler([item]))
            except ValueError:
                continue
        return kept

    @field_validator(
        "identified_gaps",
        "strengths",
        "weaknesses",
        "missing_information",
        "recommended_next_actions",
        mode="before"
    )
    @classmethod
    def normalize_optional_lists(cls, value):
        if value is None:
            return []
        return value if isinstance(value, list) else [value]
