/**
 * Benutzerdefiniertes Menue im Sheet
 */

/**
 * Erstellt das Menue wenn das Sheet geoeffnet wird
 */
function onOpen() {
  var ui = SpreadsheetApp.getUi();
  ui.createMenu('DHL Tracking')
    .addItem('Neue Trackings verarbeiten', 'processNewTrackings')
    .addItem('Offene Sendungen aktualisieren', 'refreshOpenShipments')
    .addSeparator()
    .addItem('Alle Sendungen aktualisieren (langsam)', 'refreshAllShipments')
    .addSeparator()
    .addSubMenu(ui.createMenu('Einstellungen')
      .addItem('Auto-Update aktivieren', 'setupAllTriggers')
      .addItem('Auto-Update deaktivieren', 'removeAutoUpdateTrigger'))
    .addSeparator()
    .addItem('Webhook-URL anzeigen', 'showWebhookInfo')
    .toUi();
}

/**
 * Zeigt Informationen zum Webhook an
 */
function showWebhookInfo() {
  var ui = SpreadsheetApp.getUi();
  ui.alert(
    'Webhook Informationen',
    'Um den Webhook zu nutzen:\n\n' +
    '1. Gehe zu: Bereitstellen -> Neue Bereitstellung\n' +
    '2. Typ: Web-App\n' +
    '3. Ausfuehren als: Ich\n' +
    '4. Zugriff: Jeder\n' +
    '5. Die erzeugte URL als Webhook in deinem Versandsystem eintragen\n\n' +
    'POST-Format (JSON):\n' +
    '{\n' +
    '  "trackingNumber": "00340...",\n' +
    '  "returnTrackingNumber": "00340...",\n' +
    '  "customerName": "Name"\n' +
    '}',
    ui.ButtonSet.OK
  );
}
