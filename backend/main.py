import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

app = FastAPI(title="HeatShield AI")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

OFFLINE_AFTER_SECONDS = 30
NEPAL_TIME = timezone(timedelta(hours=5, minutes=45))

# The model's "hour" input must use the same clock as its training data.
# Use "nepal" if Susu converted the data to Nepal time, "utc" if she did not.
MODEL_HOUR_CLOCK = "nepal"

# Susu's model lives in the ml folder next to this backend folder
sys.path.append(str(Path(__file__).resolve().parent.parent / "ml"))
try:
    from predict import predict, predict_future_risk
    print("Forecast model loaded")
except Exception as error:
    predict = None
    predict_future_risk = None
    print("Forecast model NOT loaded (readings still work):", error)

readings = []  # all readings, kept in memory (cleared when the server restarts)


class Reading(BaseModel):
    station_id: str
    temperature_c: float = Field(ge=-40, le=80)
    humidity_pct: float = Field(ge=0, le=100)


def heat_index(temp_c, humidity):
    """Heat index in Celsius (US National Weather Service method)."""
    f = temp_c * 9 / 5 + 32
    simple = 0.5 * (f + 61.0 + (f - 68.0) * 1.2 + humidity * 0.094)
    if (simple + f) / 2 < 80:
        hi = simple
    else:
        hi = (-42.379 + 2.04901523 * f + 10.14333127 * humidity
              - 0.22475541 * f * humidity - 0.00683783 * f * f
              - 0.05481717 * humidity * humidity + 0.00122874 * f * f * humidity
              + 0.00085282 * f * humidity * humidity
              - 0.00000199 * f * f * humidity * humidity)
        if humidity < 13 and 80 <= f <= 112:
            hi -= ((13 - humidity) / 4) * ((17 - abs(f - 95)) / 17) ** 0.5
        elif humidity > 85 and 80 <= f <= 87:
            hi += ((humidity - 85) / 10) * ((87 - f) / 5)
    return round((hi - 32) * 5 / 9, 1)


def risk_level(hi):
    """Five levels, the same ranges the dashboard shows (heat index in Celsius)."""
    if hi < 27:
        return "Normal"
    if hi < 32:
        return "Caution"
    if hi < 39:
        return "Extreme Caution"
    if hi < 52:
        return "Danger"
    return "Extreme Danger"


# Susu's model has four classes; the dashboard calls the top one "Danger"
MODEL_RISK_NAMES = {"Dangerous": "Danger"}


def forecast(temp_c, humidity):
    """3-hour-ahead forecast from Susu's model, or empty values if unavailable."""
    empty = {"predicted_heat_index_c": None, "predicted_risk": None, "dangerous_probability": None}
    if predict is None:
        return empty
    try:
        clock = NEPAL_TIME if MODEL_HOUR_CLOCK == "nepal" else timezone.utc
        hour = datetime.now(clock).hour
        risk = predict_future_risk(temp_c, humidity, hour)
        return {
            "predicted_heat_index_c": predict(temp_c, humidity, hour),
            "predicted_risk": MODEL_RISK_NAMES.get(risk["predicted_risk"], risk["predicted_risk"]),
            "dangerous_probability": risk["dangerous_probability"],
        }
    except Exception as error:
        print("Forecast failed:", error)
        return empty


@app.post("/api/readings")
def add_reading(item: Reading):
    data = item.model_dump()
    data["heat_index_c"] = heat_index(item.temperature_c, item.humidity_pct)
    data["risk"] = risk_level(data["heat_index_c"])
    data.update(forecast(item.temperature_c, item.humidity_pct))
    data["timestamp"] = datetime.now(timezone.utc).isoformat()
    readings.append(data)
    return data


@app.get("/api/readings/latest")
def latest():
    """Newest reading of every station that reported recently."""
    newest = {}
    for r in readings:
        newest[r["station_id"]] = r
    now = datetime.now(timezone.utc)
    return [r for r in newest.values()
            if (now - datetime.fromisoformat(r["timestamp"])).total_seconds() <= OFFLINE_AFTER_SECONDS]


@app.get("/api/readings")
def history(limit: int = 50):
    return readings[-limit:] if limit > 0 else []
