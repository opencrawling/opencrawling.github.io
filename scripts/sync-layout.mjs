#!/usr/bin/env node
/**
 * Syncs partials/header.html and partials/footer.html into every static HTML page
 * of opencrawling.github.io (root pages, blog/*.html, and deck/index.html).
 *
 * Usage:
 *   node scripts/sync-layout.mjs          # update all pages in place
 *   node scripts/sync-layout.mjs --check  # verify all pages match the partials (CI)
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CHECK_ONLY = process.argv.includes("--check");

const headerTemplate = fs.readFileSync(path.join(ROOT, "partials/header.html"), "utf8").trimEnd();
const footerTemplate = fs.readFileSync(path.join(ROOT, "partials/footer.html"), "utf8").trimEnd();

const HEADER_MARKER_RE = /<!-- @partial:header -->[\s\S]*?<!-- \/@partial:header -->/;
const HEADER_TAG_RE = /[ \t]*<header\b[^>]*class="site-header"[^>]*>[\s\S]*?<\/header>/;
const FOOTER_MARKER_RE = /<!-- @partial:footer -->[\s\S]*?<!-- \/@partial:footer -->/;
const FOOTER_TAG_RE = /[ \t]*<footer\b[^>]*class="site-footer"[^>]*>[\s\S]*?<\/footer>/;

function collectHtmlFiles() {
  const files = [];
  for (const entry of fs.readdirSync(ROOT)) {
    if (entry.endsWith(".html")) {
      files.push(entry);
    }
  }
  const blogDir = path.join(ROOT, "blog");
  if (fs.existsSync(blogDir)) {
    for (const entry of fs.readdirSync(blogDir)) {
      if (entry.endsWith(".html")) {
        files.push(path.join("blog", entry));
      }
    }
  }
  if (fs.existsSync(path.join(ROOT, "deck/index.html"))) {
    files.push(path.join("deck", "index.html"));
  }
  return files.sort();
}

function renderTemplate(template, vars) {
  return template.replace(/\{\{([A-Z_]+)\}\}/g, (_, key) => {
    if (!(key in vars)) {
      throw new Error(`Unknown template placeholder: {{${key}}}`);
    }
    return vars[key];
  });
}

function varsFor(relPath) {
  const normalized = relPath.split(path.sep).join("/");
  const isHome = normalized === "index.html";
  const isBlog = normalized.startsWith("blog/");
  const isDeck = normalized === "deck/index.html";
  const isSub = isBlog || isDeck;
  const prefix = isSub ? "../" : "";
  const active = (cond) => (cond ? ' class="active" aria-current="page"' : "");

  return {
    PREFIX: prefix,
    BRAND_HREF: isHome ? "#" : `${prefix}index.html`,
    FEATURES_HREF: isHome ? "#features" : `${prefix}index.html#features`,
    QUICKSTART_HREF: isHome ? "#getting-started" : `${prefix}index.html#getting-started`,
    BLOG_HREF: isHome ? "#blog" : `${prefix}index.html#blog`,
    ACTIVE_SDK: active(normalized === "sdk.html"),
    ACTIVE_OIS: active(normalized === "ois.html"),
    ACTIVE_DOWNLOAD: active(normalized === "download.html"),
    ACTIVE_MCP: active(normalized === "mcp.html"),
    ACTIVE_OBSERVABILITY: active(normalized === "observability.html"),
    ACTIVE_BLOG: active(isBlog),
    ACTIVE_COMPARISON: active(normalized === "comparison.html"),
    ACTIVE_DECK: active(isDeck),
    ACTIVE_TEAM: active(normalized === "team.html"),
  };
}

function wrap(name, rendered) {
  return `  <!-- @partial:${name} -->\n${rendered}\n  <!-- /@partial:${name} -->`;
}

function replaceBlock(content, markerRe, tagRe, replacement) {
  if (markerRe.test(content)) {
    return { text: content.replace(markerRe, () => replacement.trimStart()), found: true };
  }
  if (tagRe.test(content)) {
    return { text: content.replace(tagRe, () => replacement), found: true };
  }
  return { text: content, found: false };
}

const files = collectHtmlFiles();
const drifted = [];
const errors = [];

for (const relPath of files) {
  const absPath = path.join(ROOT, relPath);
  const normalized = relPath.split(path.sep).join("/");
  const original = fs.readFileSync(absPath, "utf8");
  const vars = varsFor(relPath);

  const headerBlock = wrap("header", renderTemplate(headerTemplate, vars));
  const footerBlock = wrap("footer", renderTemplate(footerTemplate, vars));

  const headerRes = replaceBlock(original, HEADER_MARKER_RE, HEADER_TAG_RE, headerBlock);
  if (!headerRes.found) {
    errors.push(`${normalized}: missing <header class="site-header"> or <!-- @partial:header -->`);
    continue;
  }

  let updated = headerRes.text;
  const requiresFooter = normalized !== "deck/index.html";
  const footerRes = replaceBlock(updated, FOOTER_MARKER_RE, FOOTER_TAG_RE, footerBlock);
  if (footerRes.found) {
    updated = footerRes.text;
  } else if (requiresFooter) {
    errors.push(`${normalized}: missing <footer class="site-footer"> or <!-- @partial:footer -->`);
    continue;
  }

  if (updated !== original) {
    drifted.push(normalized);
    if (!CHECK_ONLY) {
      fs.writeFileSync(absPath, updated, "utf8");
    }
  }
}

if (errors.length > 0) {
  console.error("Layout template errors:");
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

if (CHECK_ONLY) {
  if (drifted.length > 0) {
    console.error(`${drifted.length} page(s) are out of sync with partials/header.html or partials/footer.html:`);
    for (const f of drifted) {
      console.error(`  - ${f}`);
    }
    console.error("\nRun `npm run sync:layout` to update them.");
    process.exit(1);
  }
  console.log(`OK: All ${files.length} HTML pages match partials/header.html and partials/footer.html.`);
} else {
  console.log(`Synced layout partials into ${drifted.length} of ${files.length} HTML pages.`);
}
