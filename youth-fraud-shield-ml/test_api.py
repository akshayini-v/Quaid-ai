"""Tests for the ML prediction service. Run from this folder: python -m pytest -q"""
import json
from pathlib import Path

from fastapi.testclient import TestClient

from api import app

client = TestClient(app)
CLASSES = {"FRAUDULENT", "LEGITIMATE", "SUSPICIOUS"}


def test_health_reports_model_and_classes():
    res = client.get("/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert set(body["classes"]) == CLASSES


def test_predict_returns_label_scores_and_disclaimer():
    res = client.post("/predict", json={"text": "Pay a registration fee of Rs 1,999 to confirm your seat."})
    assert res.status_code == 200
    body = res.json()
    assert body["prediction"] in CLASSES
    assert set(body["scores"]) == CLASSES
    assert "not confirmed evidence of fraud" in body["disclaimer"]


def test_short_text_is_rejected():
    assert client.post("/predict", json={"text": "hi"}).status_code == 422


def test_missing_text_is_rejected():
    assert client.post("/predict", json={}).status_code == 422


def test_overlong_text_is_rejected():
    assert client.post("/predict", json={"text": "a" * 10001}).status_code == 422


def test_five_sample_offers_return_valid_shapes():
    offers = json.loads(Path(__file__).with_name("sample_offers.json").read_text(encoding="utf-8"))["offers"]
    assert len(offers) == 5
    for offer in offers:
        body = client.post("/predict", json={"text": offer["text"]}).json()
        assert body["prediction"] in CLASSES, offer["id"]
