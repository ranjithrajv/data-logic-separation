#!/usr/bin/env node
// SPDX-License-Identifier: AGPL-3.0-only
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SKIP_DIRS = new Set(["scripts", "adapters", "workshops", "docs", "bundles", "node_modules", ".git"]);
const MAX_SKILL_LINES = 500;
const MAX_NAME_LENGTH = 64;
const MAX_DESCRIPTION_LENGTH = 1024;
const MAX_COMPATIBILITY_LENGTH = 500;
const MIN_DESCRIPTION_LENGTH = 40;

let errors = 0;
let warnings = 0;
const reports = [];

function relative(file) {
  return path.relative(ROOT, file) || ".";
}

function error(file, message) {
  errors += 1;
  console.error(`ERROR ${relative(file)}: ${message}`);
}

function warn(file, message) {
  warnings += 1;
  console.warn(`WARN  ${relative(file)}: ${message}`);
}

function normalize(text) {
  return text.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
}

function plural(count, singular) {
  return `${count} ${singular}${count === 1 ? "" : "s"}`;
}

function parseFrontmatter(text, file) {
  const lines = text.split("\n");
  if (lines[0]?.trim() !== "---") {
    error(file, "missing YAML frontmatter (first line must be ---)");
    return null;
  }

  let close = -1;
  for (let i = 1; i < lines.length; i += 1) {
    if (lines[i].trim() === "---") {
      close = i;
      break;
    }
  }

  if (close === -1) {
    error(file, "unterminated YAML frontmatter");
    return null;
  }

  return {
    header: lines.slice(1, close).join("\n"),
    body: lines.slice(close + 1).join("\n"),
  };
}

function readScalar(header, key) {
  const lines = header.split("\n");
  const pattern = new RegExp(`^${key}:\\s*(.*)$`);
  const index = lines.findIndex((line) => pattern.test(line));
  if (index === -1) return null;

  const match = lines[index].match(pattern);
  let value = (match?.[1] ?? "").trim();
  const blockMatch =
    value.match(/^([|>])([+-]?)(\d?)$/) ||
    value.match(/^([|>])(\d?)([+-]?)$/);

  if (blockMatch) {
    const style = blockMatch[1];
    const indicator = `${blockMatch[2]}${blockMatch[3]}`;
    const chomp = indicator.includes("+") ? "+" : indicator.includes("-") ? "-" : "";
    const indentDigit = indicator.match(/\d/)?.[0];
    const block = [];
    let blockIndent = indentDigit ? Number(indentDigit) : null;

    for (let i = index + 1; i < lines.length; i += 1) {
      const line = lines[i];
      if (line.trim() === "") {
        block.push("");
        continue;
      }

      const indent = line.match(/^ */)?.[0].length ?? 0;
      if (indent === 0) break;
      if (blockIndent === null) blockIndent = indent;
      if (indent < blockIndent) break;
      block.push(line.slice(blockIndent));
    }

    while (block.length > 0 && block[block.length - 1] === "" && chomp !== "+") {
      block.pop();
    }

    value = style === "|" ? block.join("\n") : block.join(" ");
    if (chomp === "-") value = value.replace(/\n+$/, "");
  } else if (value === "") {
    const block = [];
    for (let i = index + 1; i < lines.length; i += 1) {
      if (/^\s+/.test(lines[i])) block.push(lines[i].trim());
      else break;
    }
    value = block.join(" ");
  }

  return value.replace(/^(["'])(.*)\1$/, "$2").trim();
}

function checkFences(text, file) {
  let open = false;
  for (const line of text.split("\n")) {
    if (/^\s*```/.test(line)) open = !open;
  }
  if (open) error(file, "unclosed code fence");
}

function stripCode(text) {
  let inFence = false;
  const output = [];

  for (const line of text.split("\n")) {
    if (/^\s*```/.test(line)) {
      inFence = !inFence;
      output.push("");
      continue;
    }
    if (inFence) {
      output.push("");
      continue;
    }
    output.push(line.replace(/`[^`]*`/g, ""));
  }

  return output.join("\n");
}

function extractLinks(text) {
  const links = [];
  const pattern = /!?\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
  let match;

  while ((match = pattern.exec(text)) !== null) {
    links.push(match[1].trim().replace(/^<|>$/g, ""));
  }

  return links;
}

function isExternal(target) {
  return /^(?:https?:|mailto:|tel:|data:|#)/i.test(target);
}

async function validateLinks(file, skillDir) {
  let text;
  try {
    text = normalize(await readFile(file, "utf8"));
  } catch (err) {
    error(file, `cannot read file: ${err.message}`);
    return [];
  }

  checkFences(text, file);

  const resolved = [];

  for (const rawTarget of extractLinks(stripCode(text))) {
    if (isExternal(rawTarget)) continue;

    let target = rawTarget.split("#")[0].split("?")[0];
    if (!target) continue;

    try {
      target = decodeURIComponent(target);
    } catch {
      error(file, `malformed link target: ${rawTarget}`);
      continue;
    }

    if (path.isAbsolute(target)) {
      warn(file, `absolute link is not portable: ${rawTarget}`);
      continue;
    }

    const resolvedPath = path.resolve(path.dirname(file), target);
    const relativeToSkill = path.relative(skillDir, resolvedPath);

    if (relativeToSkill === ".." || relativeToSkill.startsWith(`..${path.sep}`)) {
      warn(file, `link escapes the skill directory: ${rawTarget}`);
    }

    try {
      await stat(resolvedPath);
      resolved.push(resolvedPath);
    } catch {
      error(file, `broken local link: ${rawTarget}`);
    }
  }

  return resolved;
}

async function collectMarkdown(dir) {
  const files = [];

  async function walk(current) {
    let entries;
    try {
      entries = await readdir(current, { withFileTypes: true });
    } catch {
      return;
    }

    for (const entry of entries) {
      if (entry.name.startsWith(".")) continue;
      const entryPath = path.join(current, entry.name);
      if (entry.isDirectory()) await walk(entryPath);
      else if (entry.isFile() && entry.name.endsWith(".md")) files.push(entryPath);
    }
  }

  await walk(dir);
  return files;
}

async function validateSkill(skillDir) {
  const skillFile = path.join(skillDir, "SKILL.md");
  const name = path.basename(skillDir);
  const report = { name, lines: 0, references: 0, examples: 0 };

  try {
    await stat(skillFile);
  } catch {
    error(skillFile, "missing SKILL.md");
    return;
  }

  let text;
  try {
    text = normalize(await readFile(skillFile, "utf8"));
  } catch (err) {
    error(skillFile, `cannot read SKILL.md: ${err.message}`);
    return;
  }

  report.lines = text.split("\n").length;

  if (report.lines > MAX_SKILL_LINES) {
    error(skillFile, `${report.lines} lines exceeds the ${MAX_SKILL_LINES}-line budget`);
  }

  checkFences(text, skillFile);

  const parsed = parseFrontmatter(text, skillFile);
  if (!parsed) return;

  const skillName = readScalar(parsed.header, "name");
  const description = readScalar(parsed.header, "description");
  const compatibility = readScalar(parsed.header, "compatibility");

  if (!skillName) {
    error(skillFile, "frontmatter is missing name");
  } else {
    if (skillName.length > MAX_NAME_LENGTH) {
      error(skillFile, `name is ${skillName.length} characters; maximum is ${MAX_NAME_LENGTH}`);
    }
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(skillName)) {
      error(skillFile, `name "${skillName}" must be kebab-case`);
    }
    if (skillName !== name) {
      error(skillFile, `name "${skillName}" does not match directory "${name}"`);
    }
  }

  if (!description) {
    error(skillFile, "frontmatter is missing description");
  } else {
    if (description.length > MAX_DESCRIPTION_LENGTH) {
      error(
        skillFile,
        `description is ${description.length} characters; maximum is ${MAX_DESCRIPTION_LENGTH}`,
      );
    }
    if (description.length < MIN_DESCRIPTION_LENGTH) {
      warn(skillFile, "description is short; state when the skill should be used");
    }
    if (!/use when|when to use/i.test(description)) {
      warn(skillFile, "description should state when to use the skill");
    }
  }

  if (compatibility && compatibility.length > MAX_COMPATIBILITY_LENGTH) {
    error(
      skillFile,
      `compatibility is ${compatibility.length} characters; maximum is ${MAX_COMPATIBILITY_LENGTH}`,
    );
  }

  if (!parsed.body.trim()) {
    error(skillFile, "SKILL.md has no body");
  }

  const markdownFiles = await collectMarkdown(skillDir);
  const skillLinks = [];

  for (const file of markdownFiles) {
    const links = await validateLinks(file, skillDir);
    if (file === skillFile) skillLinks.push(...links);
  }

  const skillLinkSet = new Set(skillLinks.map((file) => path.resolve(file)));

  for (const file of markdownFiles) {
    if (file === skillFile) continue;
    const relativePath = relative(file);
    const isSupporting =
      relativePath.startsWith(`${name}${path.sep}references${path.sep}`) ||
      relativePath.startsWith(`${name}${path.sep}examples${path.sep}`);

    if (isSupporting && !skillLinkSet.has(path.resolve(file))) {
      error(skillFile, `supporting file is not linked from SKILL.md: ${relative(file)}`);
    }
  }

  report.references = markdownFiles.filter((file) =>
    relative(file).startsWith(`${name}${path.sep}references${path.sep}`),
  ).length;

  report.examples = markdownFiles.filter((file) =>
    relative(file).startsWith(`${name}${path.sep}examples${path.sep}`),
  ).length;

  reports.push(report);
}

const entries = await readdir(ROOT, { withFileTypes: true });
const skillDirs = entries
  .filter((entry) => entry.isDirectory())
  .filter((entry) => !entry.name.startsWith("."))
  .filter((entry) => !SKIP_DIRS.has(entry.name))
  .map((entry) => path.join(ROOT, entry.name));

if (skillDirs.length === 0) {
  console.error("No skill directories found.");
  process.exit(1);
}

for (const dir of skillDirs) {
  await validateSkill(dir);
}

console.log("");
for (const report of reports) {
  console.log(
    `✓ ${report.name}: SKILL.md ${report.lines} lines, ` +
      `${plural(report.references, "reference")}, ` +
      `${plural(report.examples, "example")}`,
  );
}

console.log("");
console.log(
  `Validated ${plural(skillDirs.length, "skill")}: ` +
    `${plural(errors, "error")}, ${plural(warnings, "warning")}.`,
);

if (errors > 0) process.exitCode = 1;
