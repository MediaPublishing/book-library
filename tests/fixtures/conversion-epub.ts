import JSZip from "jszip";

export async function makeEpub(): Promise<Buffer> {
  const zip = new JSZip();
  zip.file("mimetype", "application/epub+zip");
  zip.file(
    "META-INF/container.xml",
    `<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`
  );
  zip.file(
    "OEBPS/content.opf",
    `<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf" version="2.0" unique-identifier="uid" xmlns:dc="http://purl.org/dc/elements/1.1/"><metadata><dc:identifier id="uid">test</dc:identifier><dc:title>Konvert Test</dc:title></metadata><manifest><item id="c" href="c.xhtml" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="c"/></spine></package>`
  );
  zip.file(
    "OEBPS/c.xhtml",
    `<?xml version="1.0"?><html xmlns="http://www.w3.org/1999/xhtml"><head><title>Kapitel</title></head><body><h1>Kapitel Eins</h1><p>Wichtiger Inhalt.</p></body></html>`
  );
  return Buffer.from(await zip.generateAsync({ type: "nodebuffer" }));
}
