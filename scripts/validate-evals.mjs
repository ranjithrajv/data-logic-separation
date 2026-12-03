#!/usr/bin/env node
// SPDX-License-Identifier: AGPL-3.0-only
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

let errors = 0;
let skills = 0;

function fail(file, message) {
  errors += 1;
  console.error(`ERROR ${path.relative(ROOT, file)}: ${message}`);
}

async function readJson(file) {
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return null;
    fail(file, error.message);
    return null;
  }
}

async function validateSkill(skillDir) {
  const name = path.basename(skillDir);
  const evalsFile = path.join(skillDir, "evals", "evals.json");
  const triggersFile = path.join(skillDir, "evals", "triggers.json");

  const [evals, triggers] = await Promise.all([
    readJson(evalsFile),
    readJson(triggersFile),
  ]);

  if (!evals && !triggers) return;

  skills += 1;

  if (evals) {
    if (evals.skill_name !== name) {
      fail(evalsFile, `skill_name must be "${name}"`);
    }
    if (!Array.isArray(evals.evals) || evals.evals.length === 0) {
      fail(evalsFile, "evals must be a non-empty array");
    } else {
      for (const test of evals.evals) {
        if (!test.id || !test.prompt || !test.expected_output) {
          fail(evalsFile, "each eval needs id, prompt, and expected_output");
        }
        if (!Array.isArray(test.assertions) || test.assertions.length === 0) {
          fail(evalsFile, `eval ${test.id ?? "?"} needs assertions`);
        }
      }
    }
  }

  if (triggers) {
    if (!Array.isArray(triggers) || triggers.length < 8) {
      fail(triggersFile, "triggers must be an array of at least 8 queries");
    } else {
      const positive = triggers.filter((item) => item.should_trigger === true).length;
      const negative = triggers.filter((item) => item.should_trigger === false).length;

      if (positive < 4 || negative < 4) {
        fail(triggersFile, "include at least 4 should-trigger and 4 should-not-trigger queries");
      }

      for (const item of triggers) {
        if (typeof item.query !== "string" || !item.query.trim()) {
          fail(triggersFile, "each trigger needs a non-empty query");
        }
        if (typeof item.should_trigger !== "boolean") {
          fail(triggersFile, "each trigger needs a boolean should_trigger");
        }
      }
    }
  }
}

const entries = await readdir(ROOT, { withFileTypes: true });
const skillDirs = entries
  .filter((entry) => entry.isDirectory())
  .filter((entry) => !entry.name.startsWith("."))
  .filter((entry) => !["scripts", "adapters", "workshops", "docs", "bundles", "node_modules"].includes(entry.name))
  .map((entry) => path.join(ROOT, entry.name));

for (const dir of skillDirs) {
  await validateSkill(dir);
}

console.log(`Validated evals for ${skills} skill(s): ${errors} error(s).`);
if (errors > 0) process.exitCode = 1;
