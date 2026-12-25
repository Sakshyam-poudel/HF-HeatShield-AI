
from pathlib import Path

import joblib
import numpy as np
import pandas as pd


# ============================================================
# 1. MODEL LOADING
# ============================================================

BASE_DIR = Path(__file__).resolve().parent
MODEL_DIR = BASE_DIR / "models"

# Random Forest regression model (unchanged)
MODEL_PATH = MODEL_DIR / "model.pkl"
model = joblib.load(MODEL_PATH)

# New four-class Logistic Regression validation model
RISK_MODEL_PATH = MODEL_DIR / "risk_classifier_4class_validation.pkl"
risk_bundle = joblib.load(RISK_MODEL_PATH)

risk_model = risk_bundle["model"]
DANGEROUS_THRESHOLD = float(risk_bundle["dangerous_threshold"])

FEATURE_COLUMNS = [
    "temperature_c",
    "humidity_pct",
    "hour"
]

RISK_CLASSES = [
    "Normal",
    "Caution",
    "Extreme Caution",
    "Dangerous"
]

if set(risk_model.classes_) != set(RISK_CLASSES):
    raise ValueError("Unexpected risk classifier classes.")


# ============================================================
# 2. INPUT VALIDATION
# ============================================================

def validate_inputs(temperature_c, humidity_pct, hour):
    """Validate live sensor inputs."""

    try:
        temperature_c = float(temperature_c)
        humidity_pct = float(humidity_pct)
        hour_value = float(hour)
    except (TypeError, ValueError):
        raise ValueError("Inputs must be valid numeric values.")

    if not all(np.isfinite(v) for v in
               [temperature_c, humidity_pct, hour_value]):
        raise ValueError("Inputs must be finite numbers.")

    if not -50 <= temperature_c <= 60:
        raise ValueError("Temperature must be between -50 and 60 °C.")

    if not 0 <= humidity_pct <= 100:
        raise ValueError("Humidity must be between 0 and 100%.")

    if not 0 <= hour_value <= 23 or not hour_value.is_integer():
        raise ValueError("Hour must be an integer between 0 and 23.")

    return temperature_c, humidity_pct, int(hour_value)


# ============================================================
# 3. NOAA HEAT INDEX CALCULATION
# ============================================================

def calculate_heat_index(temp_c, humidity):
    """Calculate heat index using the NOAA/NWS procedure."""

    T = temp_c * 9 / 5 + 32
    RH = humidity

    simple_hi = 0.5 * (
        T + 61 + (T - 68) * 1.2 + RH * 0.094
    )
    simple_hi = (simple_hi + T) / 2

    rothfusz_hi = (
        -42.379
        + 2.04901523 * T
        + 10.14333127 * RH
        - 0.22475541 * T * RH
        - 0.00683783 * T**2
        - 0.05481717 * RH**2
        + 0.00122874 * T**2 * RH
        + 0.00085282 * T * RH**2
        - 0.00000199 * T**2 * RH**2
    )

    if RH < 13 and 80 <= T <= 112:
        adjustment = (
            (13 - RH) / 4
            * np.sqrt((17 - abs(T - 95)) / 17)
        )
        rothfusz_hi -= adjustment

    if RH > 85 and 80 <= T <= 87:
        adjustment = (
            (RH - 85) / 10
            * ((87 - T) / 5)
        )
        rothfusz_hi += adjustment

    heat_index_f = (
        rothfusz_hi if simple_hi >= 80 else simple_hi
    )

    heat_index_c = (heat_index_f - 32) * 5 / 9

    return round(float(heat_index_c), 2)


# ============================================================
# 4. CURRENT HEAT RISK CLASSIFICATION
# ============================================================

def classify_heat_risk(heat_index):
    """
    Four-class heat-risk classification.

    Normal:          HI < 26.7 °C
    Caution:         26.7 <= HI < 32.2 °C
    Extreme Caution: 32.2 <= HI < 39.4 °C
    Dangerous:       HI >= 39.4 °C
    """

    if heat_index < 26.7:
        return "Normal"

    elif heat_index < 32.2:
        return "Caution"

    elif heat_index < 39.4:
        return "Extreme Caution"

    else:
        return "Dangerous"


# ============================================================
# 5. RANDOM FOREST: 3-HOUR-AHEAD HEAT INDEX
# ============================================================

def predict(temperature_c, humidity_pct, hour):
    """Predict heat index three hours ahead."""

    temperature_c, humidity_pct, hour = validate_inputs(
        temperature_c,
        humidity_pct,
        hour
    )

    input_data = pd.DataFrame(
        [[temperature_c, humidity_pct, hour]],
        columns=FEATURE_COLUMNS
    )

    prediction = model.predict(input_data)[0]

    return round(float(prediction), 2)


# ============================================================
# 6. LOGISTIC REGRESSION: 3-HOUR-AHEAD RISK
# ============================================================

def predict_future_risk(temperature_c, humidity_pct, hour):
    """
    Predict future risk using the four-class classifier.

    Applies the selected Dangerous probability threshold.
    """

    temperature_c, humidity_pct, hour = validate_inputs(
        temperature_c,
        humidity_pct,
        hour
    )

    input_data = pd.DataFrame(
        [[temperature_c, humidity_pct, hour]],
        columns=FEATURE_COLUMNS
    )

    probabilities = risk_model.predict_proba(input_data)[0]
    classes = list(risk_model.classes_)

    dangerous_index = classes.index("Dangerous")
    dangerous_probability = float(
        probabilities[dangerous_index]
    )

    if dangerous_probability >= DANGEROUS_THRESHOLD:
        predicted_risk = "Dangerous"

    else:
        non_dangerous_indices = [
            i for i, cls in enumerate(classes)
            if cls != "Dangerous"
        ]

        best_index = max(
            non_dangerous_indices,
            key=lambda i: probabilities[i]
        )

        predicted_risk = classes[best_index]

    risk_probabilities = {
        cls: round(float(prob), 4)
        for cls, prob in zip(classes, probabilities)
    }

    return {
        "predicted_risk": predicted_risk,
        "risk_probabilities": risk_probabilities,
        "dangerous_probability": round(
            dangerous_probability, 4
        ),
        "dangerous_threshold": DANGEROUS_THRESHOLD
    }


# ============================================================
# 7. COMPLETE HEATSHIELD AI PREDICTION
# ============================================================

def predict_full(temperature_c, humidity_pct, hour):
    """Generate complete HeatShield AI predictions."""

    temperature_c, humidity_pct, hour = validate_inputs(
        temperature_c,
        humidity_pct,
        hour
    )

    current_hi = calculate_heat_index(
        temperature_c,
        humidity_pct
    )

    current_risk = classify_heat_risk(current_hi)

    predicted_hi = predict(
        temperature_c,
        humidity_pct,
        hour
    )

    future_risk = predict_future_risk(
        temperature_c,
        humidity_pct,
        hour
    )

    return {
        "temperature_c": temperature_c,
        "humidity_pct": humidity_pct,
        "hour": hour,

        "current_heat_index_c": current_hi,
        "current_risk": current_risk,

        "predicted_heat_index_3h_c": predicted_hi,
        "predicted_risk_3h": future_risk["predicted_risk"],

        "risk_probabilities": future_risk["risk_probabilities"],
        "dangerous_probability": future_risk["dangerous_probability"],
        "dangerous_threshold": future_risk["dangerous_threshold"]
    }
