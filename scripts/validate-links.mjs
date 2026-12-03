#!/usr/bin/env node
// SPDX-License-Identifier: AGPL-3.0-only
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SKIP = new Set(["node_modules", ".git"]);
let errors = 0;

function relative(file) {
  return path.relative(ROOT, file) || ".";
}

function fail(file, message) {
  errors += 1;
  console.error(`ERROR ${relative(file)}: ${message}`);
}

async function markdownFiles(dir) {
  const files = [];

  async function walk(current) {
    const entries = await readdir(current, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.name.startsWith(".") || SKIP.has(entry.name)) continue;
      const entryPath = path.join(current, entry.name);
      if (entry.isDirectory()) await walk(entryPath);
      else if (entry.isFile() && entry.name.endsWith(".md")) files.push(entryPath);
    }
  }

  await walk(dir);
  return files;
}

for (const file of await markdownFiles(ROOT)) {
  const text = (await readFile(file, "utf8")).replace(/```[\s\S]*?```/g, "");
  const pattern = /!?\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
  let match;

  while ((match = pattern.exec(text)) !== null) {
    const raw = match[1].trim().replace(/^<|>$/g, "");
    if (/^(?:https?:|mailto:|tel:|data:|#)/i.test(raw)) continue;

    let target = raw.split("#")[0].split("?")[0];
    if (!target) continue;

    try {
      target = decodeURIComponent(target);
    } catch {
      fail(file, `malformed link target: ${raw}`);
      continue;
    }

    if (path.isAbsolute(target)) {
      fail(file, `absolute link is not portable: ${raw}`);
      continue;
    }

    const resolved = path.resolve(path.dirname(file), target);
    try {
      await stat(resolved);
    } catch {
      fail(file, `broken local link: ${raw}`);
    }
  }
}

console.log(`Checked repository links: ${errors} error(s).`);
if (errors > 0) process.exitCode = 1;
