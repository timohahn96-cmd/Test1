/**
 * Konfiguration - Alle Einstellungen an einem Ort
 *
 * WICHTIG: Den API-Key als Script Property speichern (nicht im Code!):
 *   1. Apps Script Editor -> Projekteinstellungen (Zahnrad)
 *   2. Unter "Skripteigenschaften" -> "Skripteigenschaft hinzufuegen"
 *   3. Name: DHL_API_KEY, Wert: Dein DHL API-Key
 *   4. Name: WEBHOOK_SECRET, Wert: Ein selbst gewaehltes Passwort fuer den Webhook
 */

var CONFIG = {
  // Sheet-Namen
  SHEET_TRACKING: 'DHL Tracking',
  SHEET_NEW_TRACKINGS: 'New Trackings',

  // Spalten im "DHL Tracking" Sheet (1-basiert)
  COL: {
    TRACKING_NUMBER: 1,      // A
    RETURN_TRACKING: 2,      // B
    CUSTOMER_NAME: 3,        // C
    SHIPPING_DATE: 4,        // D
    EXPECTED_RETURN: 5,      // E
    DELIVERY_DATE: 6,        // F
    RETURN_DATE: 7,          // G
    RETURN_STATUS: 8,        // H
    RENTAL_DURATION: 9,      // I
    PACKAGE_LOSS: 10,        // J
    WEIGHT: 11,              // K
    NOTES: 12,               // L
    IS_CANCELLED: 13         // M
  },

  // Header-Zeile
  HEADER_ROW: 2,
  // Info-Zeile (Last Refreshed)
  INFO_ROW: 1,

  // DHL API
  DHL_API_URL: 'https://api-eu.dhl.com/track/shipments',

  // Auto-Refresh: Wie oft sollen offene Sendungen aktualisiert werden (in Minuten)
  REFRESH_INTERVAL_MINUTES: 60,

  // Maximale Tage bis eine Sendung als "lost" markiert wird (wenn kein Update)
  MAX_DAYS_WITHOUT_UPDATE: 30
};

/**
 * Gibt den DHL API-Key aus den Script Properties zurueck
 */
function getDhlApiKey() {
  var key = PropertiesService.getScriptProperties().getProperty('DHL_API_KEY');
  if (!key) {
    throw new Error('DHL_API_KEY nicht in Skripteigenschaften gefunden! Bitte unter Projekteinstellungen -> Skripteigenschaften hinzufuegen.');
  }
  return key;
}

/**
 * Gibt das Webhook-Secret aus den Script Properties zurueck
 */
function getWebhookSecret() {
  return PropertiesService.getScriptProperties().getProperty('WEBHOOK_SECRET') || '';
}
