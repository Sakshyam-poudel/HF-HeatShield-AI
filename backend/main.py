import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

app = FastAPI(title="HeatShield AI")

# Lets Binit's dashboard call this API
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

# Load Susu's model from the ML folder next to "backend"
ROOT = Path(__file__).resolve().parent.parent
for folder in ("ml", "Machine learning"):
    if (ROOT / folder / "predict.py").exists():
        sys.path.append(str(ROOT / folder))
try:
    from predict import predict
    print("ML model loaded")
except Exception as error:
    predict = None
    print("ML model NOT loaded:", error)

FRESH_SECONDS = 30  # a station silent for longer is treated as offline
NEPAL_TIME = timezone(timedelta(hours=5, minutes=45))


def forecast(temp_c, rh):
    if predict is None:
        return None
    try:
        return predict(temp_c, rh, datetime.now(NEPAL_TIME).hour)
    except Exception as error:
        print("Forecast failed:", error)
        return None


readings = []  # kept in memory: cleared when the server restarts


class Reading(BaseModel):
    station_id: str
    temperature_c: float = Field(ge=-40, le=80)
    humidity_pct: float = Field(ge=0, le=100)


def heat_index_c(temp_c, rh):
    """US National Weather Service heat index, in Celsius."""
    t = temp_c * 9 / 5 + 32
    hi = 0.5 * (t + 61 + (t - 68) * 1.2 + rh * 0.094)
    if (hi + t) / 2 >= 80:
        hi = (-42.379 + 2.04901523 * t + 10.14333127 * rh - 0.22475541 * t * rh
              - 0.00683783 * t * t - 0.05481717 * rh * rh + 0.00122874 * t * t * rh
              + 0.00085282 * t * rh * rh - 0.00000199 * t * t * rh * rh)
        if rh < 13 and 80 <= t <= 112:
            hi -= (13 - rh) / 4 * ((17 - abs(t - 95)) / 17) ** 0.5
        elif rh > 85 and 80 <= t <= 87:
            hi += (rh - 85) / 10 * (87 - t) / 5
    return round((hi - 32) * 5 / 9, 1)


def risk_level(hi):
    if hi < 27:
        return "Normal"
    if hi < 32:
        return "Caution"
    if hi < 39:
        return "Extreme caution"
    if hi < 52:
        return "Danger"
    return "Extreme danger"


@app.post("/api/readings")
def add_reading(reading: Reading):
    record = reading.model_dump()
    record["heat_index_c"] = heat_index_c(reading.temperature_c, reading.humidity_pct)
    record["risk"] = risk_level(record["heat_index_c"])
    record["predicted_heat_index_c"] = forecast(reading.temperature_c, reading.humidity_pct)
    record["timestamp"] = datetime.now(timezone.utc).isoformat()
    readings.append(record)
    return record


@app.get("/api/readings/latest")
def latest_readings():
    """Newest reading of each station that reported in the last 30 seconds."""
    newest = {}
    for record in readings:
        newest[record["station_id"]] = record
    now = datetime.now(timezone.utc)
    return [
        r for r in newest.values()
        if (now - datetime.fromisoformat(r["timestamp"])).total_seconds() <= FRESH_SECONDS
    ]


@app.get("/api/readings")
def list_readings(limit: int = 50):
    return readings[-limit:] if limit > 0 else []
