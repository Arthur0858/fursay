import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SITE_DIR = path.resolve(__dirname, "..", "fursay-optimized-site");

const EDITORIAL_CSS_MARKER = "editorial-20261102-v1.css";
const URAVATION_CSS_PATH = "/css/uravation-story-20261219-v1.css";
const URAVATION_JS_PATH = "/js/uravation-story-20261219-v1.js";

const CSS_TAG = `<link rel="stylesheet" href="${URAVATION_CSS_PATH}" />`;
const JS_TAG = `<script src="${URAVATION_JS_PATH}" defer></script>`;

async function collectHtmlFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    if (entry.name.startsWith(".") || entry.name === "node_modules") {
      continue;
    }
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await collectHtmlFiles(fullPath)));
    } else if (entry.isFile() && entry.name.endsWith(".html")) {
      files.push(fullPath);
    }
  }

  return files;
}

async function main() {
  const htmlFiles = await collectHtmlFiles(SITE_DIR);
  let updated = 0;
  let skipped = 0;

  for (const filePath of htmlFiles) {
    const relPath = path.relative(SITE_DIR, filePath).split(path.sep).join("/");
    const original = await readFile(filePath, "utf8");

    if (!original.includes(EDITORIAL_CSS_MARKER)) {
      skipped += 1;
      continue;
    }

    const hasCss = original.includes(URAVATION_CSS_PATH);
    const hasJs = original.includes(URAVATION_JS_PATH);

    if (
      (relPath === "index.html" || relPath === "zh/index.html") &&
      hasCss &&
      hasJs
    ) {
      skipped += 1;
      continue;
    }

    if (hasCss && hasJs) {
      skipped += 1;
      continue;
    }

    let next = original;

    if (!hasCss && /<\/head>/i.test(next)) {
      next = next.replace(/<\/head>/i, (match) => `${CSS_TAG}\n${match}`);
    }

    if (!hasJs && /<\/body>/i.test(next)) {
      next = next.replace(/<\/body>/i, (match) => `${JS_TAG}\n${match}`);
    }

    if (next !== original) {
      await writeFile(filePath, next, "utf8");
      updated += 1;
    } else {
      skipped += 1;
    }
  }

  console.log(
    JSON.stringify(
      {
        siteDir: SITE_DIR,
        total: htmlFiles.length,
        updated,
        skipped,
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
