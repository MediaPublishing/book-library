<p align="center">
  <img src="assets/brand/logo.svg" alt="Book Library for Obsidian" width="200">
</p>

<p align="center">
  <strong>Lokale Bücher und Audiobooks als vernetzte Obsidian-Bibliothek.</strong><br>
  <strong>Turn local books and audiobooks into a connected Obsidian library.</strong>
</p>

<p align="center">
  <a href="#deutsch">Deutsch</a> · <a href="#english">English</a> · <a href="https://obsidian-book-library.pages.dev/">Landingpage</a> · <a href="https://github.com/MediaPublishing/book-library/releases">Releases</a>
</p>

## Screenshots

### Bücher / Books

![Book Library Bücheransicht mit Covers, Filtern und Kategorien](site/assets/library-books.png)

### Audiobooks

![Book Library Audiobook-Ansicht mit Covers, Filtern und Ablageinformationen](site/assets/library-audiobooks.png)

---

## Deutsch

Book Library verwandelt lokale EPUB-, PDF- und Audiobook-Ordner in eine durchsuchbare Obsidian-Bibliothek. Das Plugin erstellt lesbare Katalognotizen mit Covers, Synopsen, Quellenlinks, verwandten Büchern und Themen. Deine Mediendateien bleiben an ihrem ursprünglichen Speicherort.

### Funktionen

- Inkrementeller Scan für EPUB- und PDF-Dateien.
- Lokaler Audiobook-Index für M4A, M4B, MP3, FLAC, OGG, Opus, WAV und AAC.
- Einheitliche Detailansicht für Bücher und Audiobooks mit Cover, Beschreibung, Ratings und belegten Rezensionen.
- Lokale, erklärbare Relevanzsuche über Titel, Autor, Kategorien, Themen, Tags, Beschreibungen und Synopsen.
- Automatische Audiobook-Anreicherung über öffentliche Buchquellen; vorhandene lokale Daten haben Vorrang.
- Lesbare Katalognotizen statt Hash-Dateinamen.
- Covers aus eingebetteten Dateien, Open Library oder Google Books.
- EPUB-zu-Markdown-Konvertierung.
- Erklärbare verwandte Bücher aus Autor, Kategorie, Thema und kontrollierter semantischer Relevanz.
- Optionale AI-Workflows für Themen-Wikis und Cover-Generierung.
- Lokale Pfade, Web-URLs, Cloud-Ordner und private Ablage-Links.
- Keine Telemetrie. Externe Dienste sind optional und müssen bewusst aktiviert werden.

### Installation

1. Lade [Book Library 0.8.0](https://obsidian-book-library.pages.dev/download/book-library-0.8.0.zip) herunter.
2. Entpacke das ZIP.
3. Kopiere `main.js`, `manifest.json` und `styles.css` nach:

   ```text
   <Vault>/.obsidian/plugins/book-library/
   ```

4. Aktiviere **Book Library** unter **Einstellungen → Community-Plugins** in Obsidian.

Bis zur Aufnahme in das Community-Plugin-Verzeichnis ist dies eine manuelle Installation. Book Library installiert und aktualisiert weder sich selbst noch andere Programme.

Upgrade-Hinweis für 0.7.9: Die internen Befehls-IDs wurden für die Community-Plugin-Regeln bereinigt. Falls du Book-Library-Befehle eigenen Hotkeys zugewiesen hast, weise diese nach dem Update einmal neu zu.

### Schnellstart

Neue Installationen scannen offline. Vorhandene Einstellungen bleiben beim Update erhalten. Prüfe vor dem Scan unter **Metadaten und Covers abrufen**, ob du öffentliche Buchdienste nutzen möchtest. Ein erneuter Scan nach dem Aktivieren berücksichtigt auch bisher rein lokal erfasste Titel innerhalb des eingestellten Limits.

1. Starte **Bibliothek einrichten** oder öffne **Setup** in der Bibliotheksansicht.
2. Wähle deinen Buchordner und optional einen Audiobook-Ordner.
3. Prüfe Sprache und Detailanzeige.
4. Starte die Indexierung und kontrolliere die Zusammenfassung.
5. Lade fehlende Covers zuerst über die kostenlosen Quellen nach.
6. Aktiviere AI-Workflows nur für die gewünschten Bücher und mit einem festgelegten Budget.

Wenn Titel, Autoren oder Beschreibungen fehlerhafte Zeichen wie `&amp;`, `ï»¿` oder HTML-Fragmente enthalten, führe **Metadaten-Textkodierung reparieren** über die Obsidian-Befehlspalette aus. Ersetzte Katalogdateien werden archiviert und nicht gelöscht.

Bytegleiche E-Books erscheinen als ein Titel. Unter **Technische Details** siehst du die Datei und ihre Kopien relativ zum Buchordner. Fehlt das Original, prüft das Plugin die Kopien anhand ihrer SHA-256-Prüfsumme und öffnet die erste passende Datei mit gleicher Endung. Andere Ausgaben mit abweichendem Inhalt bleiben getrennt. Ein Scan verschiebt oder löscht keine Originale.

### AI und Datenschutz

Die lokale Indexierung funktioniert ohne AI-Dienst. Metadaten und Covers können über öffentliche Buch-APIs ergänzt werden. AI-Wikis und AI-Covers sind optional und erfordern eine eigene Provider-Konfiguration. Bei einem AI-Wiki werden der ausgewählte Buchabschnitt sowie höchstens sechs lokal geprüfte Katalogziele mit ihren Begründungen an den konfigurierten Provider gesendet. Weitere Details stehen in [PRIVACY.md](PRIVACY.md).

### Berechtigungen, externe Dateien und Dienste

- **Außerhalb des Vaults:** Das Desktop-Plugin liest nur die von dir ausgewählten Buch- und Audiobook-Ordner außerhalb des Vaults. Es verschiebt oder lädt diese Mediendateien nicht hoch. Erzeugte Kataloge, Covers, Markdown-Dateien und Einstellungen bleiben im Vault beziehungsweise im lokalen Plugin-Datenordner.
- **Öffentliche Metadaten:** Ein von dir gestarteter Scan kann Titel, Autor oder ISBN an Open Library und Google Books senden. Amazon- und Goodreads-Seiten werden nur als Such- oder Quellenlink in deinem Browser geöffnet.
- **Optionale AI:** Je nach deiner Einstellung werden ausgewählte Inhalte an OpenRouter, OpenAI oder ein von dir konfiguriertes lokales/CLI-basiertes Modell übergeben. Ohne aktivierten Provider findet keine AI-Anfrage statt.
- **Optionale Bezahlung:** Der Befehl für das Pro-Upgrade öffnet nur einen konfigurierten Stripe-Zahlungslink oder ruft einen konfigurierten Checkout-Endpunkt auf. Das Plugin verarbeitet keine Zahlungsdaten und verlangt kein Konto für die lokale Bibliothek.
- **Keine Telemetrie:** Das Plugin enthält keine Analytics, Werbung, Crash-Berichte oder Hintergrund-Telemetrie.

### Wie Suche und Wiki-Verlinkung funktionieren

Die Suche läuft vollständig lokal und ohne externen Embedding-Dienst. Sie normalisiert deutsche und englische Suchbegriffe, gewichtet Titel und Autor besonders stark und bezieht Kategorien, Themen, Tags, Beschreibungen und Synopsen in das Relevanz-Ranking ein. Das ist ein nachvollziehbares semantisch angereichertes Relevanz-Ranking auf Basis der vorhandenen Metadaten, noch kein neuronaler Vektorindex.

Für Wiki-Links bildet Book Library zuerst eine Kandidatenliste aus bereits vorhandenen Katalogeinträgen. Ein Buch braucht mindestens ein starkes Signal: gleicher Autor, gemeinsame Kategorie, gemeinsames Thema oder eine begriffliche Überschneidung innerhalb von Kategorie oder Thema. Beschreibungen und Titel dürfen die Reihenfolge verbessern, erzeugen aber allein keinen Link. Maximal sechs geprüfte Ziele werden mit Begründung an den optionalen AI-Workflow übergeben; alle erkannten Abschnitte „Verwandte Bücher“ werden danach entfernt und durch genau eine kontrollierte Whitelist ersetzt. In diesem Buch-Querverweisabschnitt kann die AI daher keine nicht vorhandenen Katalogziele erfinden; normale Konzeptlinks in anderen Abschnitten bleiben bewusst erhalten.

Als nächste Ausbaustufe ist ein optionaler lokaler Vektorindex geplant: Passage-zu-Passage-Ähnlichkeit, robuste Beziehungen zwischen ganzen Publikationen, automatische Themencluster und ein Literaturreferenz-Abgleich mit dem eigenen Katalog. Der technische Vorschlag mit Datenschutzgrenzen und Abnahmekriterien steht in [docs/SEMANTIC-ROADMAP.md](docs/SEMANTIC-ROADMAP.md).

---

## English

Book Library turns local EPUB, PDF and audiobook folders into a searchable Obsidian library. The plugin creates readable catalog notes with covers, synopses, source links, related books and topics. Your media files stay in their original storage location.

### Features

- Incremental scanning for EPUB and PDF files.
- Local audiobook index for M4A, M4B, MP3, FLAC, OGG, Opus, WAV and AAC.
- One consistent detail view for books and audiobooks, including cover, description, ratings and sourced reviews.
- Local, explainable relevance search across title, author, categories, themes, tags, descriptions and synopses.
- Automatic audiobook enrichment through public book sources; existing local data takes precedence.
- Readable catalog notes instead of hash filenames.
- Covers from embedded files, Open Library or Google Books.
- EPUB-to-Markdown conversion.
- Explainable related books from author, category, theme and controlled semantic relevance.
- Optional AI workflows for topic wikis and cover generation.
- Local paths, web URLs, cloud folders and private storage links.
- No telemetry. External services are optional and must be enabled deliberately.

### Installation

1. Download [Book Library 0.8.0](https://obsidian-book-library.pages.dev/download/book-library-0.8.0.zip).
2. Unzip the archive.
3. Copy `main.js`, `manifest.json` and `styles.css` to:

   ```text
   <Vault>/.obsidian/plugins/book-library/
   ```

4. Enable **Book Library** under **Settings → Community plugins** in Obsidian.

Until Book Library is accepted into the community plugin directory, this is a manual installation. Book Library never installs or updates itself or other software.

Upgrade note for 0.7.9: Internal command IDs were cleaned up for the community-plugin rules. If you assigned custom hotkeys to Book Library commands, assign them once again after updating.

### Quick start

New installations scan offline. Updates keep existing settings. Before scanning, check **Fetch metadata and covers** to choose whether to use public book services. Enabling it and rescanning also covers previously local-only titles within the configured lookup limit.

1. Run **Set up library** or open **Setup** in the library view.
2. Choose your book folder and, optionally, an audiobook folder.
3. Review the language and detail-display settings.
4. Start indexing and check the completion summary.
5. Fetch missing covers from the free sources first.
6. Enable AI workflows only for the books you choose and with a defined budget.

If titles, authors or descriptions contain broken entities such as `&amp;`, `ï»¿` or HTML fragments, run **Repair metadata text encoding** from the Obsidian command palette. Superseded catalog files are archived rather than deleted.

Byte-identical ebooks appear as one title. **Technical details** lists the file and its copies relative to the book folder. If the original is missing, the plugin verifies copies by SHA-256 and opens the first match with the same file extension. Editions with different contents stay separate. Scanning never moves or deletes your originals.

### AI and privacy

Local indexing works without an AI service. Metadata and covers can be enriched through public book APIs. AI wikis and AI covers are optional and require your own provider configuration. For an AI wiki, the selected book section and up to six locally approved catalog targets with their reasons are sent to the configured provider. See [PRIVACY.md](PRIVACY.md) for details.

### Permissions, external files and services

- **Outside the vault:** The desktop plugin reads only the book and audiobook folders you select outside the vault. It does not move or upload those media files. Generated catalogs, covers, Markdown files and settings remain in the vault or the local plugin data directory.
- **Public metadata:** A scan you start may send title, author or ISBN to Open Library and Google Books. Amazon and Goodreads are opened only as search or source links in your browser.
- **Optional AI:** Depending on your settings, selected content is sent to OpenRouter, OpenAI or a local/CLI-based model you configure. No AI request occurs without an enabled provider.
- **Optional payment:** The Pro-upgrade command only opens a configured Stripe payment link or calls a configured checkout endpoint. The plugin does not process payment details and the local library requires no account.
- **No telemetry:** The plugin contains no analytics, advertising, crash reporting or background telemetry.

### How search and wiki linking work

Search runs entirely locally without an external embedding service. It normalizes German and English terms, gives title and author the strongest weights, and includes categories, themes, tags, descriptions and synopses in the relevance ranking. This is explainable, semantically enriched relevance ranking over the available metadata, not yet a neural vector index.

For wiki links, Book Library first builds a candidate list from catalog entries that already exist. A book needs at least one strong signal: the same author, a shared category, a shared theme, or a conceptual term overlap inside a category or theme. Descriptions and titles may improve ranking but can never create a link by themselves. Up to six approved targets and their reasons are passed to the optional AI workflow; every recognized “Related books” section is then removed and replaced by one controlled whitelist. The AI therefore cannot invent missing catalog targets inside that book cross-reference section; ordinary concept links elsewhere remain intact by design.

The next planned layer is an optional local vector index for passage-to-passage similarity, robust publication relationships, automatic topic clusters and citation matching against the local catalog. The technical proposal, privacy boundaries and acceptance criteria are documented in [docs/SEMANTIC-ROADMAP.md](docs/SEMANTIC-ROADMAP.md).

---

## Obsidian Desktop-Test / Desktop test

Vor jeder Veröffentlichung über einen v-Tag testet GitHub Actions das fertige ZIP in einem temporären macOS-Profil. Der Test prüft Import, Dubletten, Konvertierung, den Schutz eigener Notizen und die Wiederherstellung nach einem Neustart. Ein Fehler stoppt die Veröffentlichung. Der manuelle Start des Release-Workflows führt nur den Desktop-Test aus.

Before publishing a v-tag, GitHub Actions tests the packaged ZIP in a temporary macOS profile. The check covers import, duplicates, conversion, personal notes and recovery after restart. A failure blocks publication. A manual run of the Release workflow runs the desktop test only.

Lokal mit Obsidian Desktop und Pandoc auf macOS / Locally on macOS with Obsidian Desktop and Pandoc

```bash
python3 scripts/desktop-test/run.py
```

## Entwicklung / Development

```bash
npm install
npm run lint
npm test
npm run typecheck
npm run build
npm run package:release
npm run check:submission
```

Die CI führt dieselben Prüfungen bei jedem Push und Pull Request aus. Ein `v*`-Tag startet die Release-Pipeline und veröffentlicht `main.js`, `manifest.json` und `styles.css` einzeln sowie das passende ZIP mit Prüfsummen.

CI runs the same checks on every push and pull request. A `v*` tag starts the release pipeline and publishes `main.js`, `manifest.json` and `styles.css` individually, plus the matching ZIP and checksums.

Aktuelle Version / Current release: **0.8.0**<br>
Lizenz / License: **MIT**
