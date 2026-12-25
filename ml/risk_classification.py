import numpy as np
import pandas as pd

# ==========================================
# HEATSHIELD AI - RISK CLASSIFICATION
# ==========================================

# Risk thresholds (°C)
LOW_LIMIT = 32.2
EXTREME_LIMIT = 39.4

def classify_heat_risk(heat_index):

    if pd.isna(heat_index):
        return np.nan

    if heat_index < LOW_LIMIT:
        return "Low"

    elif heat_index < EXTREME_LIMIT:
        return "High"

    else:
        return "Extreme"


def create_risk_labels(df):

    result = df.copy()

    result["future_risk"] = (
        result["heat_index_3h_ahead"]
        .apply(classify_heat_risk)
    )

    return result


print("HeatShield AI risk classification functions loaded.")
# ==========================================
# DATASET PREPARATION
# ==========================================

def prepare_classification_data(df):

    data = df.copy()

    # Create future risk labels
    data = create_risk_labels(data)

    # Extract hour
    data["hour"] = pd.to_datetime(
        data["datetime"]
    ).dt.hour

    # Remove rows without future targets
    data = data.dropna(
        subset=["future_risk"]
    ).copy()

    # Features and target
    X = data[
        ["temperature_c", "humidity_pct", "hour"]
    ]

    y = data["future_risk"]

    return X, y, data


print("Classification dataset preparation function loaded.")
# ==========================================
# CHRONOLOGICAL DATASET SPLITTING
# ==========================================

def split_classification_data(data):

    train = data[
        data["datetime"].dt.year <= 2023
    ].copy()

    validation = data[
        data["datetime"].dt.year == 2024
    ].copy()

    test = data[
        data["datetime"].dt.year == 2025
    ].copy()

    # Remove final 3 observations to prevent
    # future-target leakage across year boundaries
    train = train.iloc[:-3].copy()
    validation = validation.iloc[:-3].copy()

    features = [
        "temperature_c",
        "humidity_pct",
        "hour"
    ]

    target = "future_risk"

    X_train = train[features]
    y_train = train[target]

    X_val = validation[features]
    y_val = validation[target]

    X_test = test[features]
    y_test = test[target]

    return (
        X_train, X_val, X_test,
        y_train, y_val, y_test
    )


print("Chronological splitting function loaded.")
# ==========================================
# LOGISTIC REGRESSION MODEL
# ==========================================

from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression

def build_risk_classifier():

    classifier = Pipeline([
        ("scaler", StandardScaler()),

        ("logistic_regression", LogisticRegression(
            class_weight="balanced",
            max_iter=2000,
            random_state=42
        ))
    ])

    return classifier


print("Logistic Regression classifier function loaded.")
# ==========================================
# MODEL EVALUATION
# ==========================================

from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    classification_report,
    confusion_matrix
)

def evaluate_risk_classifier(model, X, y, dataset_name):

    predictions = model.predict(X)

    print(f"\n========== {dataset_name} RESULTS ==========")

    print("Accuracy:",
          round(accuracy_score(y, predictions), 4))

    print("Precision (Macro):",
          round(precision_score(
              y, predictions, average="macro", zero_division=0
          ), 4))

    print("Recall (Macro):",
          round(recall_score(
              y, predictions, average="macro", zero_division=0
          ), 4))

    print("F1-Score (Macro):",
          round(f1_score(
              y, predictions, average="macro", zero_division=0
          ), 4))

    print("\nClassification Report:")
    print(classification_report(
        y,
        predictions,
        labels=["Low", "High", "Extreme"],
        zero_division=0
    ))

    print("\nConfusion Matrix:")
    print(confusion_matrix(
        y,
        predictions,
        labels=["Low", "High", "Extreme"]
    ))

    return predictions


print("Model evaluation function loaded.")
# ==========================================
# CLASSIFIER TRAINING
# ==========================================

def train_risk_classifier(X_train, y_train):

    model = build_risk_classifier()

    print("Training Logistic Regression...")

    model.fit(X_train, y_train)

    print("Training completed successfully!")

    print("\nTraining samples:", len(X_train))
    print("Classes learned:", model.classes_)

    return model


print("Classifier training function loaded.")

def build_risk_classifier_unbalanced():
    classifier = Pipeline([
        ("scaler", StandardScaler()),
        ("logistic_regression", LogisticRegression(
            max_iter=2000,
            random_state=42
        ))
    ])
    return classifier