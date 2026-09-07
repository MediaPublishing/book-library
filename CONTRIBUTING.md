# Contributing

Bug reports and focused pull requests are welcome. Please avoid attaching copyrighted book files, private vault data, API keys or personal storage links.

## Local checks

```bash
npm ci
npm run lint
npm test
npm run typecheck
npm run build
npm run package:release
npm run check:submission
```

Keep user-facing text available in German and English, preserve the local-first default and add tests for behavior changes. Production bundles belong in GitHub releases; do not commit the root `main.js`.

The minimum supported Obsidian version is 1.7.2 because Book Library awaits the Promise-based `Workspace.revealLeaf()` API introduced in that release line. `npm run check:submission` validates `manifest.json`, `versions.json`, release assets and the required disclosures separately from the TypeScript lint pass.
