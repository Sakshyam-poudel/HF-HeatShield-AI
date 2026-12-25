/* ============================================================================
   HEATSHIELD AI — Main Application Controller (Two-Station, Bilingual)
   ============================================================================ */

(() => {
  const RISK_CLASSES = [
    "risk-bg-normal",
    "risk-bg-caution",
    "risk-bg-extreme-caution",
    "risk-bg-danger",
    "risk-bg-out-of-range",
    "risk-bg-unavailable",
  ];

  const state = {
    activeSection: "overview",
    selectedStation: "all", // "all" | "HS-01" | "HS-02"
    stations: {},
    historyReadings: [],
    liveSessionLog: [],
    latestRawPayload: null,
    pollSecondsLeft: POLL_INTERVAL_MS / 1000,
    isFetchingLatest: false,
    isFetchingHistory: false,
    lastApiError: null,
    pollTimerId: null,
    tickTimerId: null,
    eventsBound: false,
  };

  STATIONS_CONFIG.forEach((st) => {
    state.stations[st.id] = {
      latestReading: null,
      prevReading: null,
      lastSuccessMs: null,
      lastReadingTimestamp: null,
      isOnline: false,
    };
  });

  /* ------------------------------------------------------------------------
     Helpers
     ------------------------------------------------------------------------ */
  function $(id) {
    return document.getElementById(id);
  }

  function t(key, vars) {
    return HeatShieldI18n.t(key, vars);
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatTimestamp(isoStr) {
    if (!isoStr) return t("waiting");
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return String(isoStr).replace("T", " ");
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }

  function formatShortTime(isoStr) {
    if (!isoStr) return "--";
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return String(isoStr);
    const pad = (n) => String(n).padStart(2, "0");
    return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }

  function formatForecastTargetTime(isoStr) {
    if (!isoStr) return "+3h";
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return "+3h";
    d.setHours(d.getHours() + 3);
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }

  const NE_DIGITS = ["०", "१", "२", "३", "४", "५", "६", "७", "८", "९"];
  const NE_DAYS = ["आइत", "सोम", "मंगल", "बुध", "बिहि", "शुक्र", "शनि"];
  const NE_MONTHS = ["जन", "फेब", "मार्च", "अप्रिल", "मे", "जुन", "जुलाइ", "अग", "सेप्ट", "अक्टो", "नोभ", "डिस"];

  function toNepaliDigits(str) {
    return String(str).replace(/\d/g, (d) => NE_DIGITS[Number(d)]);
  }

  function formatClockNow() {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    if (HeatShieldI18n.getLang() === "ne") {
      const h24 = now.getHours();
      const h12 = h24 % 12 || 12;
      const period = h24 < 12 ? "बिहान" : h24 < 17 ? "दिउँसो" : h24 < 20 ? "साँझ" : "राति";
      const text = `${NE_DAYS[now.getDay()]}, ${NE_MONTHS[now.getMonth()]} ${now.getDate()}, ${period} ${pad(h12)}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
      return toNepaliDigits(text);
    }
    return now.toLocaleString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  }

  function formatNum(val, decimals = 1) {
    if (val === null || val === undefined || val === "") return "--";
    const n = Number(val);
    return Number.isFinite(n) ? n.toFixed(decimals) : "--";
  }

  function formatInt(val) {
    if (val === null || val === undefined || val === "") return "--";
    const n = Number(val);
    return Number.isFinite(n) ? String(Math.round(n)) : "--";
  }

  function applyRiskClass(element, cssClass) {
    if (!element) return;
    RISK_CLASSES.forEach((cls) => element.classList.remove(cls));
    if (cssClass) element.classList.add(cssClass);
  }

  function getStationReadingsMap() {
    const map = {};
    STATION_IDS.forEach((id) => {
      map[id] = state.stations[id]?.latestReading || null;
    });
    return map;
  }

  function getActiveStationIds() {
    if (state.selectedStation === "all") return [...STATION_IDS];
    return STATION_LOOKUP[state.selectedStation] ? [state.selectedStation] : [...STATION_IDS];
  }

  function getPrimaryReadingForSingleView() {
    if (state.selectedStation !== "all") {
      return state.stations[state.selectedStation]?.latestReading || null;
    }
    // Prefer the online station with the highest active heat index
    let chosen = null;
    let bestScore = -Infinity;
    STATION_IDS.forEach((id) => {
      const st = state.stations[id];
      const rec = st?.latestReading;
      if (!rec) return;
      const onlineBonus = st.isOnline ? 1000 : 0;
      const hiVal = Number.isFinite(Number(rec.heat_index_c)) ? Number(rec.heat_index_c) : -100;
      const score = onlineBonus + hiVal;
      if (score > bestScore) {
        bestScore = score;
        chosen = rec;
      }
    });
    return chosen;
  }

  function getLatestGlobalTimestamp() {
    let bestMs = -Infinity;
    let bestIso = null;
    STATION_IDS.forEach((id) => {
      const ts = state.stations[id]?.latestReading?.timestamp;
      if (!ts) return;
      const ms = new Date(ts).getTime();
      if (Number.isFinite(ms) && ms > bestMs) {
        bestMs = ms;
        bestIso = ts;
      }
    });
    return bestIso;
  }

  function getOnlineCount() {
    return STATION_IDS.filter((id) => state.stations[id]?.isOnline === true).length;
  }

  /* ------------------------------------------------------------------------
     Mode Indicators & Demo Controls
     ------------------------------------------------------------------------ */
  function updateModeIndicators() {
    const modeBadge = $("dataModeBadge");
    const modeText = $("dataModeText");
    const footerMode = $("footerModeText");
    const payloadSource = $("payloadSourceLabel");
    const simBar = $("simControlsBar");
    const aboutUrl = $("aboutApiBaseUrl");

    if (aboutUrl) aboutUrl.textContent = API_BASE_URL;

    if (USE_MOCK_DATA) {
      if (modeBadge) {
        modeBadge.classList.add("badge-simulated");
        modeBadge.classList.remove("badge-live");
      }
      if (modeText) modeText.textContent = t("simulated_badge");
      if (footerMode) footerMode.textContent = t("footer_mode_sim");
      if (payloadSource) payloadSource.textContent = t("simulated_badge");
      if (simBar) simBar.classList.remove("hidden");
    } else {
      if (modeBadge) {
        modeBadge.classList.remove("badge-simulated");
        modeBadge.classList.add("badge-live");
      }
      if (modeText) modeText.textContent = t("real_sensor_badge");
      if (footerMode) footerMode.textContent = t("footer_mode_live", { url: API_BASE_URL });
      if (payloadSource) payloadSource.textContent = t("real_sensor_badge");
      if (simBar) simBar.classList.add("hidden");
    }

    syncOfflineDemoButtons();
  }

  function syncOfflineDemoButtons() {
    if (!USE_MOCK_DATA) return;
    const simState = getSimulatedState();
    STATION_IDS.forEach((id) => {
      const btn = $(id === "HS-01" ? "simToggleOfflineHs01" : "simToggleOfflineHs02");
      if (!btn) return;
      const isOff = Boolean(simState.offlineByStation[id]);
      btn.classList.toggle("active", isOff);
      if (id === "HS-01") {
        btn.textContent = isOff ? t("demo_resume_hs01") : t("demo_hs01_offline");
      } else {
        btn.textContent = isOff ? t("demo_resume_hs02") : t("demo_hs02_offline");
      }
    });
  }

  function setupSimControls() {
    if (!USE_MOCK_DATA) return;
    const modeButtons = document.querySelectorAll("[data-sim-mode]");

    modeButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = btn.getAttribute("data-sim-mode");
        setSimulatedMode(mode);
        modeButtons.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        // Bring both stations back online when explicitly previewing a risk state
        STATION_IDS.forEach((id) => setSimulatedOffline(id, false));
        syncOfflineDemoButtons();
        pollLatestReadings();
      });
    });

    STATION_IDS.forEach((id) => {
      const btn = $(id === "HS-01" ? "simToggleOfflineHs01" : "simToggleOfflineHs02");
      if (!btn) return;
      btn.addEventListener("click", () => {
        const currentOffline = Boolean(getSimulatedState().offlineByStation[id]);
        const nextOffline = !currentOffline;
        setSimulatedOffline(id, nextOffline);
        syncOfflineDemoButtons();

        if (nextOffline) {
          // Immediately trigger 30s timeout for clear demonstration
          state.stations[id].lastSuccessMs = Date.now() - (OFFLINE_TIMEOUT_MS + 1000);
          checkStationsHeartbeat();
        } else {
          pollLatestReadings();
        }
      });
    });
  }

  /* ------------------------------------------------------------------------
     Sidebar Navigation & Mobile Drawer
     ------------------------------------------------------------------------ */
  function switchSection(sectionKey) {
    state.activeSection = sectionKey;

    document.querySelectorAll(".nav-item[data-section]").forEach((btn) => {
      const isActive = btn.getAttribute("data-section") === sectionKey;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-current", isActive ? "page" : "false");
    });

    document.querySelectorAll(".dashboard-section").forEach((sec) => {
      sec.classList.toggle("active", sec.id === `section-${sectionKey}`);
    });

    closeMobileSidebar();

    if (sectionKey === "map") {
      HeatShieldMap.refreshSize();
    } else if (sectionKey === "analytics") {
      renderHistoricalSection();
    } else if (sectionKey === "forecast") {
      renderForecastSection();
    } else if (sectionKey === "overview") {
      HeatShieldCharts.updateOverviewCharts(state.historyReadings, state.selectedStation);
    }
  }

  function openMobileSidebar() {
    $("sidebar")?.classList.add("open");
    $("sidebarOverlay")?.classList.add("active");
    $("menuToggleBtn")?.setAttribute("aria-expanded", "true");
  }

  function closeMobileSidebar() {
    $("sidebar")?.classList.remove("open");
    $("sidebarOverlay")?.classList.remove("active");
    $("menuToggleBtn")?.setAttribute("aria-expanded", "false");
  }

  /* ------------------------------------------------------------------------
     Station Selector (All Stations | HS-01 | HS-02)
     ------------------------------------------------------------------------ */
  function setSelectedStation(stationValue) {
    const allowed = ["all", ...STATION_IDS];
    const next = allowed.includes(stationValue) ? stationValue : "all";
    state.selectedStation = next;

    // Sync any selector controls
    document.querySelectorAll("[data-station-select-btn]").forEach((btn) => {
      const val = btn.getAttribute("data-station-select-btn");
      const active = val === next;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });

    const dropdown = $("stationSelectorDropdown");
    if (dropdown && dropdown.value !== next) {
      dropdown.value = next;
    }

    renderAllDynamicSections();
  }

  /* ------------------------------------------------------------------------
     Independent Per-Station Heartbeat Monitor (30-Second Timeout)
     ------------------------------------------------------------------------ */
  function updateConnectivityUi() {
    const onlineCount = getOnlineCount();
    const total = STATIONS_CONFIG.length;
    const offlineIds = STATION_IDS.filter((id) => !state.stations[id].isOnline);

    // Topbar status summary pill
    const pill = $("topbarStatusPill");
    const statusText = $("topbarStatusText");
    if (pill && statusText) {
      pill.classList.toggle("status-online", onlineCount === total);
      pill.classList.toggle("status-partial", onlineCount > 0 && onlineCount < total);
      pill.classList.toggle("status-offline", onlineCount === 0);

      if (onlineCount === total) statusText.textContent = t("status_summary_both_online");
      else if (onlineCount === 1) statusText.textContent = t("status_summary_one_online");
      else statusText.textContent = t("status_summary_none_online");
    }

    // Sidebar dot
    const liveDot = $("sidebarLiveDot");
    if (liveDot) {
      liveDot.classList.toggle("dot-online", onlineCount === total);
      liveDot.classList.toggle("dot-partial", onlineCount > 0 && onlineCount < total);
      liveDot.classList.toggle("dot-offline", onlineCount === 0);
    }

    // Sidebar mini station status rows
    STATION_IDS.forEach((id) => {
      const isOnline = state.stations[id].isOnline;
      const badge = $(id === "HS-01" ? "sidebarStatusHs01" : "sidebarStatusHs02");
      if (badge) {
        badge.classList.toggle("status-online", isOnline);
        badge.classList.toggle("status-offline", !isOnline);
        badge.textContent = isOnline ? t("online_short") : t("offline_short");
      }
    });

    // Offline alert banner
    const offlineBanner = $("offlineBanner");
    const offlineMsg = $("offlineBannerMsg");
    if (offlineBanner && offlineMsg) {
      const anyReceivedBefore = STATION_IDS.some((id) => state.stations[id].lastSuccessMs !== null);
      const showOfflineBanner = offlineIds.length > 0 && (anyReceivedBefore || !USE_MOCK_DATA);
      offlineBanner.classList.toggle("hidden", !showOfflineBanner);

      if (offlineIds.length === 2) {
        offlineMsg.textContent = t("offline_banner_both");
      } else if (offlineIds.length === 1) {
        offlineMsg.textContent = t("offline_banner_single", { station: offlineIds[0] });
      }
    }

    // Update map markers with exact per-station status
    STATION_IDS.forEach((id) => {
      HeatShieldMap.setOnlineStatus(id, state.stations[id].isOnline);
    });
  }

  function checkStationsHeartbeat() {
    let changed = false;
    const now = Date.now();

    STATION_IDS.forEach((id) => {
      const st = state.stations[id];
      if (st.lastSuccessMs === null) {
        if (st.isOnline) {
          st.isOnline = false;
          changed = true;
        }
        return;
      }

      const elapsedMs = now - st.lastSuccessMs;
      const shouldBeOnline = elapsedMs < OFFLINE_TIMEOUT_MS;
      if (st.isOnline !== shouldBeOnline) {
        st.isOnline = shouldBeOnline;
        changed = true;
      }
    });

    updateConnectivityUi();
    updateStationHealthTimers();

    if (changed) {
      renderStationCards();
      renderLiveSection();
    }
  }

  function updateStationHealthTimers() {
    STATION_IDS.forEach((id) => {
      const el = $(id === "HS-01" ? "ovHealthAgoHs01" : "ovHealthAgoHs02");
      if (!el) return;
      const ms = state.stations[id].lastSuccessMs;
      if (ms === null) {
        el.textContent = t("never_received");
      } else {
        const sec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
        el.textContent = `${sec}${t("seconds_ago")}`;
      }
    });
  }

  /* ------------------------------------------------------------------------
     API Error Banner
     ------------------------------------------------------------------------ */
  function showApiError(message) {
    state.lastApiError = message || null;
    const banner = $("apiErrorBanner");
    const msgEl = $("apiErrorMsg");
    if (!banner || !msgEl) return;

    if (!message || USE_MOCK_DATA) {
      banner.classList.add("hidden");
      return;
    }
    msgEl.textContent = message;
    banner.classList.remove("hidden");
  }

  /* ------------------------------------------------------------------------
     Render: Overview Section (Two Distinct Station Cards + Alert + Charts)
     ------------------------------------------------------------------------ */
  function renderStationCards() {
    const grid = $("stationCardsGrid");
    if (!grid) return;

    const visibleIds = getActiveStationIds();
    grid.classList.toggle("single-station", visibleIds.length === 1);

    grid.innerHTML = visibleIds.map((id) => {
      const cfg = getStationConfig(id);
      const st = state.stations[id];
      const rec = st.latestReading;
      const isOnline = st.isOnline;
      const riskMeta = rec ? classifyHeatIndex(rec.heat_index_c) : classifyHeatIndex(null);

      const tempStr = rec ? formatNum(rec.temperature_c, 1) : "--";
      const humStr = rec ? formatInt(rec.humidity_pct) : "--";
      const hiStr = rec ? formatNum(rec.heat_index_c, 1) : "--";
      const updatedStr = rec?.timestamp ? formatTimestamp(rec.timestamp) : t("never_received");
      const statusText = isOnline ? t("station_online") : t("station_offline");
      const statusCls = isOnline ? "status-online" : "status-offline";
      const noDataNote = !rec && !USE_MOCK_DATA
        ? `<div class="station-empty-note">${escapeHtml(t("api_no_station_data", { station: id }))}</div>`
        : "";

      const riskPillNote = riskMeta.isOutOfRange
        ? `<span class="oor-pill">${escapeHtml(t("out_of_range_badge"))}</span>`
        : "";

      return `
        <article class="station-card ${isOnline ? "is-online" : "is-offline"}" data-station-card="${escapeHtml(id)}" style="--station-accent:${cfg.chartColor};">
          <div class="station-card-top">
            <div class="station-identity">
              <div class="station-id-row">
                <span class="station-color-dot" style="background:${cfg.chartColor};" aria-hidden="true"></span>
                <h3 class="station-card-id">${escapeHtml(id)}</h3>
                <span class="station-card-name">${escapeHtml(getStationName(id))}</span>
              </div>
              <p class="station-card-area">${escapeHtml(getStationArea(id))}</p>
            </div>
            <div class="station-card-status">
              <span class="status-pill-compact ${statusCls}">
                <span class="status-dot" aria-hidden="true"></span>
                <span>${escapeHtml(statusText)}</span>
              </span>
            </div>
          </div>

          <div class="station-risk-strip ${riskMeta.cssClass}">
            <div class="station-risk-left">
              <span class="station-risk-eyebrow">${escapeHtml(t("risk_level"))}</span>
              <span class="station-risk-label">${escapeHtml(riskMeta.label)}</span>
              ${riskPillNote}
            </div>
            <div class="station-risk-range">${escapeHtml(riskMeta.rangeText)}</div>
          </div>

          <div class="station-metrics-grid">
            <div class="station-metric-box">
              <div class="metric-label-row">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M14 4v10.54a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0Z"></path>
                </svg>
                <span>${escapeHtml(t("temperature"))}</span>
              </div>
              <div class="metric-value-row">
                <span class="metric-value">${tempStr}</span>
                <span class="metric-unit">&deg;C</span>
              </div>
              <span class="metric-sub">${escapeHtml(t("temp_ambient_desc"))}</span>
            </div>

            <div class="station-metric-box">
              <div class="metric-label-row">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"></path>
                </svg>
                <span>${escapeHtml(t("humidity"))}</span>
              </div>
              <div class="metric-value-row">
                <span class="metric-value">${humStr}</span>
                <span class="metric-unit">%</span>
              </div>
              <span class="metric-sub">${escapeHtml(t("humidity_relative_desc"))}</span>
            </div>

            <div class="station-metric-box metric-box-hi">
              <div class="metric-label-row">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"></path>
                </svg>
                <span>${escapeHtml(t("heat_index"))}</span>
              </div>
              <div class="metric-value-row">
                <span class="metric-value">${hiStr}</span>
                <span class="metric-unit">&deg;C</span>
              </div>
              <span class="metric-sub" title="${escapeHtml(t("feels_like_desc"))}">${escapeHtml(t("feels_like"))}</span>
            </div>
          </div>

          ${noDataNote}

          <div class="station-card-footer">
            <div class="station-updated">
              <span>${escapeHtml(t("last_updated"))}:</span>
              <strong class="mono">${escapeHtml(updatedStr)}</strong>
            </div>
            <button type="button" class="btn-link" data-jump-map-station="${escapeHtml(id)}">
              ${escapeHtml(t("nav_map"))} &rarr;
            </button>
          </div>
        </article>
      `;
    }).join("");

    grid.querySelectorAll("[data-jump-map-station]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const targetId = btn.getAttribute("data-jump-map-station");
        switchSection("map");
        setTimeout(() => HeatShieldMap.focusStation(targetId), 160);
      });
    });
  }

  function renderHeatAlertBanner() {
    const banner = $("heatAlertBanner");
    if (!banner) return;

    const primary = getPrimaryReadingForSingleView();
    const riskMeta = primary ? classifyHeatIndex(primary.heat_index_c) : classifyHeatIndex(null);

    applyRiskClass(banner, riskMeta.cssClass);
    $("heatAlertRiskName").textContent = riskMeta.label;
    $("heatAlertMessage").textContent = riskMeta.headline;
    $("heatAlertStation").textContent = primary ? `${primary.station_id} • ${formatNum(primary.heat_index_c)}°C` : t("all_stations");
    $("heatAlertTimestamp").textContent = primary?.timestamp ? formatTimestamp(primary.timestamp) : t("waiting");
  }

  function renderOverviewForecastSnapshot() {
    const container = $("ovForecastGrid");
    if (!container) return;

    const ids = getActiveStationIds();
    container.innerHTML = ids.map((id) => {
      const rec = state.stations[id]?.latestReading;
      const curHi = rec ? Number(rec.heat_index_c) : NaN;
      const predHi = rec && rec.predicted_heat_index_c !== null ? Number(rec.predicted_heat_index_c) : NaN;
      const hasPred = Number.isFinite(predHi);
      const predRisk = hasPred ? classifyHeatIndex(predHi) : null;
      const deltaStr = Number.isFinite(curHi) && hasPred
        ? `${predHi - curHi >= 0 ? "+" : ""}${(predHi - curHi).toFixed(1)}°C`
        : "--";

      return `
        <div class="forecast-mini-row">
          <div class="forecast-mini-station">
            <span class="station-color-dot" style="background:${getStationConfig(id).chartColor};"></span>
            <strong>${escapeHtml(id)}</strong>
          </div>
          <div class="forecast-mini-item">
            <span class="forecast-mini-label">${escapeHtml(t("current_heat_index"))}</span>
            <span class="forecast-mini-value">${Number.isFinite(curHi) ? curHi.toFixed(1) : "--"}<small>&deg;C</small></span>
          </div>
          <div class="forecast-mini-arrow" aria-hidden="true">
            <span>&rarr; +3h</span>
          </div>
          <div class="forecast-mini-item">
            <span class="forecast-mini-label">${escapeHtml(t("predicted_hi_short"))}</span>
            <span class="forecast-mini-value text-cyan">${hasPred ? predHi.toFixed(1) : "--"}<small>&deg;C</small></span>
          </div>
          <div class="forecast-mini-item">
            <span class="forecast-mini-label">${escapeHtml(t("expected_change"))}</span>
            <span class="forecast-mini-delta">${deltaStr}</span>
          </div>
          <div class="forecast-mini-item">
            ${
              predRisk
                ? `<span class="risk-badge ${predRisk.cssClass}">${escapeHtml(predRisk.label)}</span>`
                : `<span class="risk-badge risk-bg-unavailable">${escapeHtml(t("unavailable"))}</span>`
            }
          </div>
        </div>
      `;
    }).join("");
  }

  function renderOverviewHealthList() {
    const container = $("ovHealthList");
    if (!container) return;

    container.innerHTML = STATIONS_CONFIG.map((cfg) => {
      const st = state.stations[cfg.id];
      const isOnline = st.isOnline;
      const updated = st.latestReading?.timestamp ? formatTimestamp(st.latestReading.timestamp) : t("never_received");
      return `
        <div class="health-row">
          <div class="health-row-left">
            <span class="station-color-dot" style="background:${cfg.chartColor};"></span>
            <div>
              <div class="health-row-title">${escapeHtml(cfg.id)} — ${escapeHtml(getStationName(cfg.id))}</div>
              <div class="health-row-sub">${escapeHtml(t("last_updated"))}: <span class="mono">${escapeHtml(updated)}</span></div>
            </div>
          </div>
          <div class="health-row-right">
            <span class="mini-status ${isOnline ? "status-online" : "status-offline"}">
              ${escapeHtml(isOnline ? t("online_short") : t("offline_short"))}
            </span>
            <span class="mono health-ago" id="ovHealthAgo${cfg.id === "HS-01" ? "Hs01" : "Hs02"}">--</span>
          </div>
        </div>
      `;
    }).join("");

    updateStationHealthTimers();
  }

  function renderSafetyGuide() {
    const container = $("safetyGuideGrid");
    if (!container) return;

    const tiers = getAllSupportedRiskMeta();
    container.innerHTML = tiers.map((meta) => `
      <article class="safety-card">
        <div class="safety-card-header ${meta.cssClass}">
          <strong>${escapeHtml(meta.label)}</strong>
          <span>${escapeHtml(meta.rangeText)}</span>
        </div>
        <div class="safety-card-body">
          <p class="safety-headline">${escapeHtml(meta.advisory)}</p>
        </div>
      </article>
    `).join("");
  }

  function renderOverviewSection() {
    const lastTs = getLatestGlobalTimestamp();
    const topUpdated = $("topbarLastUpdated");
    if (topUpdated) topUpdated.textContent = lastTs ? formatTimestamp(lastTs) : t("waiting");

    renderHeatAlertBanner();
    renderStationCards();
    renderOverviewForecastSnapshot();
    renderOverviewHealthList();
    renderSafetyGuide();
    HeatShieldCharts.updateOverviewCharts(state.historyReadings, state.selectedStation);
  }

  /* ------------------------------------------------------------------------
     Render: Live Monitoring Section
     ------------------------------------------------------------------------ */
  function renderLiveSection() {
    const primary = getPrimaryReadingForSingleView();
    const stationId = primary?.station_id || (state.selectedStation !== "all" ? state.selectedStation : "--");
    const stObj = STATION_LOOKUP[stationId] ? state.stations[stationId] : null;
    const isOnline = stObj ? stObj.isOnline : false;
    const riskMeta = primary ? classifyHeatIndex(primary.heat_index_c) : classifyHeatIndex(null);

    $("liveStationId").textContent = stationId;
    $("liveTemp").textContent = primary ? formatNum(primary.temperature_c, 1) : "--";
    $("liveHumidity").textContent = primary ? formatInt(primary.humidity_pct) : "--";
    $("liveHeatIndex").textContent = primary ? formatNum(primary.heat_index_c, 1) : "--";
    $("liveRisk").textContent = riskMeta.label;
    applyRiskClass($("liveRiskCard"), riskMeta.cssClass);
    $("livePredictedHi").textContent = primary ? formatNum(primary.predicted_heat_index_c, 1) : "--";
    $("liveTimestamp").textContent = primary?.timestamp ? formatTimestamp(primary.timestamp) : t("waiting");
    $("liveConnectionStatus").textContent = isOnline ? t("station_online") : t("station_offline");

    const preview = $("liveJsonPreview");
    if (preview) {
      if (state.latestRawPayload) {
        preview.textContent = JSON.stringify(state.latestRawPayload, null, 2);
      } else {
        preview.textContent = JSON.stringify({ status: t("waiting") }, null, 2);
      }
    }

    const filteredLog = state.selectedStation === "all"
      ? state.liveSessionLog
      : state.liveSessionLog.filter((r) => r.station_id === state.selectedStation);

    const suffix = filteredLog.length === 1 ? t("reading_count_suffix") : t("readings_count_suffix");
    $("livePacketCount").textContent = `${filteredLog.length} ${suffix}`;

    const tbody = $("liveLogTableBody");
    if (!filteredLog.length) {
      tbody.innerHTML = `<tr><td colspan="7" class="table-empty">${escapeHtml(t("waiting_packets"))}</td></tr>`;
      return;
    }

    tbody.innerHTML = filteredLog.map((r) => {
      const rm = classifyHeatIndex(r.heat_index_c);
      const stCfg = getStationConfig(r.station_id);
      return `
        <tr>
          <td class="mono">${escapeHtml(formatShortTime(r.timestamp))}</td>
          <td class="mono">
            <span class="table-station-pill">
              <i style="background:${stCfg ? stCfg.chartColor : "#64748b"};"></i>
              <strong>${escapeHtml(r.station_id)}</strong>
            </span>
          </td>
          <td class="mono">${formatNum(r.temperature_c, 1)}</td>
          <td class="mono">${r.humidity_pct !== null ? `${formatInt(r.humidity_pct)}%` : "--"}</td>
          <td class="mono"><strong>${r.heat_index_c !== null ? `${formatNum(r.heat_index_c, 1)}°C` : "--"}</strong></td>
          <td><span class="risk-badge ${rm.cssClass}">${escapeHtml(rm.label)}</span></td>
          <td class="mono">${r.predicted_heat_index_c !== null ? `${formatNum(r.predicted_heat_index_c, 1)}°C` : "--"}</td>
        </tr>
      `;
    }).join("");
  }

  /* ------------------------------------------------------------------------
     Render: Heat Forecast Section (3 Hours Ahead)
     ------------------------------------------------------------------------ */
  function renderForecastSection() {
    const primary = getPrimaryReadingForSingleView();
    const curHi = primary && primary.heat_index_c !== null ? Number(primary.heat_index_c) : NaN;
    const predHi = primary && primary.predicted_heat_index_c !== null ? Number(primary.predicted_heat_index_c) : NaN;

    const curRisk = Number.isFinite(curHi) ? classifyHeatIndex(curHi) : classifyHeatIndex(null);
    const predRisk = Number.isFinite(predHi) ? classifyHeatIndex(predHi) : classifyHeatIndex(null);

    $("fcStationBadge").textContent = primary ? `${primary.station_id} — ${getStationName(primary.station_id)}` : t("all_stations");
    $("fcCurrentHi").textContent = Number.isFinite(curHi) ? curHi.toFixed(1) : "--";
    const curBadge = $("fcCurrentRiskBadge");
    curBadge.textContent = curRisk.label;
    curBadge.className = `risk-badge ${curRisk.cssClass}`;

    if (!Number.isFinite(predHi)) {
      $("fcPredictedHi").textContent = "--";
      $("fcTargetTime").textContent = "--";
      applyRiskClass($("fcPredictedRiskCard"), predRisk.cssClass);
      $("fcPredictedRiskName").textContent = t("unavailable");
      $("fcPredictedRiskRange").textContent = t("forecast_unavailable");
      $("fcDeltaValue").textContent = "--";
      $("fcDeltaLabel").textContent = t("forecast_unavailable");
      $("fcAdvisoryTitle").textContent = t("advisory_pending_title");
      $("fcAdvisoryText").textContent = t("advisory_pending_text");
      $("fcAdvisoryList").innerHTML = "";
    } else {
      $("fcPredictedHi").textContent = predHi.toFixed(1);
      $("fcTargetTime").textContent = formatForecastTargetTime(primary.timestamp);
      applyRiskClass($("fcPredictedRiskCard"), predRisk.cssClass);
      $("fcPredictedRiskName").textContent = predRisk.label;
      $("fcPredictedRiskRange").textContent = predRisk.rangeText;

      const delta = Number.isFinite(curHi) ? predHi - curHi : NaN;
      $("fcDeltaValue").textContent = Number.isFinite(delta) ? `${delta >= 0 ? "+" : ""}${delta.toFixed(1)}` : "--";
      $("fcDeltaLabel").textContent = !Number.isFinite(delta)
        ? "--"
        : delta > 0.2
        ? t("forecast_rising")
        : delta < -0.2
        ? t("forecast_cooling")
        : t("forecast_steady");

      $("fcAdvisoryTitle").textContent = `${predRisk.label} (${predRisk.rangeText})`;
      $("fcAdvisoryText").textContent = predRisk.advisory;
      $("fcAdvisoryList").innerHTML = predRisk.tips.map((tip) => `<li>${escapeHtml(tip)}</li>`).join("");
    }

    HeatShieldCharts.updateForecastChart(getStationReadingsMap(), state.selectedStation);
  }

  /* ------------------------------------------------------------------------
     Render: Historical Analytics Section
     ------------------------------------------------------------------------ */
  function renderHistoricalSection(errorMessage) {
    const tbody = $("historyTableBody");

    if (errorMessage) {
      $("histCount").textContent = "0";
      $("histAvgTemp").textContent = "--";
      $("histMaxTemp").textContent = "--";
      $("histAvgHumidity").textContent = "--";
      $("histMaxHi").textContent = "--";
      tbody.innerHTML = `<tr><td colspan="7" class="table-empty">${escapeHtml(errorMessage)}</td></tr>`;
      HeatShieldCharts.updateHistoricalCharts([], errorMessage, state.selectedStation);
      return;
    }

    const activeIds = getActiveStationIds();
    const filtered = state.historyReadings.filter((r) => activeIds.includes(r.station_id));

    if (filtered.length === 0) {
      $("histCount").textContent = "0";
      $("histAvgTemp").textContent = "--";
      $("histMaxTemp").textContent = "--";
      $("histAvgHumidity").textContent = "--";
      $("histMaxHi").textContent = "--";
      tbody.innerHTML = `<tr><td colspan="7" class="table-empty">${escapeHtml(t("hist_empty"))}</td></tr>`;
      HeatShieldCharts.updateHistoricalCharts([], null, state.selectedStation);
      return;
    }

    const temps = filtered.map((r) => r.temperature_c).filter((v) => v !== null && Number.isFinite(Number(v))).map(Number);
    const hums = filtered.map((r) => r.humidity_pct).filter((v) => v !== null && Number.isFinite(Number(v))).map(Number);
    const his = filtered.map((r) => r.heat_index_c).filter((v) => v !== null && Number.isFinite(Number(v))).map(Number);
    const avg = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : NaN);

    $("histCount").textContent = String(filtered.length);
    $("histAvgTemp").textContent = Number.isFinite(avg(temps)) ? `${avg(temps).toFixed(1)}°C` : "--";
    $("histMaxTemp").textContent = temps.length ? `${Math.max(...temps).toFixed(1)}°C` : "--";
    $("histAvgHumidity").textContent = Number.isFinite(avg(hums)) ? `${Math.round(avg(hums))}%` : "--";
    $("histMaxHi").textContent = his.length ? `${Math.max(...his).toFixed(1)}°C` : "--";

    const desc = [...filtered].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    tbody.innerHTML = desc.map((r) => {
      const rm = classifyHeatIndex(r.heat_index_c);
      const stCfg = getStationConfig(r.station_id);
      return `
        <tr>
          <td class="mono">${escapeHtml(formatTimestamp(r.timestamp))}</td>
          <td class="mono">
            <span class="table-station-pill">
              <i style="background:${stCfg ? stCfg.chartColor : "#64748b"};"></i>
              <strong>${escapeHtml(r.station_id)}</strong>
            </span>
          </td>
          <td class="mono">${formatNum(r.temperature_c, 1)}</td>
          <td class="mono">${formatInt(r.humidity_pct)}</td>
          <td class="mono"><strong>${formatNum(r.heat_index_c, 1)}</strong></td>
          <td><span class="risk-badge ${rm.cssClass}">${escapeHtml(rm.label)}</span></td>
          <td class="mono">${formatNum(r.predicted_heat_index_c, 1)}</td>
        </tr>
      `;
    }).join("");

    HeatShieldCharts.updateHistoricalCharts(state.historyReadings, null, state.selectedStation);
  }

  function renderAllDynamicSections() {
    updateModeIndicators();
    updateConnectivityUi();
    renderOverviewSection();
    renderLiveSection();
    renderForecastSection();
    renderHistoricalSection();
    HeatShieldMap.refreshLanguage();
  }

  /* ------------------------------------------------------------------------
     Data Fetching & Polling Loop
     ------------------------------------------------------------------------ */
  function _ingestReadingForStation(reading) {
    const id = reading.station_id;
    const st = state.stations[id];
    if (!st) return;

    const nowMs = Date.now();
    const tsMs = reading.timestamp ? new Date(reading.timestamp).getTime() : NaN;
    const isNewTimestamp = !st.lastReadingTimestamp || reading.timestamp !== st.lastReadingTimestamp;

    st.prevReading = st.latestReading;
    st.latestReading = reading;

    if (USE_MOCK_DATA) {
      st.lastSuccessMs = nowMs;
      st.lastReadingTimestamp = reading.timestamp;
      st.isOnline = true;
    } else if (st.lastReadingTimestamp === null) {
      // First reading from real backend: treat as offline if already older than 30s
      if (Number.isFinite(tsMs) && (nowMs - tsMs) > OFFLINE_TIMEOUT_MS) {
        st.lastSuccessMs = tsMs;
        st.isOnline = false;
      } else {
        st.lastSuccessMs = nowMs;
        st.isOnline = true;
      }
      st.lastReadingTimestamp = reading.timestamp;
    } else if (isNewTimestamp) {
      // Fresh reading arrived for this station
      st.lastSuccessMs = nowMs;
      st.lastReadingTimestamp = reading.timestamp;
      st.isOnline = true;
    }
    // Note: if real backend returns the exact same stale timestamp, do NOT reset lastSuccessMs!

    HeatShieldMap.updateStation(reading, st.isOnline);

    // Append to history only if new timestamp
    if (isNewTimestamp) {
      state.historyReadings.push(reading);
      if (state.historyReadings.length > 50) {
        state.historyReadings.shift();
      }
      state.liveSessionLog.unshift(reading);
      if (state.liveSessionLog.length > 16) {
        state.liveSessionLog.pop();
      }
    }
  }

  async function pollLatestReadings() {
    if (state.isFetchingLatest) return;
    state.isFetchingLatest = true;

    try {
      const { readings, rawPayload } = await fetchLatestReadings();
      state.latestRawPayload = rawPayload;
      state.pollSecondsLeft = POLL_INTERVAL_MS / 1000;

      readings.forEach(_ingestReadingForStation);

      showApiError(null);
      checkStationsHeartbeat();
      renderAllDynamicSections();
    } catch (err) {
      console.warn("[HeatShield AI] Latest reading fetch failed:", err.message);
      if (!USE_MOCK_DATA) {
        showApiError(t("api_error_detail", {
          url: `${API_BASE_URL}${API_ENDPOINTS.latest}`,
          error: err.message,
        }));
      }
      checkStationsHeartbeat();
    } finally {
      state.isFetchingLatest = false;
    }
  }

  async function loadHistoricalReadings() {
    if (state.isFetchingHistory) return;
    state.isFetchingHistory = true;

    try {
      const records = await fetchHistoricalReadings();
      state.historyReadings = records.slice(-50);

      // Seed map & cards from latest history record per station ONLY in mock mode
      // (in real API mode, wait for /api/readings/latest so offline status stays honest)
      if (USE_MOCK_DATA) {
        STATION_IDS.forEach((id) => {
          const stationHist = state.historyReadings.filter((r) => r.station_id === id);
          if (stationHist.length && !state.stations[id].latestReading) {
            const last = stationHist[stationHist.length - 1];
            state.stations[id].latestReading = last;
            HeatShieldMap.updateStation(last, false);
          }
        });
      }

      renderHistoricalSection(null);
      HeatShieldCharts.updateOverviewCharts(state.historyReadings, state.selectedStation);
    } catch (err) {
      console.warn("[HeatShield AI] Historical readings fetch failed:", err.message);
      const msg = t("api_error_detail", {
        url: `${API_BASE_URL}${API_ENDPOINTS.history}`,
        error: err.message,
      });
      renderHistoricalSection(msg);
      if (!USE_MOCK_DATA) showApiError(msg);
    } finally {
      state.isFetchingHistory = false;
    }
  }

  /* ------------------------------------------------------------------------
     Language Switching
     ------------------------------------------------------------------------ */
  function handleLanguageChange(lang) {
    HeatShieldI18n.setLang(lang);
    renderAllDynamicSections();
    if (state.lastApiError && !USE_MOCK_DATA) {
      showApiError(t("api_error_detail", {
        url: `${API_BASE_URL}${API_ENDPOINTS.latest}`,
        error: t("unavailable"),
      }));
    }
    const clockEl = $("headerLiveClock");
    if (clockEl) clockEl.textContent = formatClockNow();
  }

  /* ------------------------------------------------------------------------
     Event Binding & Timers (Strictly Guarded Against Duplicates)
     ------------------------------------------------------------------------ */
  function bindEvents() {
    if (state.eventsBound) return;
    state.eventsBound = true;

    // Sidebar navigation
    document.querySelectorAll(".nav-item[data-section]").forEach((btn) => {
      btn.addEventListener("click", () => switchSection(btn.getAttribute("data-section")));
    });

    // Jump links
    document.querySelectorAll("[data-nav-jump]").forEach((btn) => {
      btn.addEventListener("click", () => switchSection(btn.getAttribute("data-nav-jump")));
    });

    // Mobile drawer
    $("menuToggleBtn")?.addEventListener("click", openMobileSidebar);
    $("sidebarCloseBtn")?.addEventListener("click", closeMobileSidebar);
    $("sidebarOverlay")?.addEventListener("click", closeMobileSidebar);

    // Language selector
    $("languageSelect")?.addEventListener("change", (e) => {
      handleLanguageChange(e.target.value);
    });

    // Station selector buttons & dropdown
    document.querySelectorAll("[data-station-select-btn]").forEach((btn) => {
      btn.addEventListener("click", () => {
        setSelectedStation(btn.getAttribute("data-station-select-btn"));
      });
    });

    $("stationSelectorDropdown")?.addEventListener("change", (e) => {
      setSelectedStation(e.target.value);
    });

    // Refresh actions
    document.querySelectorAll("[data-refresh-all]").forEach((btn) => {
      btn.addEventListener("click", () => {
        pollLatestReadings();
        loadHistoricalReadings();
      });
    });

    $("manualLiveFetchBtn")?.addEventListener("click", pollLatestReadings);
    $("reloadHistoryBtn")?.addEventListener("click", loadHistoricalReadings);

    $("retryConnectionBtn")?.addEventListener("click", () => {
      if (USE_MOCK_DATA) {
        STATION_IDS.forEach((id) => setSimulatedOffline(id, false));
        syncOfflineDemoButtons();
      }
      pollLatestReadings();
    });

    $("centerMapBtn")?.addEventListener("click", () => HeatShieldMap.fitAllStations());

    let resizeTimer = null;
    window.addEventListener("resize", () => {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        HeatShieldCharts.resizeAll();
      }, 120);
    });

    setupSimControls();
  }

  function startTimers() {
    if (state.pollTimerId) clearInterval(state.pollTimerId);
    if (state.tickTimerId) clearInterval(state.tickTimerId);

    state.pollTimerId = setInterval(() => {
      pollLatestReadings();
    }, POLL_INTERVAL_MS);

    state.tickTimerId = setInterval(() => {
      state.pollSecondsLeft = state.pollSecondsLeft > 1 ? state.pollSecondsLeft - 1 : POLL_INTERVAL_MS / 1000;
      const cdEl = $("pollCountdown");
      if (cdEl) cdEl.textContent = `${state.pollSecondsLeft}s`;

      const clockEl = $("headerLiveClock");
      if (clockEl) clockEl.textContent = formatClockNow();

      checkStationsHeartbeat();
    }, 1000);
  }

  async function init() {
    // Apply saved language (defaults to English)
    HeatShieldI18n.setLang(HeatShieldI18n.getLang());

    bindEvents();
    HeatShieldMap.init();

    const clockEl = $("headerLiveClock");
    if (clockEl) clockEl.textContent = formatClockNow();

    renderAllDynamicSections();

    await loadHistoricalReadings();
    await pollLatestReadings();

    startTimers();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
