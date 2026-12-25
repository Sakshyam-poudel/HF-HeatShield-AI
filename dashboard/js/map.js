/* ============================================================================
   HEATSHIELD AI — Interactive Leaflet.js Station Map (Two Stations)
   ============================================================================
   Uses central STATIONS_CONFIG from js/api.js (HS-01 and HS-02 only).
   Marker coordinates are simulated placeholders around Nepalgunj until actual
   installation coordinates are provided.
   ============================================================================ */

const HeatShieldMap = (() => {
  let map = null;
  let initialized = false;
  const markers = {};
  const stationReadings = {};
  const stationOnlineMap = {
    "HS-01": false,
    "HS-02": false,
  };
  let stationLastUpdatedMap = {};

  function _t(key, vars) {
    return typeof HeatShieldI18n !== "undefined" ? HeatShieldI18n.t(key, vars) : key;
  }

  function _escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function _formatTime(isoStr) {
    if (!isoStr) return _t("waiting");
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return String(isoStr).replace("T", " ");
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }

  function _getMarkerColor(stationId) {
    const isOnline = stationOnlineMap[stationId] === true;
    if (!isOnline) return "#64748b";
    const reading = stationReadings[stationId];
    if (!reading || reading.heat_index_c === null || reading.heat_index_c === undefined) {
      return "#0891b2";
    }
    return classifyHeatIndex(reading.heat_index_c).color;
  }

  function _createMarkerIcon(stationId, color, isOnline) {
    const offlineClass = isOnline ? "" : "is-offline";
    const riskMeta = isOnline && stationReadings[stationId]
      ? classifyHeatIndex(stationReadings[stationId].heat_index_c)
      : null;
    const oorClass = riskMeta && riskMeta.isOutOfRange ? "is-out-of-range" : "";

    return L.divIcon({
      className: "hs-marker-wrapper",
      html: `
        <div class="hs-marker-pin ${offlineClass} ${oorClass}" style="background:${color}; color:${color};">
          <span class="hs-marker-tag">${_escapeHtml(stationId)}</span>
        </div>
      `,
      iconSize: [52, 34],
      iconAnchor: [26, 17],
      popupAnchor: [0, -18],
    });
  }

  function _buildPopupHtml(station) {
    const reading = stationReadings[station.id];
    const isOnline = stationOnlineMap[station.id] === true;
    const statusBadge = isOnline
      ? `<span class="mini-status status-online">${_escapeHtml(_t("station_online"))}</span>`
      : `<span class="mini-status status-offline">${_escapeHtml(_t("station_offline"))}</span>`;

    const temp = reading && Number.isFinite(Number(reading.temperature_c))
      ? `${Number(reading.temperature_c).toFixed(1)} °C`
      : "--";
    const hum = reading && Number.isFinite(Number(reading.humidity_pct))
      ? `${Math.round(Number(reading.humidity_pct))} %`
      : "--";
    const hi = reading && Number.isFinite(Number(reading.heat_index_c))
      ? `${Number(reading.heat_index_c).toFixed(1)} °C`
      : "--";
    const riskMeta = reading ? classifyHeatIndex(reading.heat_index_c) : null;
    const riskBadge = riskMeta
      ? `<span class="risk-badge ${riskMeta.cssClass}">${_escapeHtml(riskMeta.label)}</span>`
      : `<span class="risk-badge risk-bg-unavailable">${_escapeHtml(_t("pending"))}</span>`;

    const updatedText = reading?.timestamp
      ? _formatTime(reading.timestamp)
      : stationLastUpdatedMap[station.id] || _t("waiting");

    const simLocHtml = station.isSimulatedLocation
      ? `<div class="hs-popup-sim-note">${_escapeHtml(_t("simulated_location"))}: ${station.lat.toFixed(4)}, ${station.lng.toFixed(4)}</div>`
      : `<div class="hs-popup-loc">${station.lat.toFixed(4)}, ${station.lng.toFixed(4)}</div>`;

    return `
      <div class="hs-popup">
        <div class="hs-popup-header">
          <div>
            <span class="hs-popup-id">${_escapeHtml(station.id)}</span>
            <div class="hs-popup-name">${_escapeHtml(getStationName(station.id))}</div>
          </div>
          ${statusBadge}
        </div>
        ${simLocHtml}
        <div class="hs-popup-grid">
          <div class="hs-popup-cell"><span>${_escapeHtml(_t("temperature"))}</span><strong>${temp}</strong></div>
          <div class="hs-popup-cell"><span>${_escapeHtml(_t("humidity"))}</span><strong>${hum}</strong></div>
          <div class="hs-popup-cell hs-popup-cell-wide"><span>${_escapeHtml(_t("feels_like"))} / ${_escapeHtml(_t("heat_index"))}</span><strong>${hi}</strong></div>
        </div>
        <div class="hs-popup-footer">
          ${riskBadge}
          <span class="hs-popup-updated">${_escapeHtml(_t("last_updated"))}: <strong class="mono">${_escapeHtml(updatedText)}</strong></span>
        </div>
      </div>
    `;
  }

  function _renderDirectory() {
    const container = document.getElementById("stationDirectoryList");
    const countEl = document.getElementById("mapStationCount");
    if (!container) return;

    const onlineCount = STATIONS_CONFIG.filter((s) => stationOnlineMap[s.id] === true).length;
    if (countEl) {
      if (onlineCount === 2) countEl.textContent = _t("status_summary_both_online");
      else if (onlineCount === 1) countEl.textContent = _t("status_summary_one_online");
      else countEl.textContent = _t("status_summary_none_online");
    }

    container.innerHTML = STATIONS_CONFIG.map((station) => {
      const reading = stationReadings[station.id];
      const isOnline = stationOnlineMap[station.id] === true;
      const riskMeta = reading ? classifyHeatIndex(reading.heat_index_c) : null;
      const tempVal = reading && Number.isFinite(Number(reading.temperature_c))
        ? `${Number(reading.temperature_c).toFixed(1)}°C`
        : "--";
      const humVal = reading && Number.isFinite(Number(reading.humidity_pct))
        ? `${Math.round(Number(reading.humidity_pct))}%`
        : "--";
      const hiVal = reading && Number.isFinite(Number(reading.heat_index_c))
        ? `${Number(reading.heat_index_c).toFixed(1)}°C`
        : "--";

      return `
        <button type="button" class="station-dir-item ${isOnline ? "dir-online" : "dir-offline"}" data-focus-station="${_escapeHtml(station.id)}">
          <div class="station-dir-top">
            <div class="station-dir-title">
              <span class="station-color-dot" style="background:${station.chartColor};" aria-hidden="true"></span>
              <span class="station-dir-id">${_escapeHtml(station.id)}</span>
            </div>
            <span class="mini-status ${isOnline ? "status-online" : "status-offline"}">
              ${_escapeHtml(isOnline ? _t("online_short") : _t("offline_short"))}
            </span>
          </div>
          <div class="station-dir-name">${_escapeHtml(getStationName(station.id))}</div>
          <div class="station-dir-loc">
            ${_escapeHtml(getStationArea(station.id))}
          </div>
          <div class="station-dir-metrics">
            <div class="station-dir-metric">
              <span>${_escapeHtml(_t("temperature"))}</span>
              <strong>${tempVal}</strong>
            </div>
            <div class="station-dir-metric">
              <span>${_escapeHtml(_t("humidity"))}</span>
              <strong>${humVal}</strong>
            </div>
            <div class="station-dir-metric">
              <span>${_escapeHtml(_t("heat_index"))}</span>
              <strong>${hiVal}</strong>
            </div>
          </div>
          <div class="station-dir-bottom">
            ${
              riskMeta
                ? `<span class="risk-badge ${riskMeta.cssClass}">${_escapeHtml(riskMeta.label)}</span>`
                : `<span class="risk-badge risk-bg-unavailable">${_escapeHtml(_t("pending"))}</span>`
            }
            <span class="mono station-dir-coords">
              ${station.lat.toFixed(4)}, ${station.lng.toFixed(4)}
            </span>
          </div>
        </button>
      `;
    }).join("");

    container.querySelectorAll("[data-focus-station]").forEach((card) => {
      card.addEventListener("click", () => {
        focusStation(card.getAttribute("data-focus-station"));
      });
    });
  }

  function _refreshAllMarkerGraphics() {
    STATIONS_CONFIG.forEach((station) => {
      const marker = markers[station.id];
      if (!marker) return;
      const isOnline = stationOnlineMap[station.id] === true;
      marker.setIcon(_createMarkerIcon(station.id, _getMarkerColor(station.id), isOnline));
      marker.setPopupContent(_buildPopupHtml(station));
    });
    _renderDirectory();
  }

  function init() {
    if (initialized || typeof L === "undefined") return;
    const container = document.getElementById("stationMap");
    if (!container) return;

    const bounds = L.latLngBounds(STATIONS_CONFIG.map((s) => [s.lat, s.lng]));
    map = L.map("stationMap", {
      center: bounds.getCenter(),
      zoom: 13,
      scrollWheelZoom: true,
    });

    const tileLayer = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap contributors",
    });

    let tileErrorShown = false;
    tileLayer.on("tileerror", () => {
      if (!tileErrorShown) {
        tileErrorShown = true;
        const notice = document.getElementById("mapTileNotice");
        if (notice) notice.classList.remove("hidden");
      }
    });
    tileLayer.addTo(map);

    STATIONS_CONFIG.forEach((station) => {
      const isOnline = stationOnlineMap[station.id] === true;
      const marker = L.marker([station.lat, station.lng], {
        icon: _createMarkerIcon(station.id, _getMarkerColor(station.id), isOnline),
        title: `${station.id} — ${getStationName(station.id)}`,
      }).addTo(map);
      marker.bindPopup(_buildPopupHtml(station), { maxWidth: 290 });
      markers[station.id] = marker;
    });

    map.fitBounds(bounds.pad(0.42), { maxZoom: 14 });
    initialized = true;
    _renderDirectory();
  }

  function updateStation(reading, isOnline) {
    if (!reading || !getStationConfig(reading.station_id)) return;
    const stationId = reading.station_id;
    stationReadings[stationId] = reading;
    stationOnlineMap[stationId] = Boolean(isOnline);
    stationLastUpdatedMap[stationId] = reading.timestamp ? _formatTime(reading.timestamp) : _t("waiting");

    if (initialized && markers[stationId]) {
      const station = getStationConfig(stationId);
      markers[stationId].setIcon(_createMarkerIcon(stationId, _getMarkerColor(stationId), Boolean(isOnline)));
      markers[stationId].setPopupContent(_buildPopupHtml(station));
    }
    _renderDirectory();
  }

  function setOnlineStatus(stationId, isOnline) {
    if (!getStationConfig(stationId)) return;
    stationOnlineMap[stationId] = Boolean(isOnline);
    if (initialized && markers[stationId]) {
      const station = getStationConfig(stationId);
      markers[stationId].setIcon(_createMarkerIcon(stationId, _getMarkerColor(stationId), Boolean(isOnline)));
      markers[stationId].setPopupContent(_buildPopupHtml(station));
    }
    _renderDirectory();
  }

  function focusStation(stationId) {
    if (!initialized || !map) return;
    const station = getStationConfig(stationId);
    if (!station) return;
    map.setView([station.lat, station.lng], 15, { animate: true });
    if (markers[station.id]) {
      markers[station.id].openPopup();
    }
  }

  function fitAllStations() {
    if (!initialized || !map) return;
    const bounds = L.latLngBounds(STATIONS_CONFIG.map((s) => [s.lat, s.lng]));
    map.fitBounds(bounds.pad(0.42), { maxZoom: 14, animate: true });
  }

  function refreshLanguage() {
    if (!initialized) {
      _renderDirectory();
      return;
    }
    _refreshAllMarkerGraphics();
  }

  function refreshSize() {
    if (!initialized) {
      init();
    }
    if (map) {
      setTimeout(() => {
        map.invalidateSize();
        fitAllStations();
      }, 120);
    }
  }

  return {
    init,
    updateStation,
    setOnlineStatus,
    focusStation,
    fitAllStations,
    refreshLanguage,
    refreshSize,
  };
})();
