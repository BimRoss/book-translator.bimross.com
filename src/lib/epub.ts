"use client";

import JSZip from "jszip";

const PARSER = typeof DOMParser !== "undefined" ? new DOMParser() : null;
const SERIALIZER = typeof XMLSerializer !== "undefined" ? new XMLSerializer() : null;

// XHTML extensions inside EPUBs whose text nodes we want to walk.
const XHTML_EXT = /\.(xhtml|html|htm)$/i;

// Tags we never want to translate (script/style and metadata).
const SKIP_TAGS = new Set(["script", "style", "code", "pre"]);

export type TranslateBatch = (texts: string[]) => Promise<string[]>;

export type EpubProgress = {
  total: number;
  done: number;
  currentFile?: string;
};

export type EpubResult = {
  blob: Blob;
  filesProcessed: number;
  stringsTranslated: number;
};

export async function translateEpub(
  file: File | Blob,
  translate: TranslateBatch,
  onProgress?: (p: EpubProgress) => void,
): Promise<EpubResult> {
  if (!PARSER || !SERIALIZER) {
    throw new Error("DOM APIs not available — translateEpub is client-only");
  }

  const zip = await JSZip.loadAsync(file);
  const xhtmlPaths = Object.keys(zip.files).filter((p) => XHTML_EXT.test(p));
  const total = xhtmlPaths.length;
  let done = 0;
  let stringsTranslated = 0;

  for (const path of xhtmlPaths) {
    onProgress?.({ total, done, currentFile: path });
    const entry = zip.files[path];
    if (entry.dir) {
      done++;
      continue;
    }
    const raw = await entry.async("string");
    const doc = PARSER.parseFromString(raw, "application/xhtml+xml");
    // Parser errors come back as <parsererror> nodes; fall back to text/html
    const parserError = doc.getElementsByTagName("parsererror")[0];
    const usingDoc = parserError ? PARSER.parseFromString(raw, "text/html") : doc;

    const texts: { node: Text; original: string }[] = [];
    collectTextNodes(usingDoc.documentElement, texts);
    if (texts.length === 0) {
      done++;
      continue;
    }

    const originals = texts.map((t) => t.original);
    const translated = await translate(originals);
    for (let i = 0; i < texts.length; i++) {
      texts[i].node.nodeValue = translated[i] ?? originals[i];
    }
    stringsTranslated += texts.length;

    const out = parserError
      ? "<!DOCTYPE html>\n" + SERIALIZER.serializeToString(usingDoc)
      : SERIALIZER.serializeToString(usingDoc);
    zip.file(path, out);
    done++;
    onProgress?.({ total, done, currentFile: path });
  }

  const blob = await zip.generateAsync({
    type: "blob",
    mimeType: "application/epub+zip",
    compression: "DEFLATE",
  });
  return { blob, filesProcessed: done, stringsTranslated };
}

function collectTextNodes(root: Element, out: { node: Text; original: string }[]) {
  const stack: Node[] = [root];
  while (stack.length) {
    const node = stack.pop()!;
    if (node.nodeType === 1) {
      const el = node as Element;
      const tag = el.tagName.toLowerCase();
      if (SKIP_TAGS.has(tag)) continue;
      for (let i = el.childNodes.length - 1; i >= 0; i--) {
        stack.push(el.childNodes[i]);
      }
    } else if (node.nodeType === 3) {
      const text = node as Text;
      const value = text.nodeValue ?? "";
      const trimmed = value.trim();
      if (trimmed.length > 0) {
        out.push({ node: text, original: value });
      }
    }
  }
}
