#!/usr/bin/env node
// Packs the Windows release build into an MSIX for the Microsoft Store.
// The package is unsigned: the Store signs it on certification.
//
// Run on Windows (needs the Windows SDK) after:
//   node scripts/fetch-upstream.mjs
//   pnpm --dir apps/desktop tauri build --no-bundle
//
// MSIX_IDENTITY_NAME, MSIX_PUBLISHER and MSIX_PUBLISHER_DISPLAY_NAME come from
// Partner Center > Product identity. Without them a placeholder identity is
// used, good only for testing the unpacked layout on your own machine.

import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const TAURI = join(ROOT, "apps/desktop/src-tauri");
const OUT = join(ROOT, "target/msix");
const LAYOUT = join(OUT, "layout");

const version = execFileSync(process.execPath, [join(ROOT, "scripts/release-info.mjs")], { encoding: "utf8" })
  .trim()
  .split("-")[0];

const identity = {
  IDENTITY_NAME: process.env.MSIX_IDENTITY_NAME || "GnirehtetGUI.LocalTest",
  PUBLISHER: process.env.MSIX_PUBLISHER || "CN=LocalTest",
  PUBLISHER_DISPLAY_NAME: process.env.MSIX_PUBLISHER_DISPLAY_NAME || "Local Test",
  // The Store reserves the fourth part.
  VERSION: `${version}.0`,
};

const escape = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

rmSync(OUT, { recursive: true, force: true });
mkdirSync(LAYOUT, { recursive: true });

const release = join(ROOT, "target/release");
const files = {
  "gnirehtet-gui.exe": join(release, "gnirehtet-gui.exe"),
  "gnirehtet-relay.exe": join(TAURI, "binaries/gnirehtet-relay-x86_64-pc-windows-msvc.exe"),
  "gnirehtet.apk": join(ROOT, "resources/gnirehtet.apk"),
  LICENSE: join(ROOT, "LICENSE"),
  NOTICE: join(ROOT, "NOTICE"),
};
for (const [name, source] of Object.entries(files)) cpSync(source, join(LAYOUT, name));
cpSync(join(TAURI, "windows/msix/Assets"), join(LAYOUT, "Assets"), { recursive: true });

const manifest = readFileSync(join(TAURI, "windows/msix/AppxManifest.xml"), "utf8").replace(
  /\{\{(\w+)\}\}/g,
  (_, key) => escape(identity[key]),
);
writeFileSync(join(LAYOUT, "AppxManifest.xml"), manifest);

// The newest installed Windows SDK.
const kits = join(process.env["ProgramFiles(x86)"] ?? "C:/Program Files (x86)", "Windows Kits/10/bin");
const sdk = readdirSync(kits)
  .filter((v) => existsSync(join(kits, v, "x64/makeappx.exe")))
  .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
  .pop();
if (!sdk) throw new Error(`No makeappx.exe under ${kits}; install the Windows SDK`);
const tool = (name, args) => execFileSync(join(kits, sdk, "x64", name), args, { stdio: "inherit" });

// resources.pri indexes the scaled and unplated icon variants.
const config = join(OUT, "priconfig.xml");
tool("makepri.exe", ["createconfig", "/cf", config, "/dq", "en-US", "/o"]);
// The default config splits scales and languages into extra .pri files meant
// for resource packages. This is a single package, so keep one index.
writeFileSync(config, readFileSync(config, "utf8").replace(/<packaging>[\s\S]*?<\/packaging>/, ""));
tool("makepri.exe", ["new", "/pr", LAYOUT, "/cf", config, "/mn", join(LAYOUT, "AppxManifest.xml"), "/of", join(LAYOUT, "resources.pri"), "/o"]);

const indexes = readdirSync(LAYOUT).filter((name) => name.endsWith(".pri"));
if (indexes.length !== 1) throw new Error(`Expected only resources.pri, found ${indexes.join(", ")}`);

const msix = join(OUT, `gnirehtet-gui-${version}-windows-x64-store.msix`);
tool("makeappx.exe", ["pack", "/d", LAYOUT, "/p", msix, "/o"]);
console.log(`Wrote ${msix}`);
