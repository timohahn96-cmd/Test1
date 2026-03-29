# DHL Tracking Automatisierung - Setup-Anleitung

## Uebersicht

Dieses Apps Script automatisiert das Tracking deiner Mietprodukte:

1. **Webhook**: Dein Versandsystem schickt neue Sendungen automatisch ans Sheet
2. **Auto-Refresh**: Offene Sendungen werden stuendlich aktualisiert
3. **New Trackings Tab**: Manuell eingetragene Tracking-Nummern werden automatisch verarbeitet
4. **Benutzerdefiniertes Menue**: Alle Funktionen per Klick im Sheet

## Installation

### Schritt 1: Code einfuegen

1. Oeffne dein Google Sheet
2. Gehe zu **Erweiterungen -> Apps Script**
3. **Loesche den bestehenden Code** (alten Code vorher sichern!)
4. Erstelle fuer jede `.gs`-Datei eine neue Datei im Apps Script Editor:
   - `Config.gs`
   - `DhlApi.gs`
   - `SheetOperations.gs`
   - `NewTrackingsProcessor.gs`
   - `AutoRefresh.gs`
   - `Webhook.gs`
   - `Triggers.gs`
   - `Menu.gs`
5. Kopiere den Inhalt jeder Datei in die entsprechende Apps Script Datei

### Schritt 2: API-Key sicher speichern

1. Im Apps Script Editor: **Projekteinstellungen** (Zahnrad-Symbol links)
2. Runterscrollen zu **Skripteigenschaften**
3. **Skripteigenschaft hinzufuegen**:
   - Name: `DHL_API_KEY`
   - Wert: Dein DHL API-Key
4. Optional - Webhook absichern:
   - Name: `WEBHOOK_SECRET`
   - Wert: Ein selbst gewaehltes Passwort

### Schritt 3: Trigger aktivieren

1. Im Apps Script Editor: Fuehre die Funktion `setupAllTriggers` aus
   - Oder im Sheet: Menue **DHL Tracking -> Einstellungen -> Auto-Update aktivieren**
2. Berechtigungen akzeptieren wenn Google danach fragt

### Schritt 4: Webhook einrichten (fuer automatischen Import)

1. Im Apps Script Editor: **Bereitstellen -> Neue Bereitstellung**
2. Typ: **Web-App**
3. Ausfuehren als: **Ich**
4. Zugriff: **Jeder**
5. Klicke **Bereitstellen**
6. Kopiere die **Web-App-URL**
7. Trage diese URL als Webhook in deinem Versandsystem ein

## Verwendung

### Automatisch (Webhook)

Wenn dein System eine DHL-Sendung erstellt, schicke einen POST-Request an die Webhook-URL:

```json
{
  "secret": "dein-webhook-secret",
  "trackingNumber": "00340434761718...",
  "returnTrackingNumber": "00340434759676...",
  "customerName": "Max Mustermann",
  "weight": "5.6 kg"
}
```

Mehrere Sendungen auf einmal:

```json
{
  "secret": "dein-webhook-secret",
  "shipments": [
    {
      "trackingNumber": "00340434761718...",
      "returnTrackingNumber": "00340434759676...",
      "customerName": "Max Mustermann"
    },
    {
      "trackingNumber": "00340434761718...",
      "customerName": "Erika Musterfrau"
    }
  ]
}
```

### Halbautomatisch (New Trackings Tab)

1. Trage Tracking-Nummern in den **"New Trackings"** Tab ein
2. Das Script verarbeitet sie automatisch (oder per Menue: **DHL Tracking -> Neue Trackings verarbeiten**)
3. Die Eintraege werden in den "DHL Tracking" Tab verschoben und DHL-Daten abgerufen

### Manuell (Menue)

Im Sheet findest du das Menue **DHL Tracking** mit:
- **Neue Trackings verarbeiten**: Eintraege aus "New Trackings" uebernehmen
- **Offene Sendungen aktualisieren**: Nur nicht-abgeschlossene Sendungen
- **Alle Sendungen aktualisieren**: Komplettes Refresh (langsam, viele API-Calls)

## Integration mit deinem Versandsystem

Da du die DHL Shipping API nutzt um Sendungen zu erstellen, kannst du nach dem Erstellen einer Sendung direkt den Webhook aufrufen. Beispiel:

```javascript
// Nach dem Erstellen der DHL-Sendung
var webhookUrl = 'DEINE_WEBAPP_URL';
var payload = {
  secret: 'dein-webhook-secret',
  trackingNumber: erstellteSendungsnummer,
  returnTrackingNumber: retourenNummer,
  customerName: kundenName,
  weight: gewicht
};

UrlFetchApp.fetch(webhookUrl, {
  method: 'POST',
  contentType: 'application/json',
  payload: JSON.stringify(payload)
});
```

## Dateien

| Datei | Beschreibung |
|-------|-------------|
| `Config.gs` | Konfiguration und Einstellungen |
| `DhlApi.gs` | DHL Tracking API Aufrufe |
| `SheetOperations.gs` | Sheet lesen/schreiben |
| `NewTrackingsProcessor.gs` | "New Trackings" Tab verarbeiten |
| `AutoRefresh.gs` | Automatische Aktualisierung |
| `Webhook.gs` | HTTP Webhook Endpoint |
| `Triggers.gs` | Timer und Event Trigger |
| `Menu.gs` | Benutzerdefiniertes Sheet-Menue |
