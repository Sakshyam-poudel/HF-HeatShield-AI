/* ============================================================================
   HEATSHIELD AI — Central Configuration, Risk Classification & API Data Layer
   ============================================================================
   DEVELOPER CONFIGURATION:
   - Set USE_MOCK_DATA = false when connecting to the live FastAPI backend.
   - Update API_BASE_URL if your backend runs on a different host or port.
   - Update STATIONS_CONFIG coordinates once actual installation GPS values
     are provided.
   ============================================================================ */

const API_BASE_URL = "http://127.0.0.1:8000";
const USE_MOCK_DATA = false;

const API_ENDPOINTS = {
  latest: "/api/readings/latest",
  history: "/api/readings?limit=50",
};

const POLL_INTERVAL_MS = 5000;     // Fetch latest readings every 5 seconds
const OFFLINE_TIMEOUT_MS = 30000;  // Mark station OFFLINE after 30 seconds
const REQUEST_TIMEOUT_MS = 4500;   // Abort hanging fetch requests cleanly

/* ============================================================================
   Central Station Configuration — Exactly Two Monitoring Stations
   ============================================================================
   NOTE: Coordinates below are clearly marked simulated placeholders around
   Nepalgunj, Nepal until actual installation coordinates are provided.
   Edit lat/lng here to update the entire dashboard and map in one place.
   ============================================================================ */
const STATIONS_CONFIG = [
  {
    id: "HS-01",
    nameKey: "station_hs01_name",
    areaKey: "station_hs01_area",
    defaultName: "Monitoring Station 01",
    defaultArea: "Nepalgunj Area A (Simulated)",
    lat: 28.0500,
    lng: 81.6167,
    isSimulatedLocation: true,
    chartColor: "#2563eb",
    chartFill: "rgba(37, 99, 235, 0.14)",
  },
  {
    id: "HS-02",
    nameKey: "station_hs02_name",
    areaKey: "station_hs02_area",
    defaultName: "Monitoring Station 02",
    defaultArea: "Nepalgunj Area B (Simulated)",
    lat: 28.0628,
    lng: 81.6305,
    isSimulatedLocation: true,
    chartColor: "#0d9488",
    chartFill: "rgba(13, 148, 136, 0.14)",
  },
];

const STATION_IDS = STATIONS_CONFIG.map((s) => s.id);
const STATION_LOOKUP = STATIONS_CONFIG.reduce((acc, s) => {
  acc[s.id] = s;
  return acc;
}, {});

function getStationConfig(stationId) {
  return STATION_LOOKUP[stationId] || null;
}

function getStationName(stationId) {
  const cfg = getStationConfig(stationId);
  if (!cfg) return String(stationId || "");
  if (typeof HeatShieldI18n !== "undefined") {
    return HeatShieldI18n.t(cfg.nameKey);
  }
  return cfg.defaultName;
}

function getStationArea(stationId) {
  const cfg = getStationConfig(stationId);
  if (!cfg) return "";
  if (typeof HeatShieldI18n !== "undefined") {
    return HeatShieldI18n.t(cfg.areaKey);
  }
  return cfg.defaultArea;
}

/* ============================================================================
   Heat Risk Classification — Exactly Four Supported Categories
   ============================================================================
   Based strictly on heat_index_c:
   - Normal:          Below 27°C        (Green)
   - Caution:         27°C to < 32°C    (Yellow)
   - Extreme Caution: 32°C to < 39°C    (Orange)
   - Danger:          39°C to < 52°C    (Red)

   Out-of-range handling:
   - 52°C and above is NOT assigned a risk category. It produces
     a separate data-range warning ("Heat Index Outside Supported Range").
   ============================================================================ */
const RISK_ORDER = ["normal", "caution", "extreme-caution", "danger"];

const RISK_META = {
  normal: {
    key: "normal",
    severity: 1,
    cssClass: "risk-bg-normal",
    badgeClass: "risk-badge-normal",
    color: "#16a34a",
    textColor: "#ffffff",
    labelKey: "risk_normal",
    rangeKey: "range_normal",
    headlineKey: "normal_headline",
    advisoryKey: "normal_advisory",
    tipsKey: "normal_tips",
    colorNameKey: "color_green",
  },
  caution: {
    key: "caution",
    severity: 2,
    cssClass: "risk-bg-caution",
    badgeClass: "risk-badge-caution",
    color: "#eab308",
    textColor: "#1e293b",
    labelKey: "risk_caution",
    rangeKey: "range_caution",
    headlineKey: "caution_headline",
    advisoryKey: "caution_advisory",
    tipsKey: "caution_tips",
    colorNameKey: "color_yellow",
  },
  "extreme-caution": {
    key: "extreme-caution",
    severity: 3,
    cssClass: "risk-bg-extreme-caution",
    badgeClass: "risk-badge-extreme-caution",
    color: "#f97316",
    textColor: "#ffffff",
    labelKey: "risk_extreme_caution",
    rangeKey: "range_extreme_caution",
    headlineKey: "extreme_caution_headline",
    advisoryKey: "extreme_caution_advisory",
    tipsKey: "extreme_caution_tips",
    colorNameKey: "color_orange",
  },
  danger: {
    key: "danger",
    severity: 4,
    cssClass: "risk-bg-danger",
    badgeClass: "risk-badge-danger",
    color: "#dc2626",
    textColor: "#ffffff",
    labelKey: "risk_danger",
    rangeKey: "range_danger",
    headlineKey: "danger_headline",
    advisoryKey: "danger_advisory",
    tipsKey: "danger_tips",
    colorNameKey: "color_red",
  },
};

const OUT_OF_RANGE_META = {
  key: "out-of-range",
  severity: 5,
  isOutOfRange: true,
  cssClass: "risk-bg-out-of-range",
  badgeClass: "risk-badge-out-of-range",
  color: "#475569",
  textColor: "#ffffff",
  labelKey: "out_of_range_title",
  rangeKey: "range_out_of_range",
  headlineKey: "out_of_range_headline",
  advisoryKey: "out_of_range_advisory",
  tipsKey: "out_of_range_tips",
};

const UNAVAILABLE_RISK_META = {
  key: "unavailable",
  severity: 0,
  isUnavailable: true,
  cssClass: "risk-bg-unavailable",
  badgeClass: "risk-badge-unavailable",
  color: "#64748b",
  textColor: "#ffffff",
  labelKey: "risk_unavailable",
  rangeKey: "pending",
  headlineKey: "risk_unavailable_headline",
  advisoryKey: "risk_unavailable_advisory",
  tipsKey: null,
};

function _translate(key, fallback = "") {
  if (typeof HeatShieldI18n !== "undefined" && key) {
    return HeatShieldI18n.t(key);
  }
  return fallback;
}

function _hydrateRiskMeta(baseMeta) {
  const tips = baseMeta.tipsKey ? _translate(baseMeta.tipsKey, []) : [];
  return {
    key: baseMeta.key,
    severity: baseMeta.severity,
    isOutOfRange: Boolean(baseMeta.isOutOfRange),
    isUnavailable: Boolean(baseMeta.isUnavailable),
    cssClass: baseMeta.cssClass,
    badgeClass: baseMeta.badgeClass,
    color: baseMeta.color,
    textColor: baseMeta.textColor,
    label: _translate(baseMeta.labelKey, baseMeta.key),
    rangeText: _translate(baseMeta.rangeKey, ""),
    headline: _translate(baseMeta.headlineKey, ""),
    advisory: _translate(baseMeta.advisoryKey, ""),
    tips: Array.isArray(tips) ? tips : [],
    colorName: baseMeta.colorNameKey ? _translate(baseMeta.colorNameKey, "") : "",
  };
}

function isOutOfRangeHeatIndex(heatIndexC) {
  if (heatIndexC === null || heatIndexC === undefined || heatIndexC === "") return false;
  const val = Number(heatIndexC);
  return Number.isFinite(val) && val >= 52;
}

/**
 * Single reusable risk classifier driven strictly by heat_index_c.
 * Returns localized metadata for one of the four supported categories,
 * or OUT_OF_RANGE_META when heat_index_c >= 52,
 * or UNAVAILABLE_RISK_META when heat_index_c is missing/invalid.
 */
function classifyHeatIndex(heatIndexC) {
  if (heatIndexC === null || heatIndexC === undefined || heatIndexC === "") {
    return _hydrateRiskMeta(UNAVAILABLE_RISK_META);
  }
  const val = Number(heatIndexC);
  if (!Number.isFinite(val)) return _hydrateRiskMeta(UNAVAILABLE_RISK_META);
  if (val < 27) return _hydrateRiskMeta(RISK_META.normal);
  if (val < 32) return _hydrateRiskMeta(RISK_META.caution);
  if (val < 39) return _hydrateRiskMeta(RISK_META["extreme-caution"]);
  if (val < 52) return _hydrateRiskMeta(RISK_META.danger);
  return _hydrateRiskMeta(OUT_OF_RANGE_META);
}

/**
 * Returns consistent dashboard risk display metadata for a reading.
 * Always derives classification from heat_index_c while preserving any
 * raw backend `risk` field untouched inside the reading object itself.
 */
function resolveRiskMeta(_backendRisk, heatIndexC) {
  return classifyHeatIndex(heatIndexC);
}

function getAllSupportedRiskMeta() {
  return RISK_ORDER.map((key) => _hydrateRiskMeta(RISK_META[key]));
}

/**
 * English risk label for mock payload generation (raw field stays consistent
 * with backend schema regardless of UI language).
 */
function _getCanonicalRiskLabel(heatIndexC) {
  const val = Number(heatIndexC);
  if (!Number.isFinite(val)) return null;
  if (val < 27) return "Normal";
  if (val < 32) return "Caution";
  if (val < 39) return "Extreme Caution";
  if (val < 52) return "Danger";
  return "Out of Range";
}

/**
 * Lightweight mock-only Heat Index calculation for SIMULATED DATA.
 * Never called on real backend readings (USE_MOCK_DATA === false).
 */
function computeSimulatedHeatIndex(tempC, humidityPct) {
  const T = (tempC * 9) / 5 + 32;
  const R = humidityPct;
  if (T < 80) {
    const hiF = 0.5 * (T + 61.0 + (T - 68.0) * 1.2 + R * 0.094);
    return Number((((hiF - 32) * 5) / 9).toFixed(1));
  }
  const hiF =
    -42.379 +
    2.04901523 * T +
    10.14333127 * R -
    0.22475541 * T * R -
    0.00683783 * T * T -
    0.05481717 * R * R +
    0.00122874 * T * T * R +
    0.00085282 * T * R * R -
    0.00000199 * T * T * R * R;
  return Number((((hiF - 32) * 5) / 9).toFixed(1));
}

/* ============================================================================
   Reading Normalization Helpers (Real API Safe)
   ============================================================================ */
function _normalizeStationId(rawId) {
  if (typeof rawId !== "string") return null;
  const trimmed = rawId.trim().toUpperCase();
  return STATION_LOOKUP[trimmed] ? trimmed : null;
}

function _toFiniteOrNull(val) {
  if (val === null || val === undefined || val === "") return null;
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}

function normalizeReading(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const stationId = _normalizeStationId(raw.station_id);
  if (!stationId) return null; // Never assign a reading with missing/unknown station_id

  return {
    station_id: stationId,
    temperature_c: _toFiniteOrNull(raw.temperature_c),
    humidity_pct: _toFiniteOrNull(raw.humidity_pct),
    heat_index_c: _toFiniteOrNull(raw.heat_index_c),
    risk: typeof raw.risk === "string" && raw.risk.trim().length > 0 ? raw.risk.trim() : null,
    predicted_heat_index_c: _toFiniteOrNull(raw.predicted_heat_index_c),
    timestamp: raw.timestamp ? String(raw.timestamp) : null,
  };
}

function _extractRecordsArray(payload) {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== "object") return [];
  if (Array.isArray(payload.readings)) return payload.readings;
  if (Array.isArray(payload.data)) return payload.data;
  if (Array.isArray(payload.stations)) return payload.stations;
  if (payload.station_id) return [payload];
  return [];
}

/* ============================================================================
   Simulated Data State (Used ONLY when USE_MOCK_DATA === true)
   Independent readings & histories for HS-01 and HS-02
   ============================================================================ */
const _mockState = {
  mode: "auto", // "auto" | "normal" | "caution" | "extreme-caution" | "danger" | "out-of-range"
  offlineByStation: {
    "HS-01": false,
    "HS-02": false,
  },
  tick: 0,
  historyByStation: {
    "HS-01": [],
    "HS-02": [],
  },
};

// Distinct simulated presets for HS-01 and HS-02 so values are never copied
const _mockPresets = {
  normal: {
    "HS-01": { temp: 24.4, hum: 48, deltaPred: 1.8 },
    "HS-02": { temp: 23.1, hum: 53, deltaPred: 1.4 },
  },
  caution: {
    "HS-01": { temp: 29.2, hum: 51, deltaPred: 2.2 },
    "HS-02": { temp: 27.9, hum: 56, deltaPred: 1.7 },
  },
  "extreme-caution": {
    "HS-01": { temp: 32.8, hum: 53, deltaPred: 2.9 },
    "HS-02": { temp: 31.1, hum: 60, deltaPred: 2.3 },
  },
  danger: {
    "HS-01": { temp: 35.1, hum: 61, deltaPred: 2.4 },
    "HS-02": { temp: 33.7, hum: 66, deltaPred: 1.9 },
  },
  "out-of-range": {
    "HS-01": { temp: 38.2, hum: 66, deltaPred: -1.5 },
    "HS-02": { temp: 34.4, hum: 61, deltaPred: 1.6 },
  },
};

function _toLocalIsoSeconds(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function _buildMockReading(stationId, tempC, humidityPct, deltaPred, timestampDate) {
  const temperature_c = Number(tempC.toFixed(1));
  const humidity_pct = Math.max(20, Math.min(95, Math.round(humidityPct)));
  const heat_index_c = computeSimulatedHeatIndex(temperature_c, humidity_pct);
  const predicted_heat_index_c = Number((heat_index_c + deltaPred).toFixed(1));

  return {
    station_id: stationId,
    temperature_c,
    humidity_pct,
    heat_index_c,
    risk: _getCanonicalRiskLabel(heat_index_c),
    predicted_heat_index_c,
    timestamp: _toLocalIsoSeconds(timestampDate),
  };
}

function _ensureMockHistorySeeded() {
  if (_mockState.historyByStation["HS-01"].length > 0 && _mockState.historyByStation["HS-02"].length > 0) {
    return;
  }

  const now = Date.now();
  _mockState.historyByStation["HS-01"] = [];
  _mockState.historyByStation["HS-02"] = [];

  // Seed 25 realistic Nepalgunj readings per station (50 combined total)
  for (let i = 24; i >= 0; i--) {
    const t = new Date(now - i * 10 * 60 * 1000);
    const wave1 = Math.sin((25 - i) * 0.28);
    const wave2 = Math.cos((25 - i) * 0.24);

    // HS-01: slightly hotter urban core simulation
    const temp1 = 32.8 + wave1 * 2.8 + ((i % 3) - 1) * 0.2;
    const hum1 = 56 - wave1 * 4.5 + (i % 4);
    const delta1 = 2.1 + Math.cos(i * 0.35) * 0.9;
    _mockState.historyByStation["HS-01"].push(_buildMockReading("HS-01", temp1, hum1, delta1, t));

    // HS-02: slightly cooler & more humid shaded zone simulation
    const temp2 = 30.2 + wave2 * 2.3 + ((i % 4) - 1.5) * 0.2;
    const hum2 = 64 - wave2 * 4.0 + ((i + 1) % 3);
    const delta2 = 1.6 + Math.sin(i * 0.32) * 0.8;
    _mockState.historyByStation["HS-02"].push(_buildMockReading("HS-02", temp2, hum2, delta2, t));
  }
}

function _generateNextMockReadingForStation(stationId) {
  const isHs01 = stationId === "HS-01";
  let temp;
  let hum;
  let deltaPred;

  if (_mockState.mode === "auto") {
    if (isHs01) {
      const wave = Math.sin(_mockState.tick * 0.33);
      temp = 34.4 + wave * 1.9 + (Math.random() - 0.5) * 0.35;
      hum = 58 + Math.cos(_mockState.tick * 0.25) * 4.5 + (Math.random() - 0.5) * 1.2;
      deltaPred = 2.4 + Math.sin(_mockState.tick * 0.22) * 1.1;
    } else {
      const wave = Math.cos(_mockState.tick * 0.29);
      temp = 30.9 + wave * 1.8 + (Math.random() - 0.5) * 0.35;
      hum = 63 + Math.sin(_mockState.tick * 0.27) * 5.0 + (Math.random() - 0.5) * 1.4;
      deltaPred = 1.8 + Math.cos(_mockState.tick * 0.24) * 1.0;
    }
  } else {
    const presetGroup = _mockPresets[_mockState.mode] || _mockPresets.danger;
    const preset = presetGroup[stationId] || presetGroup["HS-01"];
    temp = preset.temp + (Math.random() - 0.5) * 0.25;
    hum = preset.hum + (Math.random() - 0.5) * 1.4;
    deltaPred = preset.deltaPred + (Math.random() - 0.5) * 0.3;
  }

  const reading = _buildMockReading(stationId, temp, hum, deltaPred, new Date());
  const bucket = _mockState.historyByStation[stationId];
  bucket.push(reading);
  if (bucket.length > 25) {
    bucket.shift();
  }
  return reading;
}

/* ============================================================================
   Public API Client Functions
   ============================================================================ */
async function _fetchJsonWithTimeout(url) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: controller.signal,
      cache: "no-store",
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} (${res.statusText || "Request failed"})`);
    }
    return await res.json();
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Fetches latest reading(s) from GET /api/readings/latest.
 * Returns { readings: NormalizedReading[], rawPayload: any }.
 * - Single-record backend responses are mapped only to their own station_id.
 * - Multi-record responses are normalized and filtered to HS-01 and HS-02.
 * - Never fabricates missing station data or falls back to mock data.
 */
async function fetchLatestReadings() {
  if (USE_MOCK_DATA) {
    _ensureMockHistorySeeded();
    _mockState.tick += 1;
    const readings = [];

    STATION_IDS.forEach((id) => {
      if (!_mockState.offlineByStation[id]) {
        readings.push(_generateNextMockReadingForStation(id));
      }
    });

    if (readings.length === 0) {
      throw new Error("All simulated stations are currently offline.");
    }

    return {
      readings,
      rawPayload: readings.length === 1 ? readings[0] : readings,
    };
  }

  const rawPayload = await _fetchJsonWithTimeout(`${API_BASE_URL}${API_ENDPOINTS.latest}`);
  const rawList = _extractRecordsArray(rawPayload);
  const readings = rawList.map(normalizeReading).filter(Boolean);

  if (rawList.length > 0 && readings.length === 0) {
    throw new Error("Latest reading payload did not contain a valid configured station_id (HS-01 or HS-02).");
  }
  if (rawList.length === 0) {
    throw new Error("Backend returned an empty or unexpected payload for /api/readings/latest.");
  }

  return { readings, rawPayload };
}

/**
 * Fetches up to 50 historical readings from GET /api/readings?limit=50.
 * Returns NormalizedReading[] filtered strictly to HS-01 and HS-02.
 */
async function fetchHistoricalReadings() {
  if (USE_MOCK_DATA) {
    _ensureMockHistorySeeded();
    const combined = [
      ..._mockState.historyByStation["HS-01"],
      ..._mockState.historyByStation["HS-02"],
    ].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
    return combined.slice(-50);
  }

  const rawPayload = await _fetchJsonWithTimeout(`${API_BASE_URL}${API_ENDPOINTS.history}`);
  const rawList = _extractRecordsArray(rawPayload);
  if (!Array.isArray(rawPayload) && rawList.length === 0 && !rawPayload?.readings && !rawPayload?.data) {
    throw new Error("Backend returned an unexpected format for /api/readings?limit=50.");
  }

  return rawList.map(normalizeReading).filter(Boolean).slice(-50);
}

/* Demo control hooks (no-op when USE_MOCK_DATA === false) */
function setSimulatedMode(mode) {
  if (!USE_MOCK_DATA) return;
  _mockState.mode = mode;
}

function setSimulatedOffline(stationId, isOffline) {
  if (!USE_MOCK_DATA) return;
  if (!_normalizeStationId(stationId)) return;
  _mockState.offlineByStation[stationId] = Boolean(isOffline);
}

function getSimulatedState() {
  return {
    mode: _mockState.mode,
    offlineByStation: { ..._mockState.offlineByStation },
  };
}
