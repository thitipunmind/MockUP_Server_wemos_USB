// Blink built-in LED when a serial command arrives.
// Serial @ 115200 (PC <-> ESP32)

#ifndef LED_PIN
  #define LED_PIN 2      // ESP32 dev boards usually use GPIO2
  // For ESP32-CAM use: #define LED_PIN 4
#endif

#ifndef LED_ACTIVE_HIGH
  #define LED_ACTIVE_HIGH 1   // ESP32-CAM flash is active-high too
#endif

inline void LED_ON()  { digitalWrite(LED_PIN, LED_ACTIVE_HIGH ? HIGH : LOW); }
inline void LED_OFF() { digitalWrite(LED_PIN, LED_ACTIVE_HIGH ? LOW  : HIGH); }

void blinkN(int n, int ms=120){
  for (int i=0;i<n;i++){ LED_ON(); delay(ms); LED_OFF(); delay(ms); }
}

void setup() {
  pinMode(LED_PIN, OUTPUT);
  LED_OFF();
  Serial.begin(115200);
  delay(100);
  Serial.println("READY");
}

void loop() {
  if (!Serial.available()) return;
  String s = Serial.readStringUntil('\n'); s.trim();
  if (s.equalsIgnoreCase("BLINK")) {
    blinkN(3);
    Serial.println("ACK BLINK");
  } else if (s.equalsIgnoreCase("LED ON")) {
    LED_ON(); Serial.println("ACK LED ON");
  } else if (s.equalsIgnoreCase("LED OFF")) {
    LED_OFF(); Serial.println("ACK LED OFF");
  } else {
    Serial.print("ERR Unknown: "); Serial.println(s);
  }
}
