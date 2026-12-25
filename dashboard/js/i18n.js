/* ============================================================================
   HEATSHIELD AI — Bilingual Translation Module (English / Nepali)
   ============================================================================
   - English ("en") is the default language.
   - Selected language persists in localStorage under "heatshield_lang".
   - Technical IDs (HS-01, HS-02), API endpoints, and JSON field names remain
     unchanged across both languages.
   ============================================================================ */

const HeatShieldI18n = (() => {
  const STORAGE_KEY = "heatshield_lang";
  const SUPPORTED_LANGS = ["en", "ne"];

  const DICTIONARY = {
    en: {
      // Brand & General
      brand_title: "HEATSHIELD AI",
      brand_subtitle: "Nepalgunj Heat Monitoring",
      page_title: "HEATSHIELD AI — Two-Station Heat Monitoring Dashboard",
      location_nepalgunj: "Nepalgunj, Nepal",
      location_banke: "Nepalgunj, Banke, Nepal",
      dashboard: "Dashboard",
      refresh: "Refresh",
      refresh_data: "Refresh Data",
      retry_now: "Retry Now",
      loading: "Loading...",
      waiting: "Waiting...",
      pending: "Pending",
      unavailable: "Unavailable",
      baseline: "Baseline",
      stable: "Stable",
      active: "Active",
      live_label: "Live",
      simulated_badge: "Simulated Data",
      real_sensor_badge: "Real Sensor Data",
      simulated_location: "Simulated Location",
      simulated_location_notice: "Station locations are simulated placeholder coordinates around Nepalgunj until actual installation coordinates are provided.",
      language_label: "Language",
      all_stations: "All Stations",
      station_selector_label: "Station View",
      current_time_label: "Local Time",
      last_updated: "Last Updated",
      seconds_ago: "s ago",
      never_received: "No reading yet",
      no_data_yet: "No data available yet.",
      open_menu: "Open navigation menu",
      close_menu: "Close navigation menu",

      // Sidebar Navigation
      nav_group_monitoring: "Monitoring",
      nav_group_insights: "Insights",
      nav_group_system: "System",
      nav_overview: "Overview",
      nav_live: "Live Monitoring",
      nav_forecast: "Heat Forecast",
      nav_analytics: "Historical Data",
      nav_map: "Station Map",
      nav_about: "About HeatShield AI",
      sidebar_stations_label: "Monitoring Stations",
      sidebar_poll_meta: "Poll: 5s · Timeout: 30s",

      // Station Names
      station_hs01_name: "Monitoring Station 01",
      station_hs02_name: "Monitoring Station 02",
      station_hs01_area: "Nepalgunj Area A (Simulated)",
      station_hs02_area: "Nepalgunj Area B (Simulated)",

      // Connectivity & Statuses
      station_online: "Station Online",
      station_offline: "Station Offline",
      online_short: "ONLINE",
      offline_short: "OFFLINE",
      awaiting_short: "WAITING",
      status_summary_both_online: "2/2 Stations Online",
      status_summary_one_online: "1/2 Stations Online",
      status_summary_none_online: "0/2 Stations Online",
      offline_banner_title: "Station Offline — Connection Lost",
      offline_banner_single: "No new sensor reading received from {station} within the last 30 seconds. Automatic reconnection is active.",
      offline_banner_both: "No new sensor readings received from HS-01 or HS-02 within the last 30 seconds. Automatic reconnection is active.",
      api_error_title: "Backend Connection Issue",
      api_error_detail: "Unable to reach {url}: {error}. Retrying automatically every 5 seconds.",
      api_no_station_data: "Connected to backend, but no valid readings are currently available for {station}.",

      // Demo Controls (Simulated Mode)
      demo_mode: "DEMO MODE",
      demo_desc: "Preview the four heat-risk levels, out-of-range warning, or per-station offline alerts:",
      demo_auto: "Auto Cycle",
      demo_out_of_range: "52°C+ Warning",
      demo_hs01_offline: "HS-01 Offline",
      demo_hs02_offline: "HS-02 Offline",
      demo_resume_hs01: "Resume HS-01",
      demo_resume_hs02: "Resume HS-02",

      // Metrics
      temperature: "Temperature",
      humidity: "Humidity",
      heat_index: "Heat Index",
      feels_like: "Feels Like Temperature",
      feels_like_desc: "How hot the air feels to your body when heat and humidity combine.",
      risk_level: "Risk Level",
      temp_ambient_desc: "Ambient air temperature",
      humidity_relative_desc: "Relative air moisture",
      predicted_hi_short: "+3h Forecast",
      predicted_hi_full: "Predicted Heat Index (+3h)",

      // Exact Four Risk Categories
      risk_normal: "Normal",
      risk_caution: "Caution",
      risk_extreme_caution: "Extreme Caution",
      risk_danger: "Danger",
      range_normal: "Below 27°C",
      range_caution: "27°C to below 32°C",
      range_extreme_caution: "32°C to below 39°C",
      range_danger: "39°C to below 52°C",
      range_out_of_range: "52°C and above",

      color_green: "Green",
      color_yellow: "Yellow",
      color_orange: "Orange",
      color_red: "Red",

      // Out-of-Range Warning (NOT a 5th risk category)
      out_of_range_title: "Heat Index Outside Supported Range",
      out_of_range_headline: "Reported heat index is 52°C or above, outside the four supported risk categories.",
      out_of_range_advisory: "This reading exceeds the dashboard's supported range (below 52°C). Verify the sensor reading immediately and follow local emergency heat guidance.",
      out_of_range_badge: "Data Range Warning",
      out_of_range_tips: [
        "Verify sensor wiring and calibration to confirm the reading.",
        "Avoid outdoor exposure until conditions are verified.",
        "Seek immediate cool shelter and medical guidance if feeling unwell.",
      ],

      // Unavailable Risk State
      risk_unavailable: "Pending Data",
      risk_unavailable_headline: "Waiting for a valid heat index reading from this station.",
      risk_unavailable_advisory: "Safety guidance will appear once a valid heat index value is received.",

      // Risk Headlines & Simple Safety Guidance
      normal_headline: "Conditions are currently within the normal range.",
      normal_advisory: "Conditions are currently within the normal range. Continue normal activities and drink enough water.",
      normal_tips: [
        "Continue normal daily activities comfortably.",
        "Drink enough water throughout the day.",
        "Keep rooms ventilated as temperatures change.",
      ],

      caution_headline: "Heat may cause discomfort during prolonged outdoor activity.",
      caution_advisory: "Heat may cause discomfort during prolonged outdoor activity. Stay hydrated and take breaks in the shade.",
      caution_tips: [
        "Stay hydrated and carry drinking water outdoors.",
        "Take short breaks in the shade when active outside.",
        "Wear light, breathable clothing.",
      ],

      extreme_caution_headline: "Heat exhaustion may become a concern.",
      extreme_caution_advisory: "Heat exhaustion may become a concern. Reduce strenuous outdoor activity and stay in cool or shaded areas.",
      extreme_caution_tips: [
        "Reduce strenuous outdoor work during peak afternoon heat.",
        "Stay in cool or shaded areas and drink water frequently.",
        "Check on children, older adults, and outdoor workers.",
      ],

      danger_headline: "Serious heat-related illness may occur.",
      danger_advisory: "Serious heat-related illness may occur. Avoid prolonged outdoor exposure and seek a cooler environment.",
      danger_tips: [
        "Avoid prolonged outdoor exposure and direct sunlight.",
        "Seek a cooler indoor or shaded environment right away.",
        "Watch for dizziness, nausea, heavy sweating, or confusion.",
      ],

      // Overview Section
      overview_heading: "Overview",
      overview_desc: "Real-time hyperlocal conditions for HS-01 and HS-02 in Nepalgunj, Nepal.",
      current_heat_alert: "Current Heat Alert",
      highest_active_risk: "Highest Active Reading",
      station_cards_heading: "Monitoring Stations",
      station_cards_note: "Independent real-time status and sensor readings for both stations.",
      comparison_heading: "HS-01 vs HS-02 Comparison",
      comparison_desc: "Side-by-side trend comparison of temperature, humidity, and heat index.",
      chart_temp_title: "Temperature Comparison",
      chart_temp_subtitle: "Recent ambient temperature (°C)",
      chart_hum_title: "Humidity Comparison",
      chart_hum_subtitle: "Relative humidity (%)",
      chart_hi_title: "Heat Index Comparison",
      chart_hi_subtitle: "Feels-like apparent temperature (°C)",
      chart_missing_data: "No valid readings available yet for the selected station.",
      safety_guide_heading: "Simple Heat-Safety Guide",
      safety_guide_desc: "Easy-to-understand guidance for the four supported heat-risk categories.",
      overview_forecast_eyebrow: "ML Prediction Snapshot",
      overview_forecast_title: "3-Hour Heat Forecast",
      open_forecast: "Open Forecast",
      forecast_disclaimer_short: "Forecast values are machine-learning estimates (+3 hours) based on current patterns and should be used as early-warning guidance.",
      station_health_title: "Station Connectivity",
      station_health_subtitle: "Independent 30-second offline detection per station",
      seconds_since_packet: "Last packet",
      endpoint_label: "Endpoint",
      focus_station: "View Details",

      // Live Monitoring Section
      live_heading: "Live Monitoring",
      live_desc: "Auto-polling telemetry every 5 seconds via GET /api/readings/latest.",
      next_fetch_in: "Next update in",
      fetch_latest_now: "Fetch Latest Now",
      field_station_id: "station_id",
      field_temp: "temperature_c",
      field_hum: "humidity_pct",
      field_hi: "heat_index_c",
      field_risk: "risk",
      field_pred_hi: "predicted_heat_index_c",
      field_timestamp: "timestamp",
      label_station_id: "Station ID",
      label_last_updated_time: "Last Updated Time",
      label_connection_status: "Status",
      live_log_title: "Recent Live Readings Log",
      live_log_subtitle: "Incoming packets received during this session",
      live_payload_title: "Latest API Payload",
      live_payload_subtitle: "Raw JSON payload preserved directly",
      live_payload_note: "HeatShield AI displays backend-provided sensor fields without altering real readings.",
      readings_count_suffix: "readings",
      reading_count_suffix: "reading",
      waiting_packets: "Waiting for incoming sensor packets...",

      // Forecast Section
      forecast_heading: "Heat Forecast (3 Hours Ahead)",
      forecast_desc: "Machine-learning estimate derived from predicted_heat_index_c.",
      ml_estimate_badge: "ML Estimate Only",
      current_heat_index: "Current Heat Index",
      predicted_heat_index_3h: "Predicted Heat Index (+3h)",
      forecast_target_time: "Target Time",
      predicted_risk: "Predicted Risk",
      expected_change: "Expected Change",
      forecast_rising: "Rising heat stress expected in 3 hours",
      forecast_cooling: "Cooling trend expected in 3 hours",
      forecast_steady: "Steady heat index expected in 3 hours",
      forecast_unavailable: "Prediction unavailable for this station",
      forecast_chart_title: "Current vs. 3-Hour Forecast",
      forecast_chart_subtitle: "Direct comparison of current and predicted heat index (°C)",
      forecast_chart_now: "Current",
      forecast_chart_plus3h: "+3 Hours",
      advisory_title: "Forecast Advisory",
      advisory_subtitle: "Practical guidance for the predicted heat level",
      advisory_pending_title: "Forecast Pending",
      advisory_pending_text: "Prediction guidance will appear once a reading containing predicted_heat_index_c arrives.",
      ml_disclaimer_title: "Machine-Learning Estimate Disclaimer",
      ml_disclaimer_text: "This forecast represents a 3-hour ahead estimate (predicted_heat_index_c). Actual local conditions can vary with wind, cloud cover, and sudden weather shifts. Real ML predictions are never fabricated when unavailable.",

      // Historical Analytics Section
      analytics_heading: "Historical Data",
      analytics_desc: "Recorded sensor history from GET /api/readings?limit=50.",
      reload_history: "Reload History (50)",
      stat_records: "Records Loaded",
      stat_avg_temp: "Avg Temperature",
      stat_peak_temp: "Peak Temperature",
      stat_avg_hum: "Avg Humidity",
      stat_peak_hi: "Peak Heat Index",
      hist_hi_title: "Heat Index Over Time (°C)",
      hist_hi_subtitle: "Colors match the four supported heat-risk categories",
      hist_temp_title: "Temperature Over Time (°C)",
      hist_temp_subtitle: "Historical ambient temperature trend",
      hist_hum_title: "Humidity Over Time (%)",
      hist_hum_subtitle: "Historical relative humidity trend",
      hist_table_title: "Historical Readings Table",
      hist_table_subtitle: "Most recent readings ordered newest first",
      col_time: "Time",
      col_timestamp: "Timestamp",
      col_station: "Station",
      col_temp: "Temp (°C)",
      col_hum: "Humidity (%)",
      col_hi: "Heat Index (°C)",
      col_risk: "Risk Level",
      col_pred: "+3h Pred. (°C)",
      hist_empty: "No historical readings available for the selected station.",
      hist_loading: "Loading historical readings...",

      // Map Section
      map_heading: "Station Map",
      map_desc: "Interactive Leaflet.js & OpenStreetMap view of Nepalgunj monitoring stations.",
      fit_both_stations: "Show Both Stations",
      map_tile_notice: "OpenStreetMap tiles could not load (check internet connection). Station markers, coordinates, and popups remain active.",
      map_legend_title: "Marker Colors",
      map_offline_legend: "Offline",
      map_oor_legend: "52°C+ Warning",
      map_directory_title: "Monitoring Stations",
      map_directory_subtitle: "Click a station to focus the map",
      map_coords_label: "Coordinates",
      map_coords_note_title: "About Station Coordinates",
      map_coords_note_body: "Marker positions currently use simulated placeholder coordinates around Nepalgunj. To update actual installation locations later, edit STATIONS_CONFIG in dashboard/js/api.js.",

      // About Section
      about_heading: "About HeatShield AI",
      about_desc: "An IoT-Based Hyperlocal Heat Risk Monitoring and Prediction System Using Artificial Intelligence.",
      about_eyebrow: "University Research & Capstone Project",
      about_hero_title: "Two-Station Hyperlocal Heat Monitoring for Nepalgunj",
      about_hero_lead: "HeatShield AI combines IoT microclimate sensing from HS-01 and HS-02, four-tier heat-index risk classification, bilingual English/Nepali accessibility, and machine-learning forecasting to deliver clear heat-safety alerts for Nepalgunj, Nepal.",
      arch_title: "System Architecture Pipeline",
      arch_subtitle: "End-to-end data flow from field stations to the bilingual web dashboard",
      arch_1_title: "IoT Sensor Nodes (HS-01 & HS-02)",
      arch_1_desc: "Independently measure ambient temperature (°C) and relative humidity (%) at two sites.",
      arch_2_title: "FastAPI Backend",
      arch_2_desc: "Ingests telemetry, stores history, and serves REST endpoints with station_id identification.",
      arch_3_title: "AI Prediction Engine",
      arch_3_desc: "Provides a 3-hour ahead heat index estimate (predicted_heat_index_c) when available.",
      arch_4_title: "Bilingual Web Dashboard",
      arch_4_desc: "Polls every 5s, tracks 30s offline timeouts per station, plots comparisons, and maps both nodes.",
      thresholds_title: "Heat Risk Classification Thresholds",
      thresholds_subtitle: "Exactly four risk categories based on heat_index_c",
      col_range: "Heat Index Range",
      col_color: "Color",
      oor_table_note: "Note: Readings of 52°C or above trigger a separate Data Range Warning (\"Heat Index Outside Supported Range\") and are not assigned a risk category.",
      api_title: "Backend API Integration",
      api_subtitle: "Configured in dashboard/js/api.js",
      api_switch_note: "To connect to your live FastAPI backend, open dashboard/js/api.js and set:",
      tech_stack_title: "Technology Stack",

      // Footer
      footer_brand: "HEATSHIELD AI — Nepalgunj Two-Station Heat Monitoring System",
      footer_mode_sim: "Mode: Simulated Data (USE_MOCK_DATA = true)",
      footer_mode_live: "Mode: Real Sensor Data ({url})",
    },

    ne: {
      // Brand & General
      brand_title: "HEATSHIELD AI",
      brand_subtitle: "नेपालगञ्ज ताप निगरानी प्रणाली",
      page_title: "HEATSHIELD AI — दुई-स्टेशन ताप निगरानी ड्यासबोर्ड",
      location_nepalgunj: "नेपालगञ्ज, नेपाल",
      location_banke: "नेपालगञ्ज, बाँके, नेपाल",
      dashboard: "मुख्य पृष्ठ",
      refresh: "रिफ्रेस गर्नुहोस्",
      refresh_data: "रिफ्रेस गर्नुहोस्",
      retry_now: "पुनः प्रयास गर्नुहोस्",
      loading: "लोड हुँदैछ...",
      waiting: "प्रतीक्षामा...",
      pending: "बाँकी छ",
      unavailable: "उपलब्ध छैन",
      baseline: "आधारभूत",
      stable: "स्थिर",
      active: "सक्रिय",
      live_label: "प्रत्यक्ष",
      simulated_badge: "सिमुलेटेड तथ्याङ्क",
      real_sensor_badge: "वास्तविक सेन्सर तथ्याङ्क",
      simulated_location: "सिमुलेटेड स्थान",
      simulated_location_notice: "वास्तविक जडान निर्देशांक उपलब्ध नभएसम्म स्टेशनका स्थानहरू नेपालगञ्ज आसपासका सिमुलेटेड स्थान हुन्।",
      language_label: "भाषा",
      all_stations: "सबै स्टेशन",
      station_selector_label: "स्टेशन छनोट",
      current_time_label: "स्थानीय समय",
      last_updated: "पछिल्लो अपडेट",
      seconds_ago: " से. अघि",
      never_received: "अहिलेसम्म तथ्याङ्क आएको छैन",
      no_data_yet: "अहिलेसम्म तथ्याङ्क उपलब्ध छैन।",
      open_menu: "नेभिगेसन मेनु खोल्नुहोस्",
      close_menu: "नेभिगेसन मेनु बन्द गर्नुहोस्",

      // Sidebar Navigation
      nav_group_monitoring: "निगरानी",
      nav_group_insights: "विश्लेषण",
      nav_group_system: "प्रणाली",
      nav_overview: "अवलोकन",
      nav_live: "प्रत्यक्ष निगरानी",
      nav_forecast: "पूर्वानुमान",
      nav_analytics: "विगतको तथ्याङ्क",
      nav_map: "स्टेशन नक्सा",
      nav_about: "HeatShield AI बारे",
      sidebar_stations_label: "निगरानी स्टेशनहरू",
      sidebar_poll_meta: "अपडेट: ५ से. · टाइमआउट: ३० से.",

      // Station Names
      station_hs01_name: "निगरानी स्टेशन ०१",
      station_hs02_name: "निगरानी स्टेशन ०२",
      station_hs01_area: "नेपालगञ्ज क्षेत्र क (सिमुलेटेड)",
      station_hs02_area: "नेपालगञ्ज क्षेत्र ख (सिमुलेटेड)",

      // Connectivity & Statuses
      station_online: "स्टेशन सञ्चालनमा छ",
      station_offline: "स्टेशन अफलाइन छ",
      online_short: "सञ्चालनमा",
      offline_short: "अफलाइन",
      awaiting_short: "प्रतीक्षामा",
      status_summary_both_online: "२/२ स्टेशन सञ्चालनमा",
      status_summary_one_online: "१/२ स्टेशन सञ्चालनमा",
      status_summary_none_online: "०/२ स्टेशन सञ्चालनमा",
      offline_banner_title: "स्टेशन अफलाइन छ — जडान टुट्यो",
      offline_banner_single: "पछिल्लो ३० सेकेन्डमा स्टेशन {station} बाट नयाँ सेन्सर तथ्याङ्क प्राप्त भएको छैन। प्रणालीले स्वतः पुनः जडान प्रयास गरिरहेको छ।",
      offline_banner_both: "पछिल्लो ३० सेकेन्डमा HS-01 र HS-02 दुवैबाट नयाँ सेन्सर तथ्याङ्क प्राप्त भएको छैन। प्रणालीले स्वतः पुनः जडान प्रयास गरिरहेको छ।",
      api_error_title: "ब्याकएन्ड जडान समस्या",
      api_error_detail: "{url} मा जडान हुन सकेन: {error}। प्रत्येक ५ सेकेन्डमा पुनः प्रयास हुँदैछ।",
      api_no_station_data: "ब्याकएन्डमा जडान भयो, तर स्टेशन {station} का लागि वैध तथ्याङ्क उपलब्ध छैन।",

      // Demo Controls (Simulated Mode)
      demo_mode: "डेमो मोड",
      demo_desc: "चार जोखिम स्तर, सीमाबाहिरको चेतावनी वा अलग-अलग स्टेशन अफलाइन परीक्षण गर्नुहोस्:",
      demo_auto: "स्वतः परिवर्तन",
      demo_out_of_range: "५२°C+ चेतावनी",
      demo_hs01_offline: "HS-01 अफलाइन",
      demo_hs02_offline: "HS-02 अफलाइन",
      demo_resume_hs01: "HS-01 सुरु",
      demo_resume_hs02: "HS-02 सुरु",

      // Metrics
      temperature: "तापक्रम",
      humidity: "आर्द्रता",
      heat_index: "ताप सूचकांक",
      feels_like: "महसुस हुने तापक्रम",
      feels_like_desc: "तातोपन र आर्द्रता मिलेर शरीरलाई कति तातो महसुस हुन्छ भन्ने मापन।",
      risk_level: "जोखिम स्तर",
      temp_ambient_desc: "हावाको सामान्य तापक्रम",
      humidity_relative_desc: "हावामा रहेको ओसिलोपन",
      predicted_hi_short: "+३ घण्टा पूर्वानुमान",
      predicted_hi_full: "पूर्वानुमानित ताप सूचकांक (+३ घण्टा)",

      // Exact Four Risk Categories
      risk_normal: "सामान्य",
      risk_caution: "सावधानी",
      risk_extreme_caution: "उच्च सावधानी",
      risk_danger: "खतरा",
      range_normal: "२७°C भन्दा कम",
      range_caution: "२७°C देखि ३२°C भन्दा कम",
      range_extreme_caution: "३२°C देखि ३९°C भन्दा कम",
      range_danger: "३९°C देखि ५२°C भन्दा कम",
      range_out_of_range: "५२°C र सोभन्दा माथि",

      color_green: "हरियो",
      color_yellow: "पहेँलो",
      color_orange: "सुन्तला",
      color_red: "रातो",

      // Out-of-Range Warning (NOT a 5th risk category)
      out_of_range_title: "ताप सूचकांक समर्थित सीमाभन्दा बाहिर छ",
      out_of_range_headline: "प्राप्त ताप सूचकांक ५२°C वा सोभन्दा माथि छ, जुन समर्थित चार जोखिम श्रेणीभन्दा बाहिर पर्छ।",
      out_of_range_advisory: "यो मान ड्यासबोर्डको समर्थित सीमा (५२°C भन्दा कम) भन्दा बाहिर छ। सेन्सर जाँच गर्नुहोस् र स्थानीय गर्मी सुरक्षा निर्देशन पालना गर्नुहोस्।",
      out_of_range_badge: "सीमा चेतावनी",
      out_of_range_tips: [
        "सेन्सरको जडान र मान सही छ कि छैन तुरुन्त जाँच गर्नुहोस्।",
        "अवस्था स्पष्ट नभएसम्म घाममा बाहिर ननिस्कनुहोस्।",
        "असहज महसुस भएमा तुरुन्त चिसो स्थानमा जानुहोस् र स्वास्थ्यकर्मीसँग सल्लाह लिनुहोस्।",
      ],

      // Unavailable Risk State
      risk_unavailable: "तथ्याङ्क प्रतीक्षामा",
      risk_unavailable_headline: "यस स्टेशनबाट वैध ताप सूचकांक प्राप्त हुने प्रतीक्षामा छ।",
      risk_unavailable_advisory: "वैध ताप सूचकांक आएपछि सुरक्षा सुझाव यहाँ देखिनेछ।",

      // Risk Headlines & Simple Safety Guidance (Natural Nepali)
      normal_headline: "अहिलेको मौसम सामान्य अवस्थाभित्र छ।",
      normal_advisory: "अहिलेको मौसम सामान्य छ। नियमित कामकाज जारी राख्नुहोस् र पर्याप्त पानी पिउनुहोस्।",
      normal_tips: [
        "नियमित दैनिक कामकाज सहज रूपमा गर्नुहोस्।",
        "दिनभरि पर्याप्त सफा पानी पिउनुहोस्।",
        "कोठामा हावा ओहोरदोहोर हुने व्यवस्था राख्नुहोस्।",
      ],

      caution_headline: "लामो समय बाहिर काम गर्दा गर्मीले असहज हुन सक्छ।",
      caution_advisory: "लामो समय बाहिर रहँदा गर्मीले थकान वा असहज हुन सक्छ। पर्याप्त पानी पिउनुहोस् र छायामा आराम गर्नुहोस्।",
      caution_tips: [
        "बाहिर निस्कँदा साथमा पिउने पानी बोक्नुहोस्।",
        "बाहिर काम गर्दा बीचबीचमा छायामा आराम गर्नुहोस्।",
        "हल्का र हावा छिर्ने सुती कपडा लगाउनुहोस्।",
      ],

      extreme_caution_headline: "गर्मीले थकान वा कमजोरी हुने जोखिम हुन सक्छ।",
      extreme_caution_advisory: "गर्मीका कारण थकान वा स्वास्थ्य समस्या हुन सक्छ। बाहिरको भारी काम घटाउनुहोस् र चिसो वा छायायुक्त स्थानमा बस्नुहोस्।",
      extreme_caution_tips: [
        "दिउँसोको चर्को घाममा भारी बाहिरी काम नगर्नुहोस्।",
        "चिसो वा छायायुक्त स्थानमा बस्नुहोस् र बारम्बार पानी पिउनुहोस्।",
        "बालबालिका, ज्येष्ठ नागरिक र बाहिर काम गर्नेहरूको ख्याल राख्नुहोस्।",
      ],

      danger_headline: "गर्मीका कारण गम्भीर स्वास्थ्य समस्या हुन सक्छ।",
      danger_advisory: "गर्मीले गम्भीर स्वास्थ्य समस्या निम्त्याउन सक्छ। लामो समय बाहिर नबस्नुहोस् र चिसो वातावरणमा बस्नुहोस्।",
      danger_tips: [
        "लामो समय घाम वा बाहिरी गर्मीमा नबस्नुहोस्।",
        "तुरुन्त चिसो कोठा वा छायायुक्त वातावरणमा जानुहोस्।",
        "रिँगटा लाग्ने, वाकवाकी हुने, धेरै पसिना आउने वा असहज हुने लक्षणमा ध्यान दिनुहोस्।",
      ],

      // Overview Section
      overview_heading: "अवलोकन",
      overview_desc: "नेपालगञ्ज, नेपालस्थित HS-01 र HS-02 स्टेशनहरूको प्रत्यक्ष वातावरणीय अवस्था।",
      current_heat_alert: "हालको गर्मी चेतावनी",
      highest_active_risk: "उच्चतम सक्रिय मापन",
      station_cards_heading: "निगरानी स्टेशनहरू",
      station_cards_note: "दुवै स्टेशनका लागि अलग-अलग प्रत्यक्ष अवस्था र सेन्सर तथ्याङ्क।",
      comparison_heading: "HS-01 र HS-02 तुलना",
      comparison_desc: "तापक्रम, आर्द्रता र ताप सूचकांकको प्रत्यक्ष तुलनात्मक चार्ट।",
      chart_temp_title: "तापक्रम तुलना",
      chart_temp_subtitle: "हालको वातावरणीय तापक्रम (°C)",
      chart_hum_title: "आर्द्रता तुलना",
      chart_hum_subtitle: "सापेक्ष आर्द्रता (%)",
      chart_hi_title: "ताप सूचकांक तुलना",
      chart_hi_subtitle: "महसुस हुने तापक्रम (°C)",
      chart_missing_data: "छानिएको स्टेशनका लागि अहिलेसम्म वैध तथ्याङ्क उपलब्ध छैन।",
      safety_guide_heading: "सरल गर्मी सुरक्षा जानकारी",
      safety_guide_desc: "चार जोखिम स्तरका लागि सामान्य भाषामा सुरक्षा सुझावहरू।",
      overview_forecast_eyebrow: "AI पूर्वानुमान झलक",
      overview_forecast_title: "३ घण्टापछिको ताप पूर्वानुमान",
      open_forecast: "पूर्वानुमान हेर्नुहोस्",
      forecast_disclaimer_short: "पूर्वानुमान मानहरू हालको तथ्याङ्कका आधारमा मेसिन लर्निङबाट निकालिएका अनुमान हुन्। यिनलाई पूर्वचेतावनी मार्गदर्शिकाका रूपमा प्रयोग गर्नुहोस्।",
      station_health_title: "स्टेशन जडान अवस्था",
      station_health_subtitle: "प्रत्येक स्टेशनका लागि अलग ३०-सेकेन्ड अफलाइन निगरानी",
      seconds_since_packet: "पछिल्लो तथ्याङ्क",
      endpoint_label: "एन्डपोइन्ट",
      focus_station: "विवरण हेर्नुहोस्",

      // Live Monitoring Section
      live_heading: "प्रत्यक्ष निगरानी",
      live_desc: "GET /api/readings/latest मार्फत प्रत्येक ५ सेकेन्डमा स्वतः अपडेट हुन्छ।",
      next_fetch_in: "अर्को अपडेट",
      fetch_latest_now: "अहिले तथ्याङ्क तान्नुहोस्",
      field_station_id: "station_id",
      field_temp: "temperature_c",
      field_hum: "humidity_pct",
      field_hi: "heat_index_c",
      field_risk: "risk",
      field_pred_hi: "predicted_heat_index_c",
      field_timestamp: "timestamp",
      label_station_id: "स्टेशन आईडी",
      label_last_updated_time: "पछिल्लो अपडेट समय",
      label_connection_status: "अवस्था",
      live_log_title: "भर्खरै प्राप्त प्रत्यक्ष तथ्याङ्क",
      live_log_subtitle: "यस सत्रमा प्राप्त भएका पछिल्ला सेन्सर प्याकेटहरू",
      live_payload_title: "पछिल्लो API JSON तथ्याङ्क",
      live_payload_subtitle: "प्राप्त कच्चा JSON संरचना",
      live_payload_note: "HeatShield AI ले ब्याकएन्डबाट आएको वास्तविक सेन्सर तथ्याङ्कलाई बिना परिवर्तन देखाउँछ।",
      readings_count_suffix: "वटा मापन",
      reading_count_suffix: "वटा मापन",
      waiting_packets: "सेन्सर तथ्याङ्क आउने प्रतीक्षामा...",

      // Forecast Section
      forecast_heading: "ताप पूर्वानुमान (३ घण्टा अगाडि)",
      forecast_desc: "predicted_heat_index_c बाट प्राप्त मेसिन लर्निङ अनुमान।",
      ml_estimate_badge: "AI अनुमान मात्र",
      current_heat_index: "हालको ताप सूचकांक",
      predicted_heat_index_3h: "पूर्वानुमानित ताप सूचकांक (+३ घण्टा)",
      forecast_target_time: "अनुमानित समय",
      predicted_risk: "पूर्वानुमानित जोखिम",
      expected_change: "अनुमानित परिवर्तन",
      forecast_rising: "आगामी ३ घण्टामा गर्मी बढ्ने अनुमान छ",
      forecast_cooling: "आगामी ३ घण्टामा गर्मी घट्ने अनुमान छ",
      forecast_steady: "आगामी ३ घण्टामा ताप सूचकांक स्थिर रहने अनुमान छ",
      forecast_unavailable: "यस स्टेशनका लागि पूर्वानुमान उपलब्ध छैन",
      forecast_chart_title: "हालको र ३ घण्टापछिको तुलना",
      forecast_chart_subtitle: "हालको र पूर्वानुमानित ताप सूचकांक (°C)",
      forecast_chart_now: "हाल",
      forecast_chart_plus3h: "+३ घण्टा",
      advisory_title: "पूर्वानुमान सल्लाह",
      advisory_subtitle: "पूर्वानुमानित गर्मी स्तरका लागि उपयोगी सुझाव",
      advisory_pending_title: "पूर्वानुमान प्रतीक्षामा",
      advisory_pending_text: "predicted_heat_index_c सहितको तथ्याङ्क प्राप्त भएपछि सुरक्षा सुझाव यहाँ देखिनेछ।",
      ml_disclaimer_title: "मेसिन लर्निङ अनुमान सम्बन्धी जानकारी",
      ml_disclaimer_text: "यो ३ घण्टापछिको अनुमानित ताप सूचकांक (predicted_heat_index_c) हो। हावा, बादल र अचानक मौसम परिवर्तनले वास्तविक अवस्था फरक पर्न सक्छ। उपलब्ध नभएको खण्डमा कृत्रिम पूर्वानुमान बनाइँदैन।",

      // Historical Analytics Section
      analytics_heading: "विगतको तथ्याङ्क",
      analytics_desc: "GET /api/readings?limit=50 बाट प्राप्त अघिल्ला मापनहरू।",
      reload_history: "इतिहास पुन: लोड (५०)",
      stat_records: "लोड भएका रेकर्ड",
      stat_avg_temp: "औसत तापक्रम",
      stat_peak_temp: "अधिकतम तापक्रम",
      stat_avg_hum: "औसत आर्द्रता",
      stat_peak_hi: "अधिकतम ताप सूचकांक",
      hist_hi_title: "समयअनुसार ताप सूचकांक (°C)",
      hist_hi_subtitle: "रङहरूले समर्थित चार जोखिम स्तर देखाउँछन्",
      hist_temp_title: "समयअनुसार तापक्रम (°C)",
      hist_temp_subtitle: "विगतको वातावरणीय तापक्रम प्रवृत्ति",
      hist_hum_title: "समयअनुसार आर्द्रता (%)",
      hist_hum_subtitle: "विगतको सापेक्ष आर्द्रता प्रवृत्ति",
      hist_table_title: "विगतको तथ्याङ्क तालिका",
      hist_table_subtitle: "नयाँ तथ्याङ्क पहिले देखाइएको छ",
      col_time: "समय",
      col_timestamp: "मिति र समय",
      col_station: "स्टेशन",
      col_temp: "तापक्रम (°C)",
      col_hum: "आर्द्रता (%)",
      col_hi: "ताप सूचकांक (°C)",
      col_risk: "जोखिम स्तर",
      col_pred: "+३ घ. पूर्वानुमान",
      hist_empty: "छानिएको स्टेशनका लागि विगतको तथ्याङ्क उपलब्ध छैन।",
      hist_loading: "विगतको तथ्याङ्क लोड हुँदैछ...",

      // Map Section
      map_heading: "स्टेशन नक्सा",
      map_desc: "Leaflet.js र OpenStreetMap मा नेपालगञ्जका निगरानी स्टेशनहरूको नक्सा।",
      fit_both_stations: "दुवै स्टेशन देखाउनुहोस्",
      map_tile_notice: "OpenStreetMap नक्सा लोड हुन सकेन (इन्टरनेट जडान जाँच गर्नुहोस्)। स्टेशन चिह्न र विवरण सक्रिय छन्।",
      map_legend_title: "चिह्नका रङहरू",
      map_offline_legend: "अफलाइन",
      map_oor_legend: "५२°C+ चेतावनी",
      map_directory_title: "निगरानी स्टेशनहरू",
      map_directory_subtitle: "नक्सामा हेर्न स्टेशनमा क्लिक गर्नुहोस्",
      map_coords_label: "निर्देशांक",
      map_coords_note_title: "स्टेशन स्थान सम्बन्धी सूचना",
      map_coords_note_body: "अहिले नक्सामा नेपालगञ्ज आसपासका सिमुलेटेड स्थान देखाइएका छन्। वास्तविक स्थान राख्न dashboard/js/api.js मा रहेको STATIONS_CONFIG अद्यावधिक गर्नुहोस्।",

      // About Section
      about_heading: "HeatShield AI बारे",
      about_desc: "कृत्रिम बुद्धिमत्ता र IoT मा आधारित ताप जोखिम निगरानी र पूर्वानुमान प्रणाली।",
      about_eyebrow: "विश्वविद्यालय अनुसन्धान परियोजना",
      about_hero_title: "नेपालगञ्जका लागि दुई-स्टेशन ताप निगरानी प्रणाली",
      about_hero_lead: "HeatShield AI ले HS-01 र HS-02 सेन्सर स्टेशन, चार-स्तरीय ताप सूचकांक वर्गीकरण, नेपाली/अंग्रेजी द्विभाषिक सुविधा र AI पूर्वानुमान जोडेर स्पष्ट गर्मी सुरक्षा सूचना दिन्छ।",
      arch_title: "प्रणाली संरचना",
      arch_subtitle: "फिल्ड स्टेशनदेखि वेब ड्यासबोर्डसम्मको तथ्याङ्क प्रवाह",
      arch_1_title: "IoT सेन्सर नोड (HS-01 र HS-02)",
      arch_1_desc: "दुई स्थानबाट अलग-अलग तापक्रम (°C) र आर्द्रता (%) मापन गर्छन्।",
      arch_2_title: "FastAPI ब्याकएन्ड",
      arch_2_desc: "तथ्याङ्क संकलन, भण्डारण र station_id सहित REST API मार्फत उपलब्ध गराउँछ।",
      arch_3_title: "AI पूर्वानुमान प्रणाली",
      arch_3_desc: "उपलब्ध हुँदा ३ घण्टापछिको ताप सूचकांक (predicted_heat_index_c) अनुमान गर्छ।",
      arch_4_title: "द्विभाषिक वेब ड्यासबोर्ड",
      arch_4_desc: "प्रत्येक ५ से. मा अपडेट, ३० से. अफलाइन जाँच, तुलनात्मक चार्ट र नक्सा प्रदान गर्छ।",
      thresholds_title: "ताप जोखिम वर्गीकरण मापदण्ड",
      thresholds_subtitle: "heat_index_c मा आधारित ठ्याक्कै चार जोखिम स्तर",
      col_range: "ताप सूचकांक दायरा",
      col_color: "रङ",
      oor_table_note: "नोट: ५२°C वा सोभन्दा माथिको मानलाई छुट्टै सीमा चेतावनी (\"ताप सूचकांक समर्थित सीमाभन्दा बाहिर छ\") को रूपमा देखाइन्छ, र यसलाई कुनै जोखिम स्तरमा वर्गीकरण गरिँदैन।",
      api_title: "ब्याकएन्ड API जडान",
      api_subtitle: "dashboard/js/api.js मा सेटिङ गरिएको छ",
      api_switch_note: "वास्तविक FastAPI ब्याकएन्डमा जोड्न dashboard/js/api.js खोलेर यो सेट गर्नुहोस्:",
      tech_stack_title: "प्रयोग गरिएका प्रविधिहरू",

      // Footer
      footer_brand: "HEATSHIELD AI — नेपालगञ्ज दुई-स्टेशन ताप निगरानी प्रणाली",
      footer_mode_sim: "मोड: सिमुलेटेड तथ्याङ्क (USE_MOCK_DATA = true)",
      footer_mode_live: "मोड: वास्तविक सेन्सर तथ्याङ्क ({url})",
    },
  };

  let currentLang = "en";
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && SUPPORTED_LANGS.includes(saved)) {
      currentLang = saved;
    }
  } catch (_err) {
    currentLang = "en";
  }

  function getLang() {
    return currentLang;
  }

  function setLang(lang) {
    const next = SUPPORTED_LANGS.includes(lang) ? lang : "en";
    currentLang = next;
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch (_err) {
      // Ignore storage errors (private mode / restricted context)
    }
    document.documentElement.lang = next;
    document.title = t("page_title");
    applyStaticTranslations();
    return next;
  }

  function t(key, vars) {
    const table = DICTIONARY[currentLang] || DICTIONARY.en;
    let val = table[key];
    if (val === undefined) val = DICTIONARY.en[key];
    if (val === undefined) return key;
    if (typeof val === "string" && vars && typeof vars === "object") {
      return val.replace(/\{(\w+)\}/g, (_match, k) => (vars[k] !== undefined ? String(vars[k]) : ""));
    }
    return val;
  }

  function applyStaticTranslations(root = document) {
    root.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (key) el.textContent = t(key);
    });

    root.querySelectorAll("[data-i18n-aria-label]").forEach((el) => {
      const key = el.getAttribute("data-i18n-aria-label");
      if (key) el.setAttribute("aria-label", t(key));
    });

    root.querySelectorAll("[data-i18n-title]").forEach((el) => {
      const key = el.getAttribute("data-i18n-title");
      if (key) el.setAttribute("title", t(key));
    });

    const select = document.getElementById("languageSelect");
    if (select && select.value !== currentLang) {
      select.value = currentLang;
    }
  }

  return {
    getLang,
    setLang,
    t,
    applyStaticTranslations,
  };
})();
