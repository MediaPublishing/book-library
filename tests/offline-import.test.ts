import { afterEach, describe, expect, it, vi } from "vitest";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { makeEpub } from "./fixtures/conversion-epub";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { App, Command, PluginManifest } from "obsidian";
import { FileSystemAdapter } from "./mocks/obsidian";
import BookLibrary from "../src/main";
import { MetadataProvider } from "../src/metadata";
import { LibraryIndexer } from "../src/indexer";
import { DEFAULT_SETTINGS } from "../src/types";

function fixture() {
  const vault = realpathSync(mkdtempSync(join(tmpdir(), "bl-offline-")));
  const books = join(vault, "books");
  const audio = join(vault, "audio");
  const catalog = join(vault, "_catalog");
  const index = join(catalog, ".book-library-index.json");
  mkdirSync(books);
  mkdirSync(audio);
  const app = {
    vault: { adapter: Object.assign(new FileSystemAdapter(vault), {
      exists: async (file: string) => existsSync(join(vault, file)),
      read: async (file: string) => readFileSync(join(vault, file), "utf8"),
      write: async (file: string, text: string) => writeFileSync(join(vault, file), text),
    }) },
    workspace: { getLeavesOfType: () => [], on: vi.fn() },
  } as unknown as App;
  async function start(saved = {}) {
    const plugin = new BookLibrary(app, {} as PluginManifest);
    const commands = new Map<string, Command>();
    Object.assign(plugin, {
      app, addStatusBarItem: () => ({ setText: vi.fn() }), registerEvent: vi.fn(),
      addCommand: (command: Command) => commands.set(command.id, command),
      loadData: () => Promise.resolve({ libraryPath: books, audiobookLibraryPath: audio, ...saved }),
    });
    await plugin.onload();
    return { plugin, run: async (id: string) => {
      const command = commands.get(id);
      if (!command?.callback) throw new Error("Missing command " + id);
      await command.callback();
    } };
  }
  return { vault, books, audio, catalog, index, start };
}

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe("offline import through the registered plugin commands", () => {
  let pandoc = false;
  try { execFileSync("pandoc", ["--version"]); pandoc = true; } catch { /* optional */ }
  it.skipIf(!pandoc)("converts a verified copy and preserves the existing Markdown across a restart", async () => {
    const f = fixture();
    const epub = await makeEpub();
    const primary = join(f.books, "A.epub");
    writeFileSync(primary, epub);
    writeFileSync(join(f.books, "B.epub"), epub);
    const { run } = await f.start();
    await run("scan-library");
    renameSync(primary, primary + ".saved");
    mkdirSync(join(f.vault, "_books"));
    const personal = join(f.vault, "_books", "B.md");
    writeFileSync(personal, "My notes");
    await run("convert-books-to-markdown");
    const [restored] = (await f.start()).plugin.getBooks();
    expect(readFileSync(personal, "utf8")).toBe("My notes");
    expect(restored.markdownPath).toBe("_books/B (2).md");
    renameSync(f.index, f.index + ".saved");
    const recovery = await f.start();
    await recovery.run("scan-library");
    expect(recovery.plugin.getBooks()[0].markdownPath).toBe(restored.markdownPath);
    expect(readFileSync(join(f.vault, restored.markdownPath), "utf8")).toContain("Kapitel Eins");
  });

  it("counts a byte-identical copy once but keeps a different edition with the same filename", async () => {
    const f = fixture();
    for (const dir of ["A", "B", "C"]) {
      mkdirSync(join(f.books, dir));
      writeFileSync(join(f.books, dir, "Title.pdf"), dir === "C" ? "other" : "first");
    }
    const lookup = vi.spyOn(MetadataProvider.prototype, "fetchByTitleAuthor").mockResolvedValue(null);
    const { plugin } = await f.start({ fetchMetadata: true });
    expect(await plugin.scanLibrary()).toMatchObject({ indexed: 2, duplicates: 1 });
    expect(lookup).toHaveBeenCalledTimes(2);
    expect(plugin.getBooks()).toHaveLength(2);
    const copy = plugin.getBooks().find(book => book.file === "A/Title.pdf");
    expect(copy).toMatchObject({ alternateFiles: ["B/Title.pdf"] });
    expect(new Set(plugin.getBooks().map(book => book.catalogPath)).size).toBe(2);
    expect(readFileSync(join(f.catalog, copy!.catalogPath!), "utf8")).not.toContain(f.books);
    expect(await plugin.scanLibrary()).toMatchObject({ indexed: 0, duplicates: 1 });
    expect(lookup).toHaveBeenCalledTimes(2);
  });

  it("uses only a verified remaining copy for open and reveal, then refreshes its source list", async () => {
    const f = fixture();
    const first = join(f.books, "A.pdf");
    const second = join(f.books, "B.pdf");
    const backup = join(f.books, "copies", "C.pdf");
    mkdirSync(join(f.books, "copies"));
    for (const file of [first, second, backup]) writeFileSync(file, "first");
    await (await f.start()).run("scan-library");
    const { plugin, run } = await f.start();
    const book = plugin.getBooks()[0];
    expect(book).toMatchObject({ file: "A.pdf", alternateFiles: ["B.pdf", "copies/C.pdf"] });
    renameSync(first, first + ".saved");
    writeFileSync(second, "other");
    const openPath = vi.fn().mockResolvedValue("");
    vi.stubGlobal("window", { require: () => ({ shell: { openPath } }) });
    await plugin.openBookFile(book);
    await plugin.revealBookFolder(book);
    expect(openPath.mock.calls).toEqual([[backup], [join(f.books, "copies")]]);
    await run("scan-library");
    expect(plugin.getBookByHash(book.hash)).toMatchObject({ file: "copies/C.pdf", alternateFiles: [] });
    writeFileSync(backup, "wrong");
    await plugin.openBookFile(book);
    expect(openPath).toHaveBeenCalledTimes(2);
  });

  it("can open a configured file extension via an identical copy", async () => {
    const f = fixture();
    const file = join(f.books, "A.mobi");
    const copy = join(f.books, "Z.MOBI");
    for (const source of [file, copy]) writeFileSync(source, "one");
    const { plugin, run } = await f.start({ includeExtensions: ["mobi"] });
    await run("scan-library");
    renameSync(file, file + ".saved");
    const openPath = vi.fn().mockResolvedValue("");
    vi.stubGlobal("window", { require: () => ({ shell: { openPath } }) });
    await plugin.openBookFile(plugin.getBooks()[0]);
    expect(openPath).toHaveBeenCalledWith(copy);
  });

  it("keeps the previous index when one of several known sources becomes empty", async () => {
    const f = fixture();
    const file = join(f.books, "A.pdf");
    writeFileSync(file, "one");
    writeFileSync(join(f.books, "B.pdf"), "other");
    const { plugin, run } = await f.start();
    await run("scan-library");
    const saved = readFileSync(f.index);
    writeFileSync(file, "");
    expect((await plugin.scanLibrary()).status).toBe("failed");
    expect(readFileSync(f.index)).toEqual(saved);
    expect(plugin.getBooks()).toHaveLength(2);
  });

  it("preserves the existing source when adding an earlier-sorting copy", async () => {
    const f = fixture();
    writeFileSync(join(f.books, "Z.pdf"), "one");
    const { plugin, run } = await f.start();
    await run("scan-library");
    writeFileSync(join(f.books, "A.pdf"), "one");
    await run("scan-library");
    expect(plugin.getBooks()).toMatchObject([{ file: "Z.pdf", alternateFiles: ["A.pdf"] }]);
  });

  it("makes no provider lookup by default and respects a saved opt-in", async () => {
    const f = fixture();
    const lookup = vi.spyOn(MetadataProvider.prototype, "fetchByTitleAuthor").mockResolvedValue(null);
    writeFileSync(join(f.books, "Test - Writer.pdf"), "test");
    mkdirSync(join(f.audio, "Audio - Writer"));
    writeFileSync(join(f.audio, "Audio - Writer", "1.mp3"), "audio");
    const first = await f.start();
    await first.run("scan-library");
    await first.run("scan-audiobooks");
    expect(first.plugin.getBooks()).toHaveLength(1);
    expect(Object.values(first.plugin.getAudiobooks())).toHaveLength(1);
    expect(lookup).not.toHaveBeenCalled();
    await (await f.start({ fetchMetadata: true })).run("scan-library");
    expect(lookup).toHaveBeenCalledOnce();
  });

  it("restores a usable original from cache and a generated note after index loss", async () => {
    const f = fixture();
    const original = join(f.books, "Original.pdf");
    writeFileSync(original, "sample");
    const first = await f.start({ fetchMetadata: false });
    await first.run("scan-library");
    renameSync(f.index, f.index + ".saved");
    const second = await f.start({ fetchMetadata: false });
    await second.run("scan-library");
    const openPath = vi.fn().mockResolvedValue("");
    vi.stubGlobal("window", { require: () => ({ shell: { openPath } }) });
    await second.plugin.openBookFile(second.plugin.getBooks()[0]);
    expect(openPath).toHaveBeenCalledWith(original);
    expect(second.plugin.getBooks()[0]).toMatchObject({ file: "Original.pdf", size: 6 });
  });

  it("keeps manual audio records across folder scans and restarts", async () => {
    const f = fixture();
    const { plugin, run } = await f.start({ fetchMetadata: false });
    await plugin.saveManualAudiobook({ title: "Manual", author: "Author", synopsis: "Verified by owner" });
    writeFileSync(join(f.audio, "track.mp3"), "audio");
    await run("scan-audiobooks");
    const entries = Object.values((await f.start()).plugin.getAudiobooks());
    expect(entries).toHaveLength(2);
    expect(entries.find(a => a.sourceStatus === "manual")?.synopsis).toBe("Verified by owner");
  });

  it("opens an audiobook whose tracks live directly in the selected root", async () => {
    const f = fixture();
    writeFileSync(join(f.audio, "track.mp3"), "audio");
    const { plugin, run } = await f.start({ fetchMetadata: false });
    await run("scan-audiobooks");
    const openPath = vi.fn().mockResolvedValue("");
    vi.stubGlobal("window", { require: () => ({ shell: { openPath } }) });
    await plugin.openAudiobookSource(Object.values(plugin.getAudiobooks())[0]);
    expect(openPath).toHaveBeenCalledWith(f.audio);
  });

  it("keeps a damaged audio index available for recovery", async () => {
    const f = fixture();
    const target = join(f.vault, "_audiobooks", ".book-library-audiobook-index.json");
    mkdirSync(join(f.vault, "_audiobooks"));
    writeFileSync(target, "{incomplete");
    writeFileSync(join(f.audio, "track.mp3"), "audio");
    const { plugin } = await f.start({ fetchMetadata: false });
    expect((await plugin.scanAudiobooks()).status).toBe("failed");
    expect(readFileSync(target, "utf8")).toBe("{incomplete");
  });

  it("refuses to replace a personal README during audio import", async () => {
    const f = fixture();
    mkdirSync(join(f.vault, "_audiobooks"));
    const readme = join(f.vault, "_audiobooks", "README.md");
    writeFileSync(readme, "Personal note");
    writeFileSync(join(f.audio, "track.mp3"), "audio");
    const { plugin } = await f.start({ fetchMetadata: false });
    const result = await plugin.scanAudiobooks();
    expect(readFileSync(readme, "utf8")).toBe("Personal note");
    expect(result.status).toBe("failed");
    expect(plugin.getAudiobooks()).toEqual({});
  });

  it("retains the last complete index when the scan limit drops or the source is empty", async () => {
    const f = fixture();
    writeFileSync(join(f.books, "A.pdf"), "a");
    writeFileSync(join(f.books, "B.pdf"), "b");
    const { plugin, run } = await f.start({ fetchMetadata: false });
    await run("scan-library");
    const saved = readFileSync(f.index);
    plugin.settings.maxScanFiles = 1;
    expect((await plugin.scanLibrary()).status).toBe("failed");
    expect(readFileSync(f.index)).toEqual(saved);
    plugin.settings.libraryPath = f.audio;
    expect((await plugin.scanLibrary()).status).toBe("failed");
    expect(plugin.getBooks()).toHaveLength(2);
    expect(readFileSync(f.index)).toEqual(saved);
  });

  it("never publishes an interrupted scan over a complete catalog", async () => {
    const f = fixture();
    writeFileSync(join(f.books, "A.pdf"), "a");
    writeFileSync(join(f.books, "B.pdf"), "b");
    await (await f.start({ fetchMetadata: false })).run("scan-library");
    const saved = readFileSync(f.index);
    const indexer = new LibraryIndexer(new MetadataProvider(async () => ({ status: 404, text: "" })), {
      onProgress: progress => { if (progress.scanned === 1) indexer.cancel(); },
    });
    await expect(indexer.scan({
      ...DEFAULT_SETTINGS, language: "en", libraryPath: f.books, catalogDir: f.catalog,
      coversDir: join(f.catalog, "covers"), maxFiles: 2, fetchMetadata: false,
    })).rejects.toThrow(/cancel/i);
    expect(readFileSync(f.index)).toEqual(saved);
  });
});
