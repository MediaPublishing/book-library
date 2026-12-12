import * as path from "path";
import * as fs from "fs";
import { createHash } from "crypto";
import type { BookRecord } from "./types";

/** Opening a grouped title must never silently switch to a different edition. */
export async function findBookSource(libraryPath: string, book: BookRecord): Promise<string | null> {
  if (!libraryPath.trim()) return null;
  const root = await fs.promises.realpath(libraryPath.trim()).catch(() => null);
  if (!root) return null;
  const copies = book.alternateFiles || [];
  const extension = book.format === "other" ? path.extname(book.file).toLowerCase() : "." + book.format;
  for (const file of [book.file, ...copies]) {
    const target = resolveBookFilePath(libraryPath, file);
    if (!target || !extension || path.extname(target).toLowerCase() !== extension) continue;
    try {
      const actual = await fs.promises.realpath(target);
      if (!resolveBookFilePath(root, actual) || path.extname(actual).toLowerCase() !== extension) continue;
      const stat = await fs.promises.stat(actual);
      if (!stat.isFile()) continue;
      if (copies.length) {
        if (stat.size !== book.size) continue;
        const digest = createHash("sha256");
        for await (const chunk of fs.createReadStream(actual)) digest.update(chunk);
        if (digest.digest("hex") !== book.hash) continue;
      }
      return actual;
    } catch {
      // A removable drive or individual file may be offline.
    }
  }
  return null;
}

/**
 * Resolves a scanned catalog path only when it stays within the configured
 * library root. Catalog metadata must never be able to open an arbitrary path.
 */
export function resolveBookFilePath(libraryPath: string, catalogFile: string): string | null {
  const root = libraryPath.trim();
  const relativeFile = catalogFile.trim();
  if (!root || !relativeFile) return null;
  const resolvedRoot = path.resolve(root);
  const candidate = path.resolve(resolvedRoot, relativeFile);
  const relative = path.relative(resolvedRoot, candidate);
  if (!relative || relative.startsWith(".." + path.sep) || relative === ".." || path.isAbsolute(relative)) return null;
  return candidate;
}

/** Returns the containing folder for a validated catalog file path. */
export function resolveBookFolderPath(libraryPath: string, catalogFile: string): string | null {
  const filePath = resolveBookFilePath(libraryPath, catalogFile);
  return filePath ? path.dirname(filePath) : null;
}

/**
 * Resolves an index-controlled path inside an explicit output root. This keeps
 * stale or manipulated catalog indexes from reading files outside the vault.
 */
export function resolveContainedPath(outputRoot: string, relativePath: string): string | null {
  const root = outputRoot.trim();
  const candidate = relativePath.trim();
  if (!root || !candidate) return null;
  const resolvedRoot = path.resolve(root);
  const resolvedCandidate = path.resolve(resolvedRoot, candidate);
  const relative = path.relative(resolvedRoot, resolvedCandidate);
  if (!relative || relative.startsWith(".." + path.sep) || relative === ".." || path.isAbsolute(relative)) {
    return null;
  }
  return resolvedCandidate;
}

/** Resolves a user-configured vault directory without permitting vault escape. */
export function resolveVaultRelativePath(vaultPath: string, configuredPath: string): string | null {
  const root = vaultPath.trim();
  const candidate = configuredPath.trim();
  if (!root || !candidate || path.isAbsolute(candidate)) return null;
  const resolvedRoot = path.resolve(root);
  const resolvedCandidate = path.resolve(resolvedRoot, candidate);
  const relative = path.relative(resolvedRoot, resolvedCandidate);
  if (relative.startsWith(".." + path.sep) || relative === ".." || path.isAbsolute(relative)) return null;
  return resolvedCandidate;
}
