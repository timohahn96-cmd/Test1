/**
 * Auto-Refresh - Aktualisiert automatisch alle offenen Sendungen
 */

/**
 * Aktualisiert alle Sendungen die noch nicht abgeschlossen sind
 * (nicht "returned" und nicht "lost")
 */
function refreshOpenShipments() {
  var sheet = getTrackingSheet();
  var lastRow = sheet.getLastRow();

  if (lastRow <= CONFIG.HEADER_ROW) {
    Logger.log('Keine Sendungen zum Aktualisieren.');
    return;
  }

  var updatedCount = 0;

  for (var i = CONFIG.HEADER_ROW + 1; i <= lastRow; i++) {
    var returnStatus = sheet.getRange(i, CONFIG.COL.RETURN_STATUS).getValue();
    var packageLoss = sheet.getRange(i, CONFIG.COL.PACKAGE_LOSS).getValue();
    var isCancelled = sheet.getRange(i, CONFIG.COL.IS_CANCELLED).getValue();

    // Ueberspringe abgeschlossene Sendungen
    if (returnStatus === 'returned' || packageLoss === 'lost' || isCancelled) {
      continue;
    }

    updateRowTrackingData(sheet, i);
    updatedCount++;

    // Pause um Rate Limits zu vermeiden
    Utilities.sleep(1000);
  }

  updateLastRefreshed();
  Logger.log(updatedCount + ' offene Sendungen aktualisiert.');
}

/**
 * Komplette Aktualisierung aller Sendungen (inkl. abgeschlossene)
 * Nur bei Bedarf ausfuehren, da dies viele API-Calls verbraucht
 */
function refreshAllShipments() {
  var sheet = getTrackingSheet();
  var lastRow = sheet.getLastRow();

  if (lastRow <= CONFIG.HEADER_ROW) {
    Logger.log('Keine Sendungen zum Aktualisieren.');
    return;
  }

  for (var i = CONFIG.HEADER_ROW + 1; i <= lastRow; i++) {
    var trackingNumber = sheet.getRange(i, CONFIG.COL.TRACKING_NUMBER).getValue();
    if (!trackingNumber) continue;

    updateRowTrackingData(sheet, i);
    Utilities.sleep(1000);
  }

  updateLastRefreshed();
  Logger.log('Alle ' + (lastRow - CONFIG.HEADER_ROW) + ' Sendungen aktualisiert.');
}

/**
 * Hauptfunktion: Verarbeitet neue Trackings UND aktualisiert offene Sendungen
 * Diese Funktion wird vom Timer-Trigger aufgerufen
 */
function autoUpdate() {
  Logger.log('=== Auto-Update gestartet: ' + new Date() + ' ===');

  // 1. Neue Trackings verarbeiten
  processNewTrackings();

  // 2. Offene Sendungen aktualisieren
  refreshOpenShipments();

  Logger.log('=== Auto-Update abgeschlossen: ' + new Date() + ' ===');
}
