#include <WiFi.h>
#include <HTTPClient.h>
#include "DHT.h"

// ---- Change these before uploading (never commit the real password) ----
const char* STATION_ID    = "HS-03";
const char* WIFI_SSID     = "Oneplus";
const char* WIFI_PASSWORD = "sushil@123";
const char* SERVER_URL    = "http://10.55.101.240:8000/api/readings";
// ------------------------------------------------------------------------

#define DHT_PIN 15
#define DHT_TYPE DHT22
#define LED_PIN 2   // built-in LED on most ESP32 boards

const unsigned long SEND_EVERY_MS = 5000;

DHT dht(DHT_PIN, DHT_TYPE);
unsigned long lastSend = 0;

void connectWifi() {
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.print("Connecting to Wi-Fi");
  unsigned long start = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - start < 20000) {
    delay(500);
    Serial.print(".");
  }
  if (WiFi.status() == WL_CONNECTED) {
    Serial.print("\nConnected. Station IP: ");
    Serial.println(WiFi.localIP());
  } else {
    Serial.println("\nWi-Fi failed. Check the hotspot name, password and 2.4 GHz.");
  }
}

void setup() {
  Serial.begin(115200);
  pinMode(LED_PIN, OUTPUT);
  dht.begin();
  connectWifi();
}

void loop() {
  if (WiFi.status() != WL_CONNECTED) {
    digitalWrite(LED_PIN, LOW);
    connectWifi();
    return;
  }
  if (millis() - lastSend < SEND_EVERY_MS) return;
  lastSend = millis();

  float humidity = dht.readHumidity();
  float temperature = dht.readTemperature();
  if (isnan(humidity) || isnan(temperature)) {
    Serial.println("Sensor read failed. Check the 3 wires.");
    digitalWrite(LED_PIN, LOW);
    return;
  }

  String body = "{\"station_id\":\"" + String(STATION_ID) +
                "\",\"temperature_c\":" + String(temperature, 1) +
                ",\"humidity_pct\":" + String(humidity, 1) + "}";
  Serial.println(body);

  HTTPClient http;
  http.begin(SERVER_URL);
  http.addHeader("Content-Type", "application/json");
  int code = http.POST(body);
  if (code > 0) {
    Serial.printf("Server answered: %d\n", code);
  } else {
    Serial.printf("Send failed: %s\n", http.errorToString(code).c_str());
  }
  http.end();
  digitalWrite(LED_PIN, code == 200 ? HIGH : LOW);
}