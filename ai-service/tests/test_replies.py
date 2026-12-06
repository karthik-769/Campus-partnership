import unittest

from app.schemas.analysis import CollegeAnalysisResponse


class MalformedReplyTests(unittest.TestCase):
    def test_odd_shapes_become_unknown_instead_of_failing(self):
        result = CollegeAnalysisResponse.model_validate({
            "college_summary": "x",
            "evidence_confidence": {"unknown": "unknown"},
            "score_factors": {"training_need": {"rating": "4"}, "placement_gap": {"rating": {"unknown": 1}, "evidence": ["a"]}},
            "placement_analysis": [{"statement": "s", "evidence_status": ["verified"]}, "loose text"],
            "recommended_programs": [{"name": "p", "confidence": "HIGH"}],
            "opportunities": [{"opportunity_type": "hackathon", "description": "d"}, {"opportunity_type": "workshop", "description": "d"}],
        })
        self.assertEqual(result.evidence_confidence, "unknown")
        ratings = {factor.name: (factor.rating, factor.evidence) for factor in result.score_factors}
        self.assertEqual(ratings["training_need"][0], 4)
        self.assertEqual(ratings["placement_gap"], (0, []))
        self.assertEqual(result.placement_analysis[0].evidence_status, "unknown")
        self.assertEqual(result.recommended_programs[0].confidence, "high")
        self.assertEqual([item.opportunity_type for item in result.opportunities], ["workshop"])
