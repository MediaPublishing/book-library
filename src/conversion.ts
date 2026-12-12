import { execFile } from "child_process";
import * as fs from "fs";
import * as path from "path";
import { promisify } from "util";

const execFileAsync = promisify(execFile);

export interface ConversionResult {
  outputPath: string;
  tool: string;
  chars: number;
}

export async function findConversionTool(): Promise<string | null> {
  for (const tool of ["pandoc", "ebook-convert", "epub2md"]) {
    try {
      await execFileAsync(tool, ["--version"]);
      return tool;
    } catch {
      // nächste Option prüfen
    }
  }
  return null;
}

export async function convertEpubToMarkdown(
  inputPath: string,
  outputDir: string
): Promise<ConversionResult> {
  const tool = await findConversionTool();
  if (!tool) {
    throw new Error("Kein Konvertierungstool gefunden. Installiere Pandoc oder Calibre.");
  }
  fs.mkdirSync(outputDir, { recursive: true });
  const base = sanitize(path.basename(inputPath, path.extname(inputPath)));
  const destination = reserveDestination(outputDir, base, tool === "epub2md");
  const outputPath = tool === "epub2md" ? path.join(destination, "README.md") : destination;

  if (tool === "pandoc") {
    await execFileAsync("pandoc", [inputPath, "-t", "markdown_strict", "-o", outputPath, "--wrap=none"]);
  } else if (tool === "ebook-convert") {
    await execFileAsync("ebook-convert", [inputPath, outputPath]);
  } else if (tool === "epub2md") {
    await execFileAsync("epub2md", [inputPath, destination]);
  }
  const chars = countChars(outputPath);
  if (!chars) throw new Error("Conversion produced no Markdown");
  return { outputPath, tool, chars };
}

// A verified copy can share its basename with a personal note or another edition.
// Reserve the output atomically, including when two conversions run together.
function reserveDestination(outputDir: string, base: string, directory: boolean): string {
  const name = !base || /^\.+$/.test(base) ? "Book" : base;
  for (let number = 1; number <= 1000; number++) {
    const suffix = number === 1 ? "" : ` (${number})`;
    const target = path.join(outputDir, name + suffix + (directory ? "" : ".md"));
    try {
      if (directory) fs.mkdirSync(target);
      else fs.closeSync(fs.openSync(target, "wx"));
      return target;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    }
  }
  throw new Error("No available conversion destination");
}

function countChars(file: string): number {
  try {
    return fs.readFileSync(file, "utf8").length;
  } catch {
    return 0;
  }
}

function sanitize(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._ -]+/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}
