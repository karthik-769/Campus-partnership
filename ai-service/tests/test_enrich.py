import unittest

from app.schemas.analysis import CollegeAnalysisRequest, CollegeAnalysisResponse
from app.services.ollama import _enrich_analysis, _freshness


class EnrichTests(unittest.TestCase):
    def test_fallback_programs_are_inferred_and_missing_data_stays_unknown(self):
        request = CollegeAnalysisRequest(college={"name": "X"}, training_programs=[{"name": "Python"}])
        response = CollegeAnalysisResponse(
            college_summary="x",
            evidence_confidence="low",
            score_factors=[{"name": "placement_gap", "rating": 5, "explanation": "made up", "evidence": ["guess"]}],
        )
        result = _enrich_analysis(response, request)
        self.assertEqual(len(result.score_factors), 5)
        self.assertEqual(result.score_factors[0].rating, 0)
        self.assertEqual(result.recommended_programs[0].evidence_status, "inferred")

    def test_old_data_rates_low(self):
        self.assertEqual(_freshness([{"retrievedAt": "2001-01-01T00:00:00Z"}])[0], 1)
        self.assertEqual(_freshness([])[0], 0)


if __name__ == "__main__":
    unittest.main()
