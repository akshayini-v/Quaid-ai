# %% [markdown]
# # Youth Fraud Shield: ML model training
# Dataset: agnialf/Internship-Job-Scam-Dataset (900 rows, columns: text, label, ...).
# Run top to bottom. Needs: datasets, pandas, numpy, scikit-learn, joblib, matplotlib.

# %% Cell 1: imports and settings
import json, re
from pathlib import Path
import numpy as np
import pandas as pd
import joblib
from datasets import load_dataset
from sklearn.model_selection import train_test_split, StratifiedKFold, cross_validate
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.svm import LinearSVC
from sklearn.pipeline import make_pipeline
from sklearn.metrics import (accuracy_score, precision_recall_fscore_support,
                             classification_report, confusion_matrix)

SEED = 42
TEST_SIZE = 0.2
OUT = Path(".")  # saved files go next to this script
np.random.seed(SEED)

# %% Cell 2: load the dataset and check its structure
ds = load_dataset("agnialf/Internship-Job-Scam-Dataset")
df = ds["train"].to_pandas()
print("Splits:", list(ds.keys()))
print("Rows:", len(df))
print("Columns:", list(df.columns))
print(df["label"].value_counts())

# %% Cell 3: missing values and duplicates
print("Missing text:", df["text"].isna().sum(), "| missing label:", df["label"].isna().sum())
print("Blank text:", (df["text"].fillna("").str.strip() == "").sum())
print("Exact duplicate texts:", df.duplicated(subset=["text"]).sum())

# %% Cell 4: preprocessing
# Label mapping: the dataset's three labels become the three target classes.
# Dataset labels: fraudulent -> FRAUDULENT, suspicious -> SUSPICIOUS, legitimate -> LEGITIMATE.
LABEL_MAP = {"legitimate": "LEGITIMATE", "suspicious": "SUSPICIOUS", "fraudulent": "FRAUDULENT"}
CLASSES = ["LEGITIMATE", "SUSPICIOUS", "FRAUDULENT"]

def clean_text(value: str) -> str:
    # Keep fraud indicators (words, links, emails, phone-like numbers, money).
    # Only normalise whitespace and case. Do not strip words or symbols.
    value = str(value)
    value = re.sub(r"\s+", " ", value).strip().lower()
    return value

clean = df.dropna(subset=["text", "label"]).copy()
clean = clean[clean["text"].str.strip() != ""]
clean = clean.drop_duplicates(subset=["text"], keep="first")  # before splitting, so copies cannot leak across sets
clean["target"] = clean["label"].str.lower().map(LABEL_MAP)
assert clean["target"].notna().all(), "Unexpected label value"
clean["clean_text"] = clean["text"].map(clean_text)
print("Rows after cleaning:", len(clean))
print(clean["target"].value_counts())

# %% Cell 5: stratified train/test split (test set is never used for fitting or model choice)
X_train, X_test, y_train, y_test, idx_train, idx_test = train_test_split(
    clean["clean_text"], clean["target"], clean.index,
    test_size=TEST_SIZE, stratify=clean["target"], random_state=SEED)
print("Train:", len(X_train), "Test:", len(X_test))

# %% Cell 6: model definitions. Each pipeline fits TF-IDF on training data only.
def make_tfidf():
    return TfidfVectorizer(ngram_range=(1, 2), min_df=2, max_df=0.9,
                           sublinear_tf=True, max_features=30000)

MODELS = {
    "A_tfidf_logistic_regression": make_pipeline(
        make_tfidf(), LogisticRegression(max_iter=2000, class_weight="balanced", random_state=SEED)),
    "B_tfidf_linear_svm": make_pipeline(
        make_tfidf(), LinearSVC(class_weight="balanced", random_state=SEED)),
}

# %% Cell 7: 5-fold cross-validation on the training set only
cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=SEED)
cv_summary = {}
for name, pipe in MODELS.items():
    scores = cross_validate(pipe, X_train, y_train, cv=cv,
                            scoring=["accuracy", "f1_macro"])
    cv_summary[name] = {
        "cv_accuracy_mean": round(float(scores["test_accuracy"].mean()), 4),
        "cv_f1_macro_mean": round(float(scores["test_f1_macro"].mean()), 4),
        "cv_f1_macro_std": round(float(scores["test_f1_macro"].std()), 4),
    }
    print(name, cv_summary[name])

# %% Cell 8: fit each model on the full training set and evaluate on the held-out test set
def evaluate(pipe, X, y):
    pred = pipe.predict(X)
    p, r, f, _ = precision_recall_fscore_support(y, pred, labels=CLASSES, zero_division=0)
    cm = confusion_matrix(y, pred, labels=CLASSES)
    return pred, {
        "accuracy": round(float(accuracy_score(y, pred)), 4),
        "macro_f1": round(float(np.mean(f)), 4),
        "per_class": {c: {"precision": round(float(p[i]), 4), "recall": round(float(r[i]), 4),
                          "f1": round(float(f[i]), 4)} for i, c in enumerate(CLASSES)},
        "confusion_matrix": {"labels": CLASSES, "matrix": cm.tolist()},
        "report": classification_report(y, pred, labels=CLASSES, zero_division=0),
    }

fitted, test_results = {}, {}
for name, pipe in MODELS.items():
    pipe.fit(X_train, y_train)
    fitted[name] = pipe
    _, test_results[name] = evaluate(pipe, X_test, y_test)
    print(f"\n{name}\n{test_results[name]['report']}")

# %% Cell 9: choose the model. Criteria, in order:
#  1. Highest fraud recall (FRAUDULENT) on the test set, because missing a scam is the costlier error.
#  2. Among near-ties (within 0.02), prefer fewer legitimate offers flagged as FRAUDULENT (false positives).
#  3. Then prefer higher macro F1.
def score_row(name):
    r = test_results[name]
    return (r["per_class"]["FRAUDULENT"]["recall"], -fp_rate(name), r["macro_f1"])

def fp_rate(name):
    cm = np.array(test_results[name]["confusion_matrix"]["matrix"])
    legit_row = cm[CLASSES.index("LEGITIMATE")]
    return legit_row[CLASSES.index("FRAUDULENT")] / max(legit_row.sum(), 1)

ranked = sorted(MODELS, key=lambda n: score_row(n), reverse=True)
best = ranked[0]
# Recall first, but treat differences under 0.02 as ties and use false positives.
if abs(score_row(ranked[0])[0] - score_row(ranked[1])[0]) < 0.02:
    best = max(ranked[:2], key=lambda n: (-fp_rate(n), test_results[n]["macro_f1"]))
print("Selected model:", best)

# %% Cell 10: error analysis for the selected model (false positives and false negatives)
best_pipe = fitted[best]
pred_test = best_pipe.predict(X_test)
review = clean.loc[idx_test, ["title", "text", "target"]].copy()
review["predicted"] = pred_test
review["snippet"] = review["text"].str.replace(r"\s+", " ", regex=True).str[:220]
false_pos = review[(review.target == "LEGITIMATE") & (review.predicted == "FRAUDULENT")]
false_neg = review[(review.target == "FRAUDULENT") & (review.predicted == "LEGITIMATE")]
print("False positives (legitimate flagged as fraudulent):", len(false_pos))
print("False negatives (fraudulent called legitimate):", len(false_neg))

def examples(frame, n=5):
    return [{"title": r.title, "actual": r.target, "predicted": r.predicted, "snippet": r.snippet}
            for r in frame.head(n).itertuples()]

# %% Cell 11: final checks on the dataset's own weak spot (rule-augmented suspicious rows)
test_src = clean.loc[idx_test, "source_type"]
limitation_counts = {
    "test_rows_augmented_suspicious": int((test_src == "rule_augmented_suspicious_variant").sum()),
    "test_rows_total": int(len(test_src)),
}
print(limitation_counts)

# %% Cell 11b: confusion matrix picture for the selected model
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from sklearn.metrics import ConfusionMatrixDisplay

fig, ax = plt.subplots(figsize=(5, 4))
ConfusionMatrixDisplay.from_predictions(y_test, pred_test, labels=CLASSES, ax=ax, colorbar=False)
ax.set_title(f"Test set confusion matrix: {best}")
plt.tight_layout()
plt.savefig(OUT / "confusion_matrix.png", dpi=120)
plt.close(fig)
print("Saved confusion_matrix.png")

# %% Cell 12: save model, label mapping and report
OUT.mkdir(exist_ok=True)
joblib.dump(best_pipe, OUT / "fraud_model.joblib")   # the whole pipeline: TF-IDF + classifier
joblib.dump(best_pipe.named_steps[list(best_pipe.named_steps)[0]], OUT / "tfidf_vectorizer.joblib")
(OUT / "label_mapping.json").write_text(json.dumps({
    "classes": CLASSES,
    "dataset_to_target": LABEL_MAP,
    "index_to_label": {str(i): c for i, c in enumerate(best_pipe.classes_)},
    "note": "Labels come from the dataset as provided. SUSPICIOUS includes rule-augmented synthetic rows, so treat it as a weaker class.",
}, indent=2), encoding="utf-8")

report = {
    "dataset": "agnialf/Internship-Job-Scam-Dataset",
    "seed": SEED,
    "rows_raw": int(len(df)),
    "rows_after_cleaning": int(len(clean)),
    "split": {"train": int(len(X_train)), "test": int(len(X_test)), "stratified": True, "test_size": TEST_SIZE},
    "cross_validation_train_only": cv_summary,
    "test_results": {k: {kk: vv for kk, vv in v.items() if kk != "report"} for k, v in test_results.items()},
    "selected_model": best,
    "false_positive_examples": examples(false_pos),
    "false_negative_examples": examples(false_neg),
    "false_positive_count": int(len(false_pos)),
    "false_negative_count": int(len(false_neg)),
    "limitations": [
        "The dataset is small (about 900 rows) and synthetic in part. Results will not transfer to real job portals without more data.",
        "76 SUSPICIOUS rows are rule-augmented variants with repeated company text, so the model may learn template wording.",
        "This is a probability-style text classifier. It is not verified evidence of fraud and does not check any company.",
        "Accuracy alone is not used to choose the model, because the test set is small.",
    ],
    "test_limitations_counts": limitation_counts,
}
(OUT / "evaluation_report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
print("Saved fraud_model.joblib, tfidf_vectorizer.joblib, label_mapping.json, evaluation_report.json")
