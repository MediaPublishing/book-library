import { describe, expect, it } from "vitest";
import { execFile } from "child_process";
import { promisify } from "util";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import JSZip from "jszip";
import { makeEpub } from "./fixtures/conversion-epub";
import { convertEpubToMarkdown } from "../src/conversion";

const execFileAsync = promisify(execFile);

async function hasPandoc(): Promise<boolean> {
  try {
    await execFileAsync("pandoc", ["--version"]);
    return true;
  } catch {
    return false;
  }
}

const pandocInstalled = await hasPandoc();

describe("conversion", () => {
  it.skipIf(!pandocInstalled)("keeps two editions and an existing personal note with the same basename", async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "bl-editions-"));
    const personal = path.join(root, "Book.md");
    fs.writeFileSync(personal, "My notes");
    const outputs = new Set<string>();
    for (const edition of ["A", "B"]) {
      const dir = path.join(root, edition);
      fs.mkdirSync(dir);
      const input = path.join(dir, "Book.epub");
      const zip = await JSZip.loadAsync(await makeEpub());
      zip.file("OEBPS/c.xhtml", '<html xmlns="http://www.w3.org/1999/xhtml"><body><p>Edition ' + edition + '</p></body></html>');
      fs.writeFileSync(input, await zip.generateAsync({ type: "nodebuffer" }));
      const result = await convertEpubToMarkdown(input, root);
      expect(fs.readFileSync(personal, "utf8")).toBe("My notes");
      expect(fs.readFileSync(result.outputPath, "utf8")).toContain("Edition " + edition);
      outputs.add(result.outputPath);
    }
    expect(outputs.size).toBe(2);
  });

  it.skipIf(!pandocInstalled)("konvertiert EPUB zu Markdown mit Pandoc", async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "bl-conv-"));
    const input = path.join(root, "Buch.epub");
    const output = path.join(root, "out");
    fs.writeFileSync(input, await makeEpub());
    const result = await convertEpubToMarkdown(input, output);
    expect(fs.existsSync(result.outputPath)).toBe(true);
    const content = fs.readFileSync(result.outputPath, "utf8");
    expect(content).toContain("Kapitel Eins");
    expect(result.tool).toBe("pandoc");
  });
});
