/**
 * Trigger-Verwaltung - Zeitgesteuerte automatische Updates
 */

/**
 * Erstellt einen zeitgesteuerten Trigger fuer automatische Updates
 * Fuehre diese Funktion EINMAL manuell aus, um den Trigger zu aktivieren
 */
function setupAutoUpdateTrigger() {
  // Bestehende Trigger entfernen
  removeAutoUpdateTrigger();

  // Neuen Trigger erstellen: alle 60 Minuten
  ScriptApp.newTrigger('autoUpdate')
    .timeBased()
    .everyMinutes(CONFIG.REFRESH_INTERVAL_MINUTES)
    .create();

  Logger.log('Auto-Update Trigger erstellt: alle ' + CONFIG.REFRESH_INTERVAL_MINUTES + ' Minuten');
  SpreadsheetApp.getActiveSpreadsheet().toast(
    'Auto-Update aktiviert: alle ' + CONFIG.REFRESH_INTERVAL_MINUTES + ' Minuten',
    'Trigger erstellt',
    5
  );
}

/**
 * Entfernt den Auto-Update Trigger
 */
function removeAutoUpdateTrigger() {
  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === 'autoUpdate') {
      ScriptApp.deleteTrigger(triggers[i]);
      Logger.log('Bestehender Auto-Update Trigger entfernt.');
    }
  }
}

/**
 * Erstellt einen Trigger der bei Sheet-Aenderungen ausgeloest wird
 * (z.B. wenn manuell neue Tracking-Nummern in "New Trackings" eingetragen werden)
 */
function setupOnEditTrigger() {
  // Bestehende onEdit-Trigger entfernen
  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === 'onSheetEdit') {
      ScriptApp.deleteTrigger(triggers[i]);
    }
  }

  ScriptApp.newTrigger('onSheetEdit')
    .forSpreadsheet(SpreadsheetApp.getActiveSpreadsheet())
    .onEdit()
    .create();

  Logger.log('OnEdit Trigger erstellt.');
}

/**
 * Wird bei Aenderungen im Sheet aufgerufen
 * Verarbeitet neue Eintraege in "New Trackings" automatisch
 */
function onSheetEdit(e) {
  if (!e || !e.source) return;

  var sheet = e.source.getActiveSheet();
  if (sheet.getName() !== CONFIG.SHEET_NEW_TRACKINGS) return;

  // Nur verarbeiten wenn in Spalte A geschrieben wurde und Wert nicht leer
  if (e.range.getColumn() === 1 && e.value) {
    // Verzoeegert ausfuehren um mehrere Eingaben zu buendeln
    // (Trigger wird nach 30 Sekunden ausgefuehrt)
    ScriptApp.newTrigger('processNewTrackings')
      .timeBased()
      .after(30 * 1000) // 30 Sekunden
      .create();
  }
}

/**
 * Alle Trigger auf einmal einrichten
 * Fuehre diese Funktion EINMAL aus, um alles zu aktivieren
 */
function setupAllTriggers() {
  setupAutoUpdateTrigger();
  setupOnEditTrigger();

  Logger.log('Alle Trigger eingerichtet!');
  SpreadsheetApp.getActiveSpreadsheet().toast(
    'Alle Trigger sind aktiviert!\n- Auto-Update: alle ' + CONFIG.REFRESH_INTERVAL_MINUTES + ' Min\n- OnEdit: aktiv',
    'Setup abgeschlossen',
    10
  );
}
