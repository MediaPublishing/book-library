export const releaseFiles = ["main.js", "manifest.json", "styles.css"];

export function releaseArchiveName(version) {
  return `book-library-${version}.zip`;
}
