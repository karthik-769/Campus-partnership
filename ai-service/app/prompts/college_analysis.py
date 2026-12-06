import json

from app.schemas.analysis import CollegeAnalysisRequest


SYSTEM_PROMPT = """You are a careful campus partnership intelligence analyst.

Analyze only the college, placement metrics, and training programs supplied by the user.
Never invent placement numbers, contacts, recruiters, source URLs, or confirmed partnership offers.
Unknown information must be reported as unknown, not converted to zero.
Separate supplied facts from inferred recommendations using evidence_status.
An inferred opportunity is only a possible recommendation, never an existing offer.
Every score factor must appear exactly once with an integer rating from 0 to 5.
Return only valid JSON matching the requested schema. Do not use Markdown."""


def build_analysis_prompt(request: CollegeAnalysisRequest) -> str:
    supplied_data = {
        "college": request.college,
        "placement_metrics": request.placement_metrics,
        "training_programs": request.training_programs,
    }
    return f"""Analyze this supplied data for a college partnership opportunity.

Required score factors:
- placement_gap
- student_opportunity
- data_freshness
- recruiter_activity
- training_need

Return a JSON object with these fields:
college_summary, placement_analysis, identified_gaps, recommended_programs,
opportunities, strengths, weaknesses, missing_information, score_factors,
evidence_confidence, recommended_next_actions.

college_summary may be a short string or an object containing the college identity.
identified_gaps, strengths, weaknesses, missing_information, and
recommended_next_actions may be strings or evidence/action objects.
Each score_factors item must have exactly: name, rating, explanation, evidence.
Each placement_analysis item must have: statement, evidence, evidence_status.
Each recommended_programs item must have: name, description, relevant_departments,
supporting_information, evidence_status, confidence.
Each opportunity must have: opportunity_type, description, relevant_departments,
supporting_information, evidence_status, confidence.
Use only these evidence_status values: verified, unverified, inferred, unknown.
Use only these confidence values: high, medium, low, unknown.
Use only the five exact score factor names listed above.

The score_factors array must contain all five factors exactly once, even when
the evidence is unknown. Do not invent a rating; use rating 0 with an
explanation that the factor is unknown, and keep the evidence list empty.
Do not use rating 0 merely because one data field is missing. If the supplied
college requirements, training needs, branches, placement metrics, or source
metadata provide a reasonable basis for an assessment, use a rating from 1 to
5 and include the supplied-data path as evidence, such as
college.trainingRequirements or placement_metrics[0].placementRate.
Use rating 0 only when there is no reasonable basis for assessing the factor.

Supplied data:
{json.dumps(supplied_data, ensure_ascii=False, default=str)}"""
