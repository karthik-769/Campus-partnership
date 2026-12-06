import json
import os
import unittest
from unittest import mock

import httpx

from app.schemas.analysis import CollegeAnalysisRequest, CollegeAnalysisResponse
from app.services import analyzer, gemini

REPLY = {"college_summary": "x", "evidence_confidence": "low", "score_factors": [], "model_used": "claimed"}
REQUEST = CollegeAnalysisRequest(college={"_id": "1", "name": "X", "contacts": [{"officialChannel": "a@b.edu"}], "notes": "private"})


def fake_client(handler):
    real = httpx.AsyncClient
    return mock.patch.object(analyzer.httpx, "AsyncClient", lambda **kw: real(transport=httpx.MockTransport(handler), **kw))


class AnalyzerTests(unittest.IsolatedAsyncioTestCase):
    async def test_gemini_is_used_without_contacts_or_key_in_url(self):
        seen = {}

        def handler(request):
            seen["url"], seen["body"], seen["key"] = str(request.url), request.content.decode(), request.headers["x-goog-api-key"]
            return httpx.Response(200, json={"candidates": [{"content": {"parts": [{"text": json.dumps(REPLY)}]}}]})

        with mock.patch.dict(os.environ, {"GEMINI_API_KEY": "test-key"}), fake_client(handler):
            result = await analyzer.analyze_college(REQUEST)
        self.assertEqual(result.model_used, gemini.model_name())
        self.assertIsNone(result.fallback_reason)
        self.assertEqual(seen["key"], "test-key")
        self.assertNotIn("test-key", seen["url"])
        for private in ("a@b.edu", "private", '"_id"'):
            self.assertNotIn(private, seen["body"])

    async def test_rate_limit_and_bad_reply_fall_back_to_ollama(self):
        local = mock.AsyncMock(side_effect=lambda request: CollegeAnalysisResponse.model_validate(REPLY))
        for response, reason in ((httpx.Response(429), "rate limit"), (httpx.Response(200, json={}), "failed validation")):
            with mock.patch.dict(os.environ, {"GEMINI_API_KEY": "k"}), fake_client(lambda request: response), mock.patch.object(analyzer.ollama, "analyze_with_ollama", local):
                result = await analyzer.analyze_college(REQUEST)
            self.assertIn(reason, result.fallback_reason)
            self.assertEqual(result.model_used, analyzer.ollama.OLLAMA_MODEL)

    async def test_without_a_key_nothing_is_sent_to_google(self):
        local = mock.AsyncMock(return_value=CollegeAnalysisResponse.model_validate(REPLY))

        def handler(request):
            raise AssertionError("no request expected")

        with mock.patch.dict(os.environ, {"GEMINI_API_KEY": ""}), fake_client(handler), mock.patch.object(analyzer.ollama, "analyze_with_ollama", local):
            result = await analyzer.analyze_college(REQUEST)
        self.assertIsNone(result.fallback_reason)


if __name__ == "__main__":
    unittest.main()
