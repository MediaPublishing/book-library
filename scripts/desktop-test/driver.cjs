const { Plugin } = require("obsidian");
const fs = require("node:fs");
const path = require("node:path");
const read = file => fs.readFileSync(file, "utf8");
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

module.exports = class ReleaseTest extends Plugin {
  onload() {
    const vault = this.app.vault.adapter.getBasePath();
    if (vault !== process.env.BOOK_TEST_VAULT) return;
    const root = path.dirname(vault);
    fs.writeFileSync(path.join(root, "step"), "driver loaded");
    const finish = result => fs.writeFileSync(path.join(root, process.env.BOOK_TEST_PHASE + ".json"), JSON.stringify(result));
    this.app.workspace.onLayoutReady(() => {
      this.test(vault, root).then(() => finish({ ok: true }), error => finish({ error: String(error) }));
    });
  }

  async test(vault, root) {
    const verify = (ok, label) => { if (!ok) throw new Error(label); };
    const waitFor = async (check, label) => {
      for (let attempt = 0; attempt < 100; attempt++) {
        if (check()) return;
        await sleep(100);
      }
      throw new Error(label);
    };
    const app = this.app;
    await waitFor(() => app.commands.commands["book-library:scan-library"], "Plugin did not register");
    const plugin = app.plugins.plugins["book-library"];
    const books = path.join(root, "books");
    verify(plugin.manifest.version === process.env.BOOK_TEST_VERSION && !plugin.settings.fetchMetadata &&
      plugin.settings.libraryPath === books && plugin.settings.audiobookLibraryPath === path.join(root, "audio"), "Unexpected settings");
    const run = id => {
      fs.writeFileSync(path.join(root, "step"), id);
      return app.commands.commands["book-library:" + id].callback();
    };
    const index = path.join(vault, "_catalog/.book-library-index.json");
    await run("scan-library");
    await run("scan-audiobooks");
    await run("open-library");
    const records = plugin.getBooks();
    verify(records.length === 2 && records.find(b => b.file === "A/Archiv.epub")?.alternateFiles[0] === "B/Archiv.epub", "Duplicate grouping");
    verify(Object.keys(plugin.getAudiobooks()).length === 1, "Root audiobook");
    await waitFor(() => document.body.innerText.includes("Test Book A"), "Book not visible");
    if (process.env.BOOK_TEST_PHASE === "recovery") return;

    const original = path.join(books, "A/Archiv.epub");
    const personal = path.join(vault, "_books/Archiv.md");
    const before = read(personal);
    fs.renameSync(original, original + ".saved");
    try { await run("convert-books-to-markdown"); }
    finally { fs.renameSync(original + ".saved", original); }
    verify(read(personal) === before && new Set(records.map(b => b.markdownPath)).size === 2 &&
      records.every(b => /^_books\/Archiv \([23]\)\.md$/.test(b.markdownPath) &&
        read(path.join(vault, b.markdownPath)).includes("Kapitel Eins")), "Conversion or personal note");
    const old = read(index);
    plugin.settings.libraryPath = path.join(root, "empty");
    await run("scan-library");
    verify(read(index) === old, "Empty scan changed index");
    plugin.settings.libraryPath = books;
    const audio = path.join(vault, "_audiobooks/README.md");
    fs.renameSync(audio, audio + ".saved");
    fs.writeFileSync(audio, "Personal note");
    await run("scan-audiobooks");
    verify(read(audio) === "Personal note", "Audiobook note overwritten");
    fs.renameSync(audio, audio + ".tested");
    fs.renameSync(audio + ".saved", audio);
  }
};
