/**
 * New Trackings Processor - Verarbeitet neue Eintraege aus dem "New Trackings" Tab
 *
 * Workflow:
 * 1. Neue Tracking-Nummern werden in "New Trackings" eingetragen
 *    (manuell, per Webhook, oder per API)
 * 2. Diese Funktion verschiebt sie in den "DHL Tracking" Tab
 * 3. DHL-Daten werden automatisch abgerufen
 */

/**
 * Verarbeitet alle neuen Eintraege aus dem "New Trackings" Tab
 * und verschiebt sie in den "DHL Tracking" Tab
 */
function processNewTrackings() {
  var newSheet = getNewTrackingsSheet();
  var trackingSheet = getTrackingSheet();

  if (!newSheet || !trackingSheet) {
    Logger.log('Sheet nicht gefunden!');
    return;
  }

  var lastRow = newSheet.getLastRow();
  if (lastRow < 2) {
    Logger.log('Keine neuen Trackings zu verarbeiten.');
    return;
  }

  // Alle neuen Eintraege lesen (ab Zeile 2, da Zeile 1 = Header)
  var dataRange = newSheet.getRange(2, 1, lastRow - 1, 3); // A, B, C
  var data = dataRange.getValues();

  var processedCount = 0;
  var skippedCount = 0;
  var rowsToDelete = [];

  for (var i = 0; i < data.length; i++) {
    var trackingNumber = String(data[i][0]).trim();
    var returnTrackingNumber = String(data[i][1]).trim();
    var customerName = String(data[i][2]).trim();

    // Leere Zeilen ueberspringen
    if (!trackingNumber && !returnTrackingNumber) continue;

    // Pruefen ob bereits vorhanden
    if (trackingNumber && trackingNumberExists(trackingSheet, trackingNumber, CONFIG.COL.TRACKING_NUMBER)) {
      Logger.log('Uebersprungen (existiert bereits): ' + trackingNumber);
      skippedCount++;
      rowsToDelete.push(i + 2); // +2 wegen 0-basiert + Header
      continue;
    }

    // In Hauptsheet einfuegen
    var success = addShipmentToSheet({
      trackingNumber: trackingNumber,
      returnTrackingNumber: returnTrackingNumber,
      customerName: customerName
    });

    if (success) {
      processedCount++;
      rowsToDelete.push(i + 2);
    }

    // Pause um API Rate Limits zu vermeiden
    Utilities.sleep(1000);
  }

  // Verarbeitete Zeilen aus "New Trackings" loeschen (von unten nach oben)
  rowsToDelete.sort(function(a, b) { return b - a; });
  for (var j = 0; j < rowsToDelete.length; j++) {
    newSheet.deleteRow(rowsToDelete[j]);
  }

  // Zeitstempel aktualisieren
  updateLastRefreshed();

  Logger.log('Verarbeitung abgeschlossen: ' + processedCount + ' hinzugefuegt, ' + skippedCount + ' uebersprungen.');
}
