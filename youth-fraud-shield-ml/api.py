"""
FastAPI prediction service for the Youth Fraud Shield text model.

Run:  uvicorn api:app --host 127.0.0.1 --port 8000

The Node.js backend calls POST /predict. The model only gives a text prediction.
It is one signal for the shared analysis engine, not proof of fraud.
"""
import json
import re
from pathlib import Path

import joblib
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

HERE = Path(__file__).resolve().parent
MODEL_PATH = HERE / "fraud_model.joblib"
LABEL_PATH = HERE / "label_mapping.json"

DISCLAIMER = (
    "Machine-learning prediction from job-offer wording only. It is not confirmed evidence of fraud, "
    "and it does not verify any company."
)


def clean_text(value: str) -> str:
    # Must match the cleaning used in train_model.py.
    return re.sub(r"\s+", " ", value).strip().lower()


class PredictRequest(BaseModel):
    text: str = Field(min_length=10, max_length=10000)


class PredictResponse(BaseModel):
    prediction: str
    scores: dict[str, float]
    model: str
    disclaimer: str


def load_artifacts():
    if not MODEL_PATH.exists():
        raise RuntimeError(f"Model file not found: {MODEL_PATH.name}. Run train_model.py first.")
    model = joblib.load(MODEL_PATH)
    mapping = json.loads(LABEL_PATH.read_text(encoding="utf-8"))
    return model, mapping


app = FastAPI(title="Youth Fraud Shield ML", version="1.0.0")
model, mapping = load_artifacts()
MODEL_NAME = "tfidf_linear_svm_v1"


@app.get("/health")
def health():
    return {"status": "ok", "model": MODEL_NAME, "classes": list(model.classes_)}


@app.post("/predict", response_model=PredictResponse)
def predict(body: PredictRequest):
    text = clean_text(body.text)
    if not text:
        raise HTTPException(status_code=422, detail="Text is empty after cleaning.")
    label = str(model.predict([text])[0])
    # LinearSVC gives signed decision values, not probabilities. Higher means more confident for that class.
    raw = model.decision_function([text])[0]
    scores = {str(c): round(float(s), 4) for c, s in zip(model.classes_, raw)}
    return PredictResponse(prediction=label, scores=scores, model=MODEL_NAME, disclaimer=DISCLAIMER)
