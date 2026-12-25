/* ============================================================================
   HEATSHIELD AI — Chart.js Visualization Module (Two-Station Comparison)
   ============================================================================ */

const HeatShieldCharts = (() => {
  const instances = {};

  const commonFont = {
    family: "'Inter', 'Noto Sans Devanagari', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  };

  function _t(key, vars) {
    return typeof HeatShieldI18n !== "undefined" ? HeatShieldI18n.t(key, vars) : key;
  }

  function _formatShortTime(isoStr) {
    if (!isoStr) return "--";
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) {
      const m = String(isoStr).match(/(\d{2}:\d{2}:\d{2})/);
      return m ? m[1] : String(isoStr);
    }
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  }

  function _formatAxisTime(isoStr) {
    if (!isoStr) return "--";
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) {
      const m = String(isoStr).match(/(\d{2}:\d{2})/);
      return m ? m[1] : String(isoStr);
    }
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }

  function _toTimeBucketKey(isoStr) {
    if (!isoStr) return null;
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return String(isoStr);
    // Bucket to nearest 5 seconds so simultaneous mock/live packets align cleanly
    const rounded = Math.round(d.getTime() / 5000) * 5000;
    return String(rounded);
  }

  function _sortChronological(readings) {
    return [...(readings || [])].sort((a, b) => {
      const ta = new Date(a.timestamp).getTime();
      const tb = new Date(b.timestamp).getTime();
      if (Number.isNaN(ta) || Number.isNaN(tb)) return 0;
      return ta - tb;
    });
  }

  function _toggleEmpty(emptyId, isEmpty, message) {
    const el = document.getElementById(emptyId);
    if (!el) return;
    if (message) el.textContent = message;
    el.classList.toggle("hidden", !isEmpty);
  }

  function _valueOrNull(val) {
    if (val === null || val === undefined || val === "") return null;
    const num = Number(val);
    return Number.isFinite(num) ? num : null;
  }

  function _visibleStations(selectedStation) {
    if (selectedStation && selectedStation !== "all") {
      const cfg = getStationConfig(selectedStation);
      return cfg ? [cfg] : [];
    }
    return STATIONS_CONFIG;
  }

  function _buildStationSeries(readings, field, selectedStation, maxPoints) {
    const stations = _visibleStations(selectedStation);
    const filtered = _sortChronological(readings).filter((r) =>
      stations.some((s) => s.id === r.station_id)
    );

    // Group by rounded timestamp bucket
    const bucketMap = new Map();
    filtered.forEach((r) => {
      const key = _toTimeBucketKey(r.timestamp);
      if (!key) return;
      if (!bucketMap.has(key)) {
        bucketMap.set(key, {
          sortMs: Number(key) || new Date(r.timestamp).getTime() || 0,
          iso: r.timestamp,
          byStation: {},
        });
      }
      bucketMap.get(key).byStation[r.station_id] = r;
    });

    const buckets = Array.from(bucketMap.values())
      .sort((a, b) => a.sortMs - b.sortMs)
      .slice(-maxPoints);

    const labels = buckets.map((b) => _formatAxisTime(b.iso));
    const datasets = stations.map((st) => {
      const data = buckets.map((b) => {
        const rec = b.byStation[st.id];
        return rec ? _valueOrNull(rec[field]) : null;
      });
      return {
        station: st,
        label: `${st.id} — ${getStationName(st.id)}`,
        data,
        records: buckets.map((b) => b.byStation[st.id] || null),
      };
    });

    const hasAnyValue = datasets.some((ds) => ds.data.some((v) => v !== null));
    return { labels, datasets, hasAnyValue, buckets };
  }

  function _buildMultiLineOptions(unit, minSuggested, maxSuggested, showLegend, isHeatIndex, seriesDatasets) {
    return {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: {
          display: showLegend,
          position: "top",
          align: "end",
          labels: {
            usePointStyle: true,
            pointStyle: "circle",
            boxWidth: 8,
            boxHeight: 8,
            padding: 14,
            color: "#334155",
            font: { ...commonFont, size: 12, weight: "600" },
          },
        },
        tooltip: {
          backgroundColor: "#0b192c",
          titleColor: "#38bdf8",
          bodyColor: "#f8fafc",
          borderColor: "rgba(56, 189, 248, 0.35)",
          borderWidth: 1,
          padding: 11,
          cornerRadius: 8,
          titleFont: { ...commonFont, weight: "700", size: 12 },
          bodyFont: { ...commonFont, size: 12.5 },
          callbacks: {
            title(items) {
              if (!items.length) return "";
              const idx = items[0].dataIndex;
              const rec = seriesDatasets?.[0]?.records?.[idx] || seriesDatasets?.[1]?.records?.[idx];
              const timeStr = rec?.timestamp ? _formatShortTime(rec.timestamp) : items[0].label;
              return timeStr;
            },
            label(ctx) {
              const v = ctx.parsed.y;
              if (v === null || v === undefined || Number.isNaN(v)) {
                return `${ctx.dataset.label}: ${_t("unavailable")}`;
              }
              const base = `${ctx.dataset.label}: ${Number(v).toFixed(1)} ${unit}`;
              if (isHeatIndex) {
                const rm = classifyHeatIndex(v);
                return `${base} (${rm.label})`;
              }
              return base;
            },
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          title: {
            display: true,
            text: _t("col_time"),
            color: "#64748b",
            font: { ...commonFont, size: 11, weight: "600" },
          },
          ticks: {
            color: "#64748b",
            font: { ...commonFont, size: 11 },
            maxRotation: 0,
            autoSkip: true,
            maxTicksLimit: 7,
          },
        },
        y: {
          suggestedMin: minSuggested,
          suggestedMax: maxSuggested,
          grid: { color: "#e2e8f0", drawBorder: false },
          title: {
            display: true,
            text: unit,
            color: "#64748b",
            font: { ...commonFont, size: 11, weight: "600" },
          },
          ticks: {
            color: "#64748b",
            font: { ...commonFont, size: 11 },
            callback: (value) => `${value}${unit}`,
          },
        },
      },
    };
  }

  function _upsertMultiLineChart(key, canvasId, labels, datasets, config) {
    if (typeof Chart === "undefined") return;
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    const chartDatasets = datasets.map((ds) => {
      const pointColors = config.colorPointsByRisk
        ? ds.data.map((v) => (v !== null ? classifyHeatIndex(v).color : ds.station.chartColor))
        : ds.station.chartColor;

      return {
        label: ds.label,
        data: ds.data,
        borderColor: ds.station.chartColor,
        backgroundColor: config.fill ? ds.station.chartFill : ds.station.chartColor,
        borderWidth: 2.5,
        fill: config.fill && datasets.length === 1,
        tension: 0.32,
        spanGaps: false,
        pointRadius: config.pointRadius ?? 3.5,
        pointHoverRadius: 6,
        pointBackgroundColor: pointColors,
        pointBorderColor: "#ffffff",
        pointBorderWidth: 1.5,
      };
    });

    const options = _buildMultiLineOptions(
      config.unit,
      config.suggestedMin,
      config.suggestedMax,
      datasets.length > 1 || Boolean(config.alwaysShowLegend),
      Boolean(config.isHeatIndex),
      datasets
    );

    if (instances[key]) {
      const chart = instances[key];
      chart.data.labels = labels;
      chart.data.datasets = chartDatasets;
      chart.options = options;
      chart.update("none");
      return;
    }

    instances[key] = new Chart(ctx, {
      type: "line",
      data: {
        labels,
        datasets: chartDatasets,
      },
      options,
    });
  }

  /* ------------------------------------------------------------------------
     Overview Comparison Charts (Temperature, Humidity, Heat Index)
     ------------------------------------------------------------------------ */
  function updateOverviewCharts(readings, selectedStation = "all") {
    const emptyMsg = _t("chart_missing_data");

    const tempSeries = _buildStationSeries(readings, "temperature_c", selectedStation, 16);
    _toggleEmpty("overviewTempEmpty", !tempSeries.hasAnyValue, emptyMsg);
    if (tempSeries.hasAnyValue) {
      _upsertMultiLineChart("ovTemp", "overviewTempChart", tempSeries.labels, tempSeries.datasets, {
        unit: "°C",
        suggestedMin: 18,
        suggestedMax: 42,
        fill: true,
        pointRadius: 3.5,
        alwaysShowLegend: true,
      });
    }

    const humSeries = _buildStationSeries(readings, "humidity_pct", selectedStation, 16);
    _toggleEmpty("overviewHumidityEmpty", !humSeries.hasAnyValue, emptyMsg);
    if (humSeries.hasAnyValue) {
      _upsertMultiLineChart("ovHumidity", "overviewHumidityChart", humSeries.labels, humSeries.datasets, {
        unit: "%",
        suggestedMin: 25,
        suggestedMax: 90,
        fill: true,
        pointRadius: 3.5,
        alwaysShowLegend: true,
      });
    }

    const hiSeries = _buildStationSeries(readings, "heat_index_c", selectedStation, 16);
    _toggleEmpty("overviewHeatIndexEmpty", !hiSeries.hasAnyValue, emptyMsg);
    if (hiSeries.hasAnyValue) {
      _upsertMultiLineChart("ovHeatIndex", "overviewHeatIndexChart", hiSeries.labels, hiSeries.datasets, {
        unit: "°C",
        suggestedMin: 20,
        suggestedMax: 52,
        fill: true,
        pointRadius: 4,
        isHeatIndex: true,
        colorPointsByRisk: true,
        alwaysShowLegend: true,
      });
    }
  }

  /* ------------------------------------------------------------------------
     Historical Analytics Charts (Up to 50 combined readings)
     ------------------------------------------------------------------------ */
  function updateHistoricalCharts(readings, errorMessage, selectedStation = "all") {
    if (errorMessage) {
      _toggleEmpty("histHeatIndexState", true, errorMessage);
      _toggleEmpty("histTempState", true, errorMessage);
      _toggleEmpty("histHumidityState", true, errorMessage);
      return;
    }

    const emptyMsg = _t("hist_empty");

    const hiSeries = _buildStationSeries(readings, "heat_index_c", selectedStation, 50);
    _toggleEmpty("histHeatIndexState", !hiSeries.hasAnyValue, emptyMsg);
    if (hiSeries.hasAnyValue) {
      _upsertMultiLineChart("histHi", "histHeatIndexChart", hiSeries.labels, hiSeries.datasets, {
        unit: "°C",
        suggestedMin: 20,
        suggestedMax: 54,
        fill: true,
        pointRadius: 4.5,
        isHeatIndex: true,
        colorPointsByRisk: true,
        alwaysShowLegend: true,
      });
    }

    const tempSeries = _buildStationSeries(readings, "temperature_c", selectedStation, 50);
    _toggleEmpty("histTempState", !tempSeries.hasAnyValue, emptyMsg);
    if (tempSeries.hasAnyValue) {
      _upsertMultiLineChart("histTemp", "histTempChart", tempSeries.labels, tempSeries.datasets, {
        unit: "°C",
        suggestedMin: 18,
        suggestedMax: 44,
        fill: true,
        pointRadius: 3.5,
        alwaysShowLegend: true,
      });
    }

    const humSeries = _buildStationSeries(readings, "humidity_pct", selectedStation, 50);
    _toggleEmpty("histHumidityState", !humSeries.hasAnyValue, emptyMsg);
    if (humSeries.hasAnyValue) {
      _upsertMultiLineChart("histHumidity", "histHumidityChart", humSeries.labels, humSeries.datasets, {
        unit: "%",
        suggestedMin: 25,
        suggestedMax: 95,
        fill: true,
        pointRadius: 3.5,
        alwaysShowLegend: true,
      });
    }
  }

  /* ------------------------------------------------------------------------
     Forecast Comparison Chart (Current vs +3h Predicted)
     Supports All Stations (HS-01 & HS-02 side-by-side) or single station
     ------------------------------------------------------------------------ */
  function updateForecastChart(stationReadingsMap, selectedStation = "all") {
    if (typeof Chart === "undefined") return;
    const stations = _visibleStations(selectedStation);

    const active = stations.filter((st) => {
      const r = stationReadingsMap?.[st.id];
      return r && _valueOrNull(r.heat_index_c) !== null && _valueOrNull(r.predicted_heat_index_c) !== null;
    });

    const hasValid = active.length > 0;
    _toggleEmpty("forecastCompareEmpty", !hasValid, _t("forecast_unavailable"));
    if (!hasValid) {
      if (instances.forecast) {
        instances.forecast.data.datasets = [];
        instances.forecast.update("none");
      }
      return;
    }

    const canvas = document.getElementById("forecastCompareChart");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    const labels = [_t("forecast_chart_now"), _t("forecast_chart_plus3h")];
    let datasets;

    if (stations.length === 1) {
      const st = active[0];
      const rec = stationReadingsMap[st.id];
      const curHi = Number(rec.heat_index_c);
      const predHi = Number(rec.predicted_heat_index_c);
      const curMeta = classifyHeatIndex(curHi);
      const predMeta = classifyHeatIndex(predHi);

      datasets = [
        {
          label: `${st.id} — ${getStationName(st.id)}`,
          data: [curHi, predHi],
          backgroundColor: [curMeta.color, predMeta.color],
          borderRadius: 10,
          barThickness: 64,
          maxBarThickness: 88,
        },
      ];
    } else {
      datasets = active.map((st) => {
        const rec = stationReadingsMap[st.id];
        return {
          label: `${st.id} — ${getStationName(st.id)}`,
          data: [Number(rec.heat_index_c), Number(rec.predicted_heat_index_c)],
          backgroundColor: st.chartColor,
          borderRadius: 10,
          maxBarThickness: 64,
        };
      });
    }

    const options = {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: true,
          position: "top",
          align: "end",
          labels: {
            usePointStyle: true,
            pointStyle: "rectRounded",
            boxWidth: 10,
            boxHeight: 10,
            color: "#334155",
            font: { ...commonFont, size: 12, weight: "600" },
          },
        },
        tooltip: {
          backgroundColor: "#0b192c",
          titleColor: "#38bdf8",
          bodyColor: "#ffffff",
          borderColor: "rgba(56, 189, 248, 0.35)",
          borderWidth: 1,
          padding: 11,
          cornerRadius: 8,
          callbacks: {
            label(item) {
              const val = Number(item.raw);
              const rm = classifyHeatIndex(val);
              return `${item.dataset.label}: ${val.toFixed(1)} °C (${rm.label})`;
            },
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: {
            color: "#0f172a",
            font: { ...commonFont, size: 12.5, weight: "700" },
          },
        },
        y: {
          beginAtZero: true,
          suggestedMax: 54,
          grid: { color: "#e2e8f0" },
          title: {
            display: true,
            text: `${_t("heat_index")} (°C)`,
            color: "#64748b",
            font: { ...commonFont, size: 11, weight: "600" },
          },
          ticks: {
            color: "#64748b",
            callback: (v) => `${v}°C`,
          },
        },
      },
    };

    if (instances.forecast) {
      const chart = instances.forecast;
      chart.data.labels = labels;
      chart.data.datasets = datasets;
      chart.options = options;
      chart.update();
      return;
    }

    instances.forecast = new Chart(ctx, {
      type: "bar",
      data: { labels, datasets },
      options,
    });
  }

  function resizeAll() {
    Object.values(instances).forEach((chart) => {
      if (chart && typeof chart.resize === "function") {
        chart.resize();
      }
    });
  }

  return {
    updateOverviewCharts,
    updateHistoricalCharts,
    updateForecastChart,
    resizeAll,
  };
})();
