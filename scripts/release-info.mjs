#!/usr/bin/env node
// Prints the app version: [workspace.package] version in the root Cargo.toml.
// Fails if Cargo.lock is stale or a second copy of the version has crept into
// tauri.conf.json or package.json.
//
// With --notes <file>, also writes the release notes to <file>: "What's new"
// (the CHANGELOG.md section for that version, as one list) followed by the
// files to download, failing if the section is missing or empty.
//
// Usage: node scripts/release-info.mjs [--notes <file>]

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
// Git checks files out with CRLF line endings on Windows.
const read = (path) => readFileSync(join(ROOT, path), "utf8").replaceAll("\r\n", "\n");
const json = (path) => JSON.parse(read(path));

function cargoVersion() {
  const match = read("Cargo.toml").match(/^\[workspace\.package\][^[]*?^version\s*=\s*"([^"]+)"/ms);
  if (!match) throw new Error("No [workspace.package] version in Cargo.toml");
  return match[1];
}

function cargoLockVersion() {
  const match = read("Cargo.lock").match(/^name = "gnirehtet-desktop"\nversion = "([^"]+)"/m);
  if (!match) throw new Error("No gnirehtet-desktop entry in Cargo.lock");
  return match[1];
}

function changelogSection(version) {
  const lines = read("CHANGELOG.md").split("\n");
  const start = lines.findIndex((l) => l.startsWith(`## [${version}]`));
  if (start < 0) throw new Error(`CHANGELOG.md has no "## [${version}]" section`);
  const end = lines.findIndex((l, i) => i > start && l.startsWith("## ["));
  const body = lines
    .slice(start + 1, end < 0 ? undefined : end)
    .filter((l) => !/^\[[^\]]+\]: /.test(l)) // link reference definitions
    .join("\n")
    .trim();
  if (!body) throw new Error(`CHANGELOG.md section for ${version} is empty`);
  return body;
}

// The changelog section as one flat list: the "### Added" style headings
// are dropped and wrapped bullets joined onto one line each.
function whatsNew(section) {
  const items = [];
  for (const line of section.split("\n")) {
    if (!line.trim() || line.startsWith("#")) continue;
    if (/^[-*] /.test(line)) items.push(`- ${line.slice(2).trim()}`);
    else if (items.length) items[items.length - 1] += ` ${line.trim()}`;
    else items.push(`- ${line.trim()}`);
  }
  return ["What's new:", ...items].join("\n");
}

const STORE_BADGE =
  '<a href="https://apps.microsoft.com/detail/9P5P7XF35VPK"><img src="https://get.microsoft.com/images/en-us%20dark.svg" alt="Get it from Microsoft" height="48"></a>';

// Where to get the app. File names must match the ones the Release workflow
// gives the installers.
function downloads(version) {
  const file = (suffix) => `\`gnirehtet-gui-${version}-${suffix}\``;
  return [
    "### Get it",
    "",
    STORE_BADGE,
    "",
    "Or download a file below:",
    `- **Windows:** ${file("windows-x64-setup.exe")}`,
    `- **macOS (Apple Silicon):** ${file("macos-apple-silicon.dmg")}`,
    `- **macOS (Intel):** ${file("macos-intel.dmg")}`,
    `- **Linux (Debian, Ubuntu):** ${file("linux-x64.deb")}`,
    `- **Linux (Fedora, openSUSE):** ${file("linux-x64.rpm")}`,
    `- **Linux (other):** ${file("linux-x64.AppImage")}`,
  ].join("\n");
}

function main() {
  const argv = process.argv.slice(2);
  let notes = null;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--notes") notes = argv[++i];
    else throw new Error(`Unknown argument: ${argv[i]}`);
  }

  const version = cargoVersion();
  const lock = cargoLockVersion();
  if (lock !== version) throw new Error(`Cargo.lock has ${lock}, Cargo.toml has ${version}. Run cargo check.`);
  const tauri = json("apps/desktop/src-tauri/tauri.conf.json");
  for (const [file, data] of [["tauri.conf.json", tauri], ["package.json", json("apps/desktop/package.json")]]) {
    if ("version" in data) throw new Error(`Remove "version" from ${file}; the root Cargo.toml holds it.`);
  }

  if (notes) {
    writeFileSync(notes, `${whatsNew(changelogSection(version))}\n\n${downloads(version)}\n`);
  }
  console.log(version);
}

try {
  main();
} catch (error) {
  console.error(`error: ${error.message}`);
  process.exit(1);
}
