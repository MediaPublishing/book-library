import { describe, expect, it } from "vitest";
import { resolveBookFilePath, resolveBookFolderPath, resolveContainedPath, resolveVaultRelativePath } from "../src/book-file";

describe("book file resolver", () => {
  it("resolves a nested EPUB path inside the configured library", () => {
    expect(resolveBookFilePath("/Books", "Author/Title/Book.epub")).toBe("/Books/Author/Title/Book.epub");
  });

  it("resolves a PDF path inside the configured library", () => {
    expect(resolveBookFilePath("/Books", "Folder/Book.pdf")).toBe("/Books/Folder/Book.pdf");
  });

  it("refuses a path that escapes the configured library", () => {
    expect(resolveBookFilePath("/Books", "../private/other.pdf")).toBeNull();
    expect(resolveBookFilePath("/Books", "/private/other.pdf")).toBeNull();
    expect(resolveBookFilePath("/Books", "/Books/Author/Title/Book.m4b")).toBe("/Books/Author/Title/Book.m4b");
  });

  it("resolves only the containing folder of a valid catalog file", () => {
    expect(resolveBookFolderPath("/Books", "Author/Title/Book.epub")).toBe("/Books/Author/Title");
    expect(resolveBookFolderPath("/Books", "../private/other.pdf")).toBeNull();
  });

  it("contains index-controlled markdown paths inside their output root", () => {
    expect(resolveContainedPath("/Vault/_books", "folder/book.md")).toBe("/Vault/_books/folder/book.md");
    expect(resolveContainedPath("/Vault/_books", "../../secret.md")).toBeNull();
  });

  it("contains configured output directories inside the vault", () => {
    expect(resolveVaultRelativePath("/Vault", "_catalog/covers")).toBe("/Vault/_catalog/covers");
    expect(resolveVaultRelativePath("/Vault", ".")).toBe("/Vault");
    expect(resolveVaultRelativePath("/Vault", "../../private")).toBeNull();
    expect(resolveVaultRelativePath("/Vault", "/private")).toBeNull();
  });
});
