/**
 * DHL Tracking API - Sendungsdaten abrufen
 */

/**
 * Ruft Tracking-Daten von der DHL API ab
 * @param {string} trackingNumber - Die Sendungsnummer
 * @returns {Object|null} Tracking-Daten oder null bei Fehler
 */
function fetchDhlTrackingData(trackingNumber) {
  if (!trackingNumber) return null;

  var url = CONFIG.DHL_API_URL + '?trackingNumber=' + trackingNumber;
  var options = {
    'method': 'GET',
    'headers': {
      'DHL-API-Key': getDhlApiKey()
    },
    'muteHttpExceptions': true
  };

  try {
    var response = UrlFetchApp.fetch(url, options);
    var responseCode = response.getResponseCode();

    if (responseCode === 429) {
      // Rate limit - kurz warten und nochmal versuchen
      Utilities.sleep(2000);
      response = UrlFetchApp.fetch(url, options);
      responseCode = response.getResponseCode();
    }

    if (responseCode !== 200) {
      Logger.log('DHL API Fehler fuer ' + trackingNumber + ': HTTP ' + responseCode + ' - ' + response.getContentText());
      return null;
    }

    var result = JSON.parse(response.getContentText());
    if (!result.shipments || result.shipments.length === 0) {
      Logger.log('Keine Sendungsdaten fuer: ' + trackingNumber);
      return null;
    }

    return result.shipments[0];
  } catch (e) {
    Logger.log('Fehler beim API-Aufruf fuer ' + trackingNumber + ': ' + e.message);
    return null;
  }
}

/**
 * Extrahiert das Zustelldatum aus den Tracking-Daten
 * @param {Object} shipment - DHL Shipment-Objekt
 * @returns {Date|null}
 */
function extractDeliveryDate(shipment) {
  if (!shipment || !shipment.status) return null;

  // Pruefen ob zugestellt
  var statusCode = shipment.status.statusCode;
  if (statusCode === 'delivered') {
    return new Date(shipment.status.timestamp);
  }

  // In Events nach Zustellung suchen
  if (shipment.events) {
    for (var i = 0; i < shipment.events.length; i++) {
      if (shipment.events[i].statusCode === 'delivered') {
        return new Date(shipment.events[i].timestamp);
      }
    }
  }

  return null;
}

/**
 * Extrahiert das Versanddatum (Einlieferungsdatum) aus den Tracking-Daten
 * @param {Object} shipment - DHL Shipment-Objekt
 * @returns {Date|null}
 */
function extractShippingDate(shipment) {
  if (!shipment || !shipment.events) return null;

  // Das aelteste Event ist typischerweise die Einlieferung
  var events = shipment.events;
  for (var i = events.length - 1; i >= 0; i--) {
    var desc = (events[i].description || '').toLowerCase();
    var status = events[i].statusCode || '';

    if (desc.includes('einlieferung') || desc.includes('shipment picked up') ||
        status === 'pre-transit' || desc.includes('electronic notification')) {
      return new Date(events[i].timestamp);
    }
  }

  // Fallback: aeltestes Event
  if (events.length > 0) {
    return new Date(events[events.length - 1].timestamp);
  }

  return null;
}

/**
 * Extrahiert das Ruecksendedatum (Einlieferung der Retoure)
 * @param {Object} shipment - DHL Shipment-Objekt
 * @returns {Date|null}
 */
function extractReturnDate(shipment) {
  if (!shipment || !shipment.events) return null;

  var events = shipment.events;

  // Suche nach Einlieferung/Pre-Transit Event
  for (var i = events.length - 1; i >= 0; i--) {
    var desc = (events[i].description || '').toLowerCase();
    var status = events[i].statusCode || '';

    if (desc.includes('einlieferung') || status === 'pre-transit' || status === 'pre_transit') {
      return new Date(events[i].timestamp);
    }
  }

  return null;
}

/**
 * Bestimmt den Rueckgabe-Status basierend auf den Tracking-Daten
 * @param {Object} shipment - DHL Shipment-Objekt
 * @returns {string} "returned", "in transit", oder ""
 */
function extractReturnStatus(shipment) {
  if (!shipment) return '';

  var statusCode = shipment.status.statusCode;
  if (statusCode === 'delivered') {
    return 'returned';
  } else if (statusCode === 'transit' || statusCode === 'pre-transit') {
    return 'in transit';
  }

  return '';
}

/**
 * Bestimmt den erwarteten Zustellzeitraum
 * @param {Object} shipment - DHL Shipment-Objekt
 * @returns {Date|null}
 */
function extractExpectedDelivery(shipment) {
  if (!shipment || !shipment.estimatedTimeOfDelivery) return null;

  return new Date(shipment.estimatedTimeOfDelivery);
}
