#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { releaseArchiveName, releaseFiles } from "./release-contract.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const failures = [];

function fail(message) {
  failures.push(message);
}

function read(relativePath) {
  const absolutePath = path.join(root, relativePath);
  if (!existsSync(absolutePath)) {
    fail(`Missing required file: ${relativePath}`);
    return "";
  }
  return readFileSync(absolutePath, "utf8");
}

function parseJson(relativePath) {
  const source = read(relativePath);
  if (!source) return {};
  try {
    return JSON.parse(source);
  } catch (error) {
    fail(`Invalid JSON in ${relativePath}: ${error.message}`);
    return {};
  }
}

for (const required of ["README.md", "LICENSE", "manifest.json", "versions.json"]) {
  read(required);
}

const manifest = parseJson("manifest.json");
const packageManifest = parseJson("package.json");
const versions = parseJson("versions.json");
const readme = read("README.md");
const privacy = read("PRIVACY.md");
const releaseWorkflow = read(".github/workflows/release.yml");
const gitignore = read(".gitignore");
const landingPage = read("site/index.html");
const mainSource = read("src/main.ts");

if (!/^[a-z][a-z-]*$/.test(manifest.id || "")) {
  fail("manifest.id must contain only lowercase letters and hyphens");
}
if ((manifest.id || "").includes("obsidian") || (manifest.id || "").endsWith("plugin")) {
  fail("manifest.id must not contain 'obsidian' or end with 'plugin'");
}
if (!/^\d+\.\d+\.\d+$/.test(manifest.version || "")) {
  fail("manifest.version must use x.y.z semantic versioning");
}
if (manifest.version !== packageManifest.version) {
  fail("manifest.json and package.json versions must match");
}
if (versions[manifest.version] !== manifest.minAppVersion) {
  fail("versions.json must map the current version to manifest.minAppVersion");
}

const archiveName = releaseArchiveName(manifest.version);
if (!readme.includes(archiveName)) {
  fail(`README.md must link to the current ${archiveName} archive`);
}
if (!landingPage.includes(archiveName) || !landingPage.includes(`v${manifest.version}`)) {
  fail(`site/index.html must advertise the current ${manifest.version} release`);
}
if (typeof manifest.description !== "string" || manifest.description.length > 250) {
  fail("manifest.description must be present and no longer than 250 characters");
}
if (/obsidian/i.test(manifest.description || "")) {
  fail("manifest.description must not contain the word 'Obsidian'");
}
if (!/[.!?]$/.test(manifest.description || "")) {
  fail("manifest.description must end with punctuation");
}
if (manifest.isDesktopOnly !== true) {
  fail("manifest.isDesktopOnly must be true because the plugin uses Node.js and Electron APIs");
}

for (const asset of releaseFiles) {
  if (!releaseWorkflow.includes(`site/download/\${VERSION}/${asset}`)) {
    fail(`Release workflow must upload ${asset} as an individual GitHub release asset`);
  }
}

const releaseDir = path.join(root, "site", "download", manifest.version || "invalid");
for (const asset of [...releaseFiles, "SHA256SUMS.txt"]) {
  if (!existsSync(path.join(releaseDir, asset))) {
    fail(`Missing generated release asset: site/download/${manifest.version}/${asset}`);
  }
}
if (!existsSync(path.join(root, "site", "download", archiveName))) {
  fail(`Missing generated release archive: site/download/${archiveName}`);
}
const packagedMain = read(path.posix.join("site/download", manifest.version || "invalid", "main.js"));
for (const command of ["npm run lint", "npm run check:submission"]) {
  if (!releaseWorkflow.includes(command)) {
    fail(`Release workflow must run ${command}`);
  }
}

for (const forbiddenHook of ["auto-open", "auto-scan", "enable-enrichment-pilot", "onload.log"]) {
  if (mainSource.includes(forbiddenHook) || packagedMain.includes(forbiddenHook)) {
    fail(`Current production source and bundle must not include the private ${forbiddenHook} hook`);
  }
}

if (!gitignore.split(/\r?\n/).includes("/main.js")) {
  fail("Root main.js must be ignored and excluded from source control");
}
try {
  execFileSync("git", ["ls-files", "--error-unmatch", "main.js"], { cwd: root, stdio: "ignore" });
  fail("Root main.js must not be tracked in source control");
} catch {
  // Expected: production bundles belong in GitHub releases, not source control.
}

const disclosureText = `${readme}\n${privacy}`;
for (const [label, pattern] of [
  ["network services", /Open Library[\s\S]*Google Books/i],
  ["outside-vault file access", /outside (?:the )?vault|außerhalb (?:des )?Vaults/i],
  ["optional payment flow", /Stripe|payment link|Zahlungslink/i],
  ["telemetry policy", /no telemetry|keine Telemetrie/i],
]) {
  if (!pattern.test(disclosureText)) fail(`README or PRIVACY.md must disclose ${label}`);
}

if (failures.length > 0) {
  console.error("Obsidian submission check failed:\n");
  for (const message of failures) console.error(`- ${message}`);
  process.exitCode = 1;
} else {
  console.log("Obsidian submission check passed.");
}
