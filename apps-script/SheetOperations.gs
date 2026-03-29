/**
 * Sheet-Operationen - Lesen und Schreiben in Google Sheets
 */

/**
 * Gibt das Haupttracking-Sheet zurueck
 */
function getTrackingSheet() {
  return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CONFIG.SHEET_TRACKING);
}

/**
 * Gibt das "New Trackings" Sheet zurueck
 */
function getNewTrackingsSheet() {
  return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CONFIG.SHEET_NEW_TRACKINGS);
}

/**
 * Prueft ob eine Tracking-Nummer bereits im Sheet existiert
 * @param {Sheet} sheet - Das Sheet
 * @param {string} trackingNumber - Die Tracking-Nummer
 * @param {number} column - Die Spalte (1-basiert)
 * @returns {boolean}
 */
function trackingNumberExists(sheet, trackingNumber, column) {
  if (!trackingNumber) return false;

  var lastRow = sheet.getLastRow();
  if (lastRow <= CONFIG.HEADER_ROW) return false;

  var range = sheet.getRange(CONFIG.HEADER_ROW + 1, column, lastRow - CONFIG.HEADER_ROW, 1);
  var values = range.getValues();

  for (var i = 0; i < values.length; i++) {
    if (String(values[i][0]).trim() === String(trackingNumber).trim()) {
      return true;
    }
  }
  return false;
}

/**
 * Fuegt eine neue Sendung in das Haupttracking-Sheet ein
 * @param {Object} data - Sendungsdaten
 * @returns {boolean} true wenn erfolgreich
 */
function addShipmentToSheet(data) {
  var sheet = getTrackingSheet();

  // Pruefen ob Tracking-Nummer bereits existiert
  if (trackingNumberExists(sheet, data.trackingNumber, CONFIG.COL.TRACKING_NUMBER)) {
    Logger.log('Tracking-Nummer existiert bereits: ' + data.trackingNumber);
    return false;
  }

  var lastRow = sheet.getLastRow();
  var newRow = lastRow + 1;

  // Daten schreiben
  if (data.trackingNumber) sheet.getRange(newRow, CONFIG.COL.TRACKING_NUMBER).setValue(data.trackingNumber);
  if (data.returnTrackingNumber) sheet.getRange(newRow, CONFIG.COL.RETURN_TRACKING).setValue(data.returnTrackingNumber);
  if (data.customerName) sheet.getRange(newRow, CONFIG.COL.CUSTOMER_NAME).setValue(data.customerName);
  if (data.shippingDate) sheet.getRange(newRow, CONFIG.COL.SHIPPING_DATE).setValue(data.shippingDate);
  if (data.weight) sheet.getRange(newRow, CONFIG.COL.WEIGHT).setValue(data.weight);
  if (data.notes) sheet.getRange(newRow, CONFIG.COL.NOTES).setValue(data.notes);

  // Tracking-Daten von DHL abrufen und einfuegen
  updateRowTrackingData(sheet, newRow);

  Logger.log('Neue Sendung hinzugefuegt: ' + data.trackingNumber);
  return true;
}

/**
 * Aktualisiert die DHL-Tracking-Daten fuer eine einzelne Zeile
 * @param {Sheet} sheet - Das Sheet
 * @param {number} row - Die Zeilennummer
 */
function updateRowTrackingData(sheet, row) {
  var trackingNumber = sheet.getRange(row, CONFIG.COL.TRACKING_NUMBER).getValue();
  var returnTrackingNumber = sheet.getRange(row, CONFIG.COL.RETURN_TRACKING).getValue();
  var currentReturnStatus = sheet.getRange(row, CONFIG.COL.RETURN_STATUS).getValue();
  var currentPackageLoss = sheet.getRange(row, CONFIG.COL.PACKAGE_LOSS).getValue();

  // Ueberspringe Zeilen die bereits "returned" oder "lost" sind
  if (currentReturnStatus === 'returned' || currentPackageLoss === 'lost') {
    return;
  }

  // Sendungsdaten abrufen
  if (trackingNumber) {
    var shipmentData = fetchDhlTrackingData(trackingNumber);
    if (shipmentData) {
      // Versanddatum (falls noch nicht gesetzt)
      var currentShippingDate = sheet.getRange(row, CONFIG.COL.SHIPPING_DATE).getValue();
      if (!currentShippingDate) {
        var shippingDate = extractShippingDate(shipmentData);
        if (shippingDate) sheet.getRange(row, CONFIG.COL.SHIPPING_DATE).setValue(shippingDate);
      }

      // Zustelldatum
      var deliveryDate = extractDeliveryDate(shipmentData);
      if (deliveryDate) {
        sheet.getRange(row, CONFIG.COL.DELIVERY_DATE).setValue(deliveryDate);
      }

      // Erwartetes Rueckgabedatum (falls noch nicht gesetzt)
      var currentExpected = sheet.getRange(row, CONFIG.COL.EXPECTED_RETURN).getValue();
      if (!currentExpected) {
        var expectedDelivery = extractExpectedDelivery(shipmentData);
        if (expectedDelivery) sheet.getRange(row, CONFIG.COL.EXPECTED_RETURN).setValue(expectedDelivery);
      }
    }

    // Kurze Pause um Rate Limit zu vermeiden
    Utilities.sleep(500);
  }

  // Retourendaten abrufen
  if (returnTrackingNumber) {
    var returnData = fetchDhlTrackingData(returnTrackingNumber);
    if (returnData) {
      // Rueckgabedatum
      var returnDate = extractReturnDate(returnData);
      if (returnDate) {
        sheet.getRange(row, CONFIG.COL.RETURN_DATE).setValue(returnDate);
      }

      // Zustelldatum der Retoure = Return Status "returned"
      var returnDelivery = extractDeliveryDate(returnData);
      if (returnDelivery) {
        sheet.getRange(row, CONFIG.COL.RETURN_DATE).setValue(returnDelivery);
        sheet.getRange(row, CONFIG.COL.RETURN_STATUS).setValue('returned');
      } else {
        var returnStatus = extractReturnStatus(returnData);
        if (returnStatus) {
          sheet.getRange(row, CONFIG.COL.RETURN_STATUS).setValue(returnStatus);
        }
      }
    }
  }

  // Mietdauer berechnen
  var deliveryDateVal = sheet.getRange(row, CONFIG.COL.DELIVERY_DATE).getValue();
  var returnDateVal = sheet.getRange(row, CONFIG.COL.RETURN_DATE).getValue();
  if (deliveryDateVal && returnDateVal) {
    var duration = Math.floor((new Date(returnDateVal) - new Date(deliveryDateVal)) / (1000 * 60 * 60 * 24));
    sheet.getRange(row, CONFIG.COL.RENTAL_DURATION).setValue(duration);
  } else {
    sheet.getRange(row, CONFIG.COL.RENTAL_DURATION).setValue(0);
  }
}

/**
 * Aktualisiert den "Last Refreshed" Zeitstempel
 */
function updateLastRefreshed() {
  var sheet = getTrackingSheet();
  sheet.getRange(CONFIG.INFO_ROW, 2).setValue(new Date());
}
