# 🖥️ HR Touchwall — Familien-Touchwall & Touchwall Pocket


## Urheberrecht & Lizenz

**Copyright © 2026 Hans Richter. Alle Rechte vorbehalten.**

Diese Software (**HR Family TouchWall / HR Familien Touchwall**) einschließlich sämtlicher Quellcodes, Skripte, Schnittstellen, Konfigurationsdateien, Designs, Grafiken und Dokumentationen ist **streng proprietär und urheberrechtlich geschützt**. Es handelt sich ausdrücklich **nicht um Open-Source-Software**.

Ohne eine vorherige, ausdrückliche und **schriftliche Lizenzvereinbarung** des Urhebers ist jegliche Nutzung untersagt. Insbesondere sind verboten:

* das Installieren, Ausführen oder produktive Betreiben der Software (privat wie gewerblich),
* das Kopieren, Verbreiten, Veröffentlichen, Teilen oder Unterlizenzieren (auch auszugsweise),
* der Verkauf, die Vermietung oder jede Form der Weitergabe an Dritte oder Wettbewerber,
* das Bearbeiten, Umschreiben, Forken, Nachbauen oder Entfernen von Urheberrechtshinweisen,
* die Verwendung des Quellcodes oder der Dokumentation zum Training von KI-Systemen.

Allein der technische Zugang zum Repository, zu Installationsdateien oder zu einem laufenden System begründet **keinerlei Nutzungs- oder Eigentumsrechte**. Zuwiderhandlungen werden zivil- und strafrechtlich verfolgt (§§ 97, 106 UrhG).

Die vollständigen, verbindlichen Bedingungen finden sich in der Datei [`LIZENZ.md`](./LIZENZ.md).


[![Next.js](https://img.shields.io/badge/Next.js-App%20Router-000000?logo=nextdotjs)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-18%2F19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-UI-38BDF8?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%26%20Realtime-3ECF8E?logo=supabase&logoColor=white)](https://supabase.com/)
[![PWA Ready](https://img.shields.io/badge/PWA-Android%20%26%20iOS%2FiPadOS-4F46E5)](#pwa-installation-android-iphone--ipad)

# HR Touchwall Benutzerhandbuch

Die **Family Touchwall** ist eine zentrale Familien-Zentrale für Wand-Displays (Touchscreens, Tablets, PCs) inklusive der mobilen Begleit-App **Touchwall Pocket** (`/pocket`) für Smartphones. Sie vereint Kalender, Vorratsverwaltung mit Barcode-Scanner, KI-Rezepte, Schulstundenpläne (WebUntis), Aufgaben (Todoist), Einkaufslisten und ein gamifiziertes Skill-Board – synchronisiert in Echtzeit über Supabase.

---

## Inhaltsverzeichnis

1. [Funktionsübersicht](#1-funktionsübersicht)
2. [Architektur & Sicherheit](#2-architektur--sicherheit)
3. [Installation & Deployment (Schritt für Schritt)](#3-installation--deployment-schritt-für-schritt)
4. [Ersteinrichtung & Benutzerkonten](#4-ersteinrichtung--benutzerkonten)
5. [Bedienungsanleitung: Alle Module im Alltag](#5-bedienungsanleitung-alle-module-im-alltag)
6. [Touchwall Pocket (Smartphone-App)](#6-touchwall-pocket-smartphone-app)
7. [Diagnose, Backup & Notfall-Wiederherstellung](#7-diagnose-backup--notfall-wiederherstellung)
8. [Häufige Fragen & Fehlerbehebung](#8-häufige-fragen--fehlerbehebung)

---

## 1. Funktionsübersicht

* **Familien-Kalender:** Gemeinsame und persönliche Termine (Tages-, Wochen-, Monats- und Jahresansicht), ICS-Kalender-Feeds, optionaler Google-Service-Account-Sync sowie anpassbare Hintergrundvideos.
* **Vorrat & Mülleimer:** Vollständige Lebensmittelverwaltung mit Barcode-Scanner, Stückzahlen, Mindesthaltbarkeitsdatum (MHD), Lagerorten, Kategorien, Glutenfrei-Kennzeichnung, Produktfotos und getrenntem Mülleimer.
* **KI-Rezepte & MHD-Erkennung:** Rezeptvorschläge passend zum aktuellen Vorrat sowie Kamera-gestützte MHD-Erkennung (via Google Gemini API).
* **Angebote:** Übersicht aktueller Supermarkt-Angebote passend zum Haushalt.
* **Schule & WebUntis:** Stundenplan-Verwaltung mit direkter WebUntis-Anbindung (inkl. Schutz vor Überschreiben durch ältere Geräte).
* **Aufgaben & Einkauf:** Gemeinsame Einkaufsliste, Familien-Aufgaben und direkte Todoist-Integration.
* **Skill-Board (Quest-System):** Motivations- und XP-System mit Rängen, täglichen Aufgaben und Aktivitätslog (7-Tage-Rotation).
* **Touchwall Pocket (`/pocket`):** Für Smartphones optimierte Oberfläche mit mobilem Barcode-Scanner, Agenda, Einkaufsliste und Aufgaben.

---

## 2. Architektur & Sicherheit

Die Anwendung basiert auf **Next.js (App Router)** und **Supabase (PostgreSQL + Realtime + Storage)** und verzichtet bewusst auf externe OAuth-Logins (kein Google-/Microsoft-OAuth) sowie auf Google Apps Script.

### Eingebaute Sicherheits- & Schutzmechanismen
* **Offene Familien-Registrierung ohne Drittanbieter-Zwang:** Jede Familie kann eigenständig ein Konto mit Familien-ID, Passwort und Wiederherstellungscode erstellen.
* **Interne Rollen- & Eltern-PIN-Steuerung:** Signierte Session-Tokens (`tws_`, `twm_`, `twa_`) mit `crypto.timingSafeEqual`-Prüfung schützen Eltern-Termine, Einstellungen und das Skill-Board vor unbefugten Änderungen durch Kinder oder im Gastmodus.
* **API-Schutz (`app/api/_security.ts`):** IP-basiertes Rate-Limiting und Same-Origin-Prüfungen schützen Login, Registrierung, Admin-PIN, Passwort-Reset sowie die KI- und Bildupload-Endpunkte.
* **Datenverlust- & Leerlösch-Schutz (`/api/cloud`):**
  * **Gezielte Teil-Updates (`changedFields`):** Änderungen am Einkauf oder Mülleimer überschreiben niemals unberührte Bereiche wie den Vorrat, Kalender oder WebUntis.
  * **Getrennte Vorrats-/Mülleimer-Kanäle:** Das Leeren des Mülleimers tastet den aktiven Vorrat (`tw_pantry_items`) nicht an.
  * **Leerlösch-Schutz:** Ein einzelner Request kann den Vorrat nicht versehentlich komplett auf `0` leeren.
* **Performance-Optimierung:** Schwere Bereiche werden per `next/dynamic` erst bei Bedarf geladen (Code-Splitting), Hintergrund-Timer pausieren bei inaktivem Tab (`document.visibilityState`), und Fehlerseiten (`error.tsx`) fangen Einzelabstürze sauber ab.

---

## 3. Installation & Deployment (Schritt für Schritt)

### Schritt 1: Voraussetzungen
* Ein **Supabase-Projekt** (Free-Tarif reicht aus).
* Ein **Vercel-Konto** (oder ein eigener Node.js-Server) für das Hosting.
* Optional: Ein **Google Gemini API-Key** für KI-Rezepte und MHD-Kamera-Erkennung.

### Schritt 2: Supabase-Tabellen prüfen / anlegen
Stelle sicher, dass folgende Tabellen im `public`-Schema deiner Supabase-Datenbank existieren:
1. `tw_accounts` – Speichert Familienkonten, Einstellungen, `auth_hash`, `admin_pin_hash`, `recovery_hash` und den synchronisierten `state` (ohne Vorrat).
2. `tw_pantry_items` – Eigene Tabelle für alle Vorrats- (`status = 'stock'`) und Mülleimer-Artikel (`status = 'trash'`).
3. `products` – Globaler Produktkatalog für erkannte Barcodes (Name, Menge, Lagerort, Kategorie, Glutenfrei-Status, Bild-URL).
4. `tw_calendar_events` – Lokale Familien-Termine in Supabase.
5. `tw_member_logins` – Persönliche Benutzername-/Passwort-Logins für einzelne Familienmitglieder.
6. `tw_offers_cache` – Zwischenspeicher für aktuelle Angebote.

*(Hinweis: Falls früher eine Tabelle `tw_oauth_connections` angelegt wurde, wird diese nicht mehr benötigt und kann gelöscht werden.)*

### Schritt 3: Umgebungsvariablen in Vercel / `.env.local` setzen

| Variable | Pflicht | Beschreibung |
| :--- | :---: | :--- |
| `SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_URL` | Ja | Projekt-URL deiner Supabase-Instanz (`https://...supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Ja | Öffentlicher Anon-Key für Supabase Realtime Live-Sync |
| `SUPABASE_SERVICE_ROLE_KEY` | Ja | Geheimer Service-Role-Key (nur serverseitig in API-Routen) |
| `OAUTH_STATE_SECRET` | **Ja** | **Wichtig:** Dient als geheimer Signatur-Schlüssel für interne Session-, Member- und Eltern-PIN-Tokens (`tws_`, `twm_`, `twa_`). Nicht löschen! |
| `GEMINI_API_KEY` | Optional | Aktiviert KI-Rezeptvorschläge (`/api/recipes`) und MHD-Erkennung (`/api/mhd-ai`) |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` / `GOOGLE_PRIVATE_KEY` | Optional | Nur falls ein freigegebener Google-Kalender per Service Account angebunden werden soll |

*(Alle alten Variablen wie `GOOGLE_OAUTH_CLIENT_ID`, `MICROSOFT_OAUTH_CLIENT_ID` oder `NEXT_PUBLIC_ENABLE_OAUTH` können vollständig entfernt werden.)*

### Schritt 4: Lokal testen & deployen
```bash
npm install
npm run build
npm run start
```
Für Vercel genügt ein Push in dein verbundenes Git-Repository. Prüfe nach dem Deployment:
* Ein Aufruf von `/api/oauth/start` muss **HTTP 404** liefern.
* `/datenschutz` und `/nutzungsbedingungen` zeigen jeweils die richtige Seite an.

---

## 4. Ersteinrichtung & Benutzerkonten

### 4.1 Neues Familien-Konto anlegen
1. Öffne die Startseite der Touchwall.
2. Wähle **Neues Familien-Konto erstellen**.
3. Vergib eine **Familien-ID** (z. B. `richters`), einen Anzeigenamen (z. B. `Familie Richter`) und ein sicheres **Haupt-Passwort**.
4. **Wichtig:** Notiere dir den angezeigten **Wiederherstellungscode** (`TW-XXXX-XXXX-XXXX`) sicher – damit kannst du dein Passwort jederzeit zurücksetzen.

### 4.2 Familienmitglieder & Persönliche Logins einrichten
1. Öffne links im Menü den Bereich **Konten** (`SettingsSection`).
2. Lege unter **Familienmitglieder** alle Personen an und wähle jeweils die Rolle:
   * **Eltern / Admin:** Darf alle Einstellungen, Eltern-Termine, Mitglieder und Skill-Board-Ränge verwalten.
   * **Kind:** Kann eigene Aufgaben abhaken, XP sammeln und den Vorrat nutzen, aber keine Einstellungen oder Eltern-Termine löschen.
3. Optional: Weise jedem Mitglied einen eigenen **Benutzernamen + PIN/Passwort** zu. Damit kann sich jede Person oben rechts direkt anmelden.

### 4.3 Eltern-PIN aktivieren
1. Gehe zu **Konten → Sicherheit & Eltern-PIN**.
2. Lege eine mindestens 4-stellige **Eltern-PIN** fest.
3. Ab sofort sind geschützte Bereiche gesperrt, bis ein Elternteil oben rechts die PIN eingibt (bleibt automatisch für die eingestellte Sitzungsdauer entsperrt).

---

## 5. Bedienungsanleitung: Alle Module im Alltag

### 5.1 Vorrat & Mülleimer
* **Artikel einbuchen:** Klicke auf **+ Einbuchen**, gib Name, Stückzahl (z. B. `2x`), Lagerort (Kühlschrank, Vorratsschrank, Gefrierfach etc.), Kategorie und optional das **MHD** ein.
* **Ansichten wechseln:** Wechsle oben zwischen **Excel-Liste**, **Gruppen** und **Kacheln** oder filtere nach Lagerort, Kategorie, Suchbegriff und **Glutenfrei (`GF`)**.
* **Verbrauchen & Mülleimer:** Ausgebuchte Artikel landen zuerst im **Mülleimer** (inkl. Grund wie „Aufgegessen“ oder „Abgelaufen“). Von dort lassen sie sich wiederherstellen oder endgültig löschen – dein aktiver Bestand bleibt dabei geschützt.
* **Rezepte & Angebote:** Über die Tabs **Rezepte** und **Angebote** generiert die App passende Kochideen direkt aus deinem aktuellen Bestand (mit Priorität auf bald ablaufende Lebensmittel).

### 5.2 Kalender
* **Termine anlegen:** Klicke auf das **+**-Symbol oder direkt auf einen Tag. Wähle Titel, Datum, Uhrzeit (oder „Ganztägig“), zuständiges Mitglied und Erinnerungszeit.
* **Ansichten:** Oben rechts kannst du zwischen **1 Woche**, **2 Wochen**, **4 Wochen** und **Jahreswand** umschalten sowie nach einzelnen Personen oder **Alle** filtern.
* **ICS-Kalender einbinden:** Unter **Konten** kannst du pro Mitglied schreibgeschützte `.ics`-Kalender-Links (z. B. Feiertage, Müllabfuhr, Verein) hinterlegen.

### 5.3 Schule & WebUntis
1. Öffne links **Schule**.
2. Wähle das Kind aus und trage unter **WebUntis verbinden** die Zugangsdaten (Server, Schule, Benutzer/Secret) ein.
3. Klicke auf **Synchronisieren** – der Stundenplan inklusive Vertretungen wird geladen und über alle Geräte hinweg synchronisiert.

### 5.4 Aufgaben & Einkauf (Todoist)
* **Einkaufsliste:** Artikel können direkt an der Wand oder unterwegs über Pocket hinzugefügt und abgehakt werden.
* **Todoist-Anbindung:** Hinterlege unter **Konten** deinen persönlichen Todoist-API-Token, um Projekte und Aufgaben direkt auf der Touchwall anzuzeigen und abzuhaken.

### 5.5 Skill-Board (Quest-System)
* Kinder und Eltern können tägliche oder einmalige Quests erledigen und dafür **XP** sammeln.
* Fortschritte und Level werden unten links im Profil-Badge angezeigt.
* Das Zurücksetzen von Punkten oder Anpassen der Ränge ist ausschließlich mit **Eltern-Rechten** möglich.

---

## 6. Touchwall Pocket (Smartphone-App)

Die mobile Ansicht erreichst du unter **`https://deine-domain.de/pocket`** (am besten über „Zum Startbildschirm hinzufügen“ als Web-App auf dem Handy speichern).

* **Einloggen:** Melde dich mit deiner Familien-ID und deinem persönlichen Login an (oder scanne den Einladungs-QR-Code unter **Handy-Einladung** auf der Touchwall).
* **Mobiler Barcode-Scanner:**
  1. Öffne den **Scanner**-Tab.
  2. Halte den Barcode vor die Kamera – bereits bekannte Produkte werden sofort aus deiner `products`-Tabelle (oder OpenFoodFacts) samt Foto, Lagerort und Glutenfrei-Status erkannt.
  3. Optional: Scanne per **MHD-Kamera** das Mindesthaltbarkeitsdatum direkt von der Verpackung ab.
  4. Speichern – der Artikel erscheint dank **Live-Sync** innerhalb von Sekunden auf der Touchwall.
* **Unterwegs einkaufen:** Nutze die Tabs **Einkauf**, **Agenda** und **Aufgaben** für schnellen Zugriff im Supermarkt.

---

## 7. Diagnose, Backup & Notfall-Wiederherstellung

### 7.1 System-Diagnose ausführen
1. Gehe auf der Touchwall zu **Konten → Server-URL & Diagnose**.
2. Der Server-Endpunkt ist fest auf `/api/cloud (Supabase)` eingestellt.
3. Klicke auf **Testen**. Du siehst sofort:
   * `supabaseConnected: true`
   * `realtimeBroadcastReady: true`
   * `pantryStockInTable` & `pantryTrashInTable` (aktuelle Anzahl in Supabase)
   * `productCatalogEntries` (Anzahl gespeicherter Barcodes in `products`)

### 7.2 Regelmäßiges JSON-Backup erstellen (Empfohlen)
1. Öffne **Konten → Backup**.
2. Klicke auf **JSON Export**, um eine vollständige lokale Sicherung (inkl. Vorrat, MHD, Einstellungen und Kalender-Zuordnungen) herunterzuladen.
3. Über **JSON Import** lässt sich jeder gespeicherte Stand jederzeit wiederherstellen.

### 7.3 Notfall-Wiederherstellung des Vorrats aus `products` (SQL)
Sollte `tw_pantry_items` jemals leer sein, lassen sich alle bisher gescannten Produkte jederzeit im **Supabase SQL Editor** aus der `products`-Tabelle zurückholen (ersetze `'richters'` ggf. durch deine `account_id`):

```sql
INSERT INTO public.tw_pantry_items (
  account_id, id, status, name, barcode, quantity, location, category,
  gluten_free, expiry_date, custom_emoji, image_url, reason, reason_label,
  added_at, added_timestamp, trashed_at, trashed_timestamp, from_mobile, updated_at, extra
)
SELECT
  'richters',
  'restore_' || p.barcode,
  'stock',
  COALESCE(NULLIF(p.name, ''), 'Produkt'),
  p.barcode,
  CASE
    WHEN COALESCE(p.quantity, '') ~ '^[0-9]+$' THEN p.quantity || 'x'
    ELSE COALESCE(NULLIF(p.quantity, ''), '1x')
  END,
  COALESCE(NULLIF(p.location, ''), 'fridge'),
  COALESCE(NULLIF(p.category, ''), 'produce'),
  COALESCE(NULLIF(p.gluten_free, ''), 'auto'),
  '', '', COALESCE(p.image_url, ''), '', '',
  to_char(COALESCE(p.updated_at, now()), 'YYYY-MM-DD'),
  (extract(epoch FROM COALESCE(p.updated_at, now())) * 1000)::bigint,
  '', 0, false,
  (extract(epoch FROM now()) * 1000)::bigint,
  '{}'::jsonb
FROM public.products p
ON CONFLICT (account_id, id) DO NOTHING;
```

---

## 8. Häufige Fragen & Fehlerbehebung

* **Live-Sync aktualisiert nicht sofort:** Prüfe in der Diagnose, ob `realtimeBroadcastReady: true` ist (benötigt `NEXT_PUBLIC_SUPABASE_ANON_KEY` in Vercel). Ein Klick auf das **Live-Sync**-Badge oben erzwingt einen sofortigen Abgleich.
* **„Zu viele Anfragen“ (HTTP 429):** Das eingebaute Rate-Limiting greift bei sehr vielen Login-, KI- oder Scan-Anfragen innerhalb kurzer Zeit. Warte kurz ab (die Sperrzeit wird automatisch zurückgesetzt).
* **Ein Bereich zeigt eine Fehlerseite:** Durch die neuen `error.tsx`-Grenzen stürzt nicht mehr die ganze App ab. Klicke einfach auf **Erneut versuchen** oder **Neu laden**.
* **Alte OAuth-Dateien noch im Projekt:** Falls der Ordner `app/api/oauth` lokal noch existiert, entferne ihn einmalig mit `rm -rf app/api/oauth`.

