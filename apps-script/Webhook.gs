/**
 * Webhook Endpoint - Empfaengt neue Sendungsdaten per HTTP POST
 *
 * Deployment als Web App:
 *   1. Apps Script Editor -> Bereitstellen -> Neue Bereitstellung
 *   2. Typ: Web-App
 *   3. Ausfuehren als: Ich
 *   4. Zugriff: Jeder
 *   5. URL kopieren und in deinem Versandsystem als Webhook eintragen
 *
 * POST-Format (JSON):
 * {
 *   "secret": "dein-webhook-secret",
 *   "shipments": [
 *     {
 *       "trackingNumber": "00340434761718...",
 *       "returnTrackingNumber": "00340434759676...",
 *       "customerName": "Max Mustermann",
 *       "weight": "5.6 kg",
 *       "notes": "Optionale Notiz"
 *     }
 *   ]
 * }
 *
 * Oder einzelne Sendung:
 * {
 *   "secret": "dein-webhook-secret",
 *   "trackingNumber": "00340434761718...",
 *   "returnTrackingNumber": "00340434759676...",
 *   "customerName": "Max Mustermann"
 * }
 */

/**
 * HTTP GET Handler - Gibt Status zurueck
 */
function doGet(e) {
  return ContentService.createTextOutput(JSON.stringify({
    status: 'ok',
    message: 'DHL Tracking Webhook ist aktiv',
    timestamp: new Date().toISOString()
  })).setMimeType(ContentService.MimeType.JSON);
}

/**
 * HTTP POST Handler - Empfaengt neue Sendungen
 */
function doPost(e) {
  try {
    var payload = JSON.parse(e.postData.contents);

    // Secret pruefen (falls konfiguriert)
    var expectedSecret = getWebhookSecret();
    if (expectedSecret && payload.secret !== expectedSecret) {
      return createJsonResponse(403, 'Ungueltig: Falsches Secret');
    }

    var results = [];

    // Mehrere Sendungen oder einzelne?
    var shipments = payload.shipments || [payload];

    for (var i = 0; i < shipments.length; i++) {
      var shipment = shipments[i];

      if (!shipment.trackingNumber) {
        results.push({ error: 'trackingNumber fehlt', index: i });
        continue;
      }

      var success = addShipmentToSheet({
        trackingNumber: shipment.trackingNumber,
        returnTrackingNumber: shipment.returnTrackingNumber || '',
        customerName: shipment.customerName || '',
        shippingDate: shipment.shippingDate ? new Date(shipment.shippingDate) : null,
        weight: shipment.weight || '',
        notes: shipment.notes || ''
      });

      results.push({
        trackingNumber: shipment.trackingNumber,
        added: success,
        message: success ? 'Erfolgreich hinzugefuegt' : 'Bereits vorhanden oder Fehler'
      });
    }

    updateLastRefreshed();

    return createJsonResponse(200, results);

  } catch (error) {
    Logger.log('Webhook Fehler: ' + error.message);
    return createJsonResponse(500, 'Fehler: ' + error.message);
  }
}

/**
 * Erstellt eine JSON-Antwort
 */
function createJsonResponse(statusCode, data) {
  var response = {
    statusCode: statusCode,
    data: data,
    timestamp: new Date().toISOString()
  };
  return ContentService.createTextOutput(JSON.stringify(response))
    .setMimeType(ContentService.MimeType.JSON);
}
