# Privacy

Book Library is local-first. It does not include telemetry, analytics, crash reporting or account creation.

## Stored locally

- Plugin settings and API keys stay in Obsidian plugin data on your device.
- Catalog notes, indexes and generated Markdown stay in your vault.
- The ebook index records relative file locations and SHA-256 hashes to identify copies. The scan cache and audiobook records can include absolute paths. Keep these files private when sharing a vault.
- Media files remain at their original location; scanning reads metadata but does not move or upload media.

## Files outside the vault

Book Library is a desktop-only plugin because it can index folders outside the vault. It reads only the book and audiobook locations the user selects. It may read EPUB/PDF metadata, embedded covers and audiobook file metadata from those locations. It does not modify, move or upload the source media. Generated notes and indexes are written to configured folders inside the vault.

## Optional network access

- **Metadata/covers:** when enabled, title, author or ISBN may be sent to Open Library and Google Books.
- **AI wiki:** selected text chunks plus up to six locally approved catalog targets and their match reasons may be sent to the configured provider (Codex CLI, Claude CLI, OpenCode, OpenRouter or a local command).
- **AI covers:** title, author and category hints may be sent to OpenAI when you explicitly start a batch.
- **Source links:** opening an external link follows the destination's privacy policy.
- **Optional checkout:** choosing the Pro-upgrade action may open a configured Stripe payment link or send a request to a configured checkout endpoint. Book Library does not receive card details.

No optional network call happens until you run the matching action. Disable metadata fetching or leave providers off for a fully offline workflow.

Book Library does not install dependencies, download executable code, update itself or run advertising. CLI providers are invoked only when the user selects and configures them; their own privacy terms apply.

## Secrets

API keys are stored only in local Obsidian plugin settings and sent only to the configured provider. Do not commit vault indexes containing private URLs.
