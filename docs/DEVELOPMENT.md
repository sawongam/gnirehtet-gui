# Development

## Prerequisites

- **Rust 1.88.** `rust-toolchain.toml` pins it, so [rustup](https://rustup.rs)
  installs it automatically.
- **Node.js 20.19+ or 22.12+** with pnpm (`corepack enable` or `npm install -g pnpm`).
- **adb**, and an Android phone for manual testing.
- **System libraries for Tauri:**

| System | Command |
|--------|---------|
| Debian, Ubuntu | `sudo apt install build-essential curl file libwebkit2gtk-4.1-dev librsvg2-dev libayatana-appindicator3-dev libssl-dev` |
| Fedora | `sudo dnf install webkit2gtk4.1-devel librsvg2-devel libayatana-appindicator-gtk3-devel openssl-devel && sudo dnf group install c-development` |
| Arch Linux | `sudo pacman -S --needed base-devel webkit2gtk-4.1 librsvg libayatana-appindicator openssl` |
| macOS | `xcode-select --install` |
| Windows | [Microsoft C++ Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) ("Desktop development with C++") and WebView2 (preinstalled on Windows 10/11) |

For more detail, see Tauri's [prerequisites guide](https://v2.tauri.app/start/prerequisites/).

## First build

```bash
git clone https://github.com/sawongam/gnirehtet-gui.git
cd gnirehtet-gui/apps/desktop
pnpm install
pnpm run setup
pnpm tauri dev
```

`pnpm run setup` runs `scripts/fetch-upstream.mjs`. It places the pinned gnirehtet
v2.5.1 relay and APK where the build expects them, after verifying their
SHA-256 checksums. Downloads are cached in `target/upstream-cache`. The build
fails without these files, because Tauri checks for the bundled relay at compile
time.

The script accepts these options:

| Option | Effect |
|--------|--------|
| `--target <triple>` | Prepare the relay for another Rust target, e.g. `x86_64-pc-windows-msvc`. |
| `--from-source` | Build the relay from `crates/gnirehtet-relay` instead of downloading it. This is automatic for targets without an upstream binary. |
| `--force` | Overwrite existing files. |

## Project layout

```
apps/desktop/                 Tauri application
  src/                        SvelteKit frontend
    lib/app.svelte.ts         application state and connection phases
    lib/api.ts                typed wrappers around the Tauri commands
    lib/components/           views; ui/ holds the small component library
    routes/+page.svelte       main window
  src-tauri/                  Rust backend
apps/site/                    landing page (GitHub Pages)
  demo/backend.js             scripted stand-in for Tauri, for the live demo
    src/session.rs            session lifecycle (relay, client, cleanup)
    src/commands.rs           Tauri commands
    tauri.conf.json           bundle and security configuration
crates/
  gnirehtet-adb/              adb client
  gnirehtet-controller/       relay process supervisor
  gnirehtet-relay/            vendored upstream relay (do not modify)
  gnirehtet-cli/              upstream command-line tool
resources/                    gnirehtet.apk (fetched, not committed)
scripts/fetch-upstream.mjs    prepares the bundled relay and APK
docs/                         documentation
```

For how the pieces fit together, see [ARCHITECTURE.md](ARCHITECTURE.md).

## Checks

Run these before sending a change. CI runs the same ones.

```bash
# Rust (from the repository root)
cargo fmt --all --check
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace

# Frontend (from apps/desktop)
pnpm check  # svelte-check and TypeScript
pnpm test   # vitest
```

The Rust tests do not need a phone. They use small shell scripts that stand in
for `adb` and the relay, so they run on Linux and macOS; on Windows the
process-level tests are skipped. To also test against the real relay binary
(the path must be absolute):

```bash
GNIREHTET_TEST_RELAY="$PWD/apps/desktop/src-tauri/binaries/gnirehtet-relay-x86_64-unknown-linux-gnu" \
  cargo test -p gnirehtet-controller
```

## Manual test checklist

Before a release, go through these with a real phone:

- [ ] First connection on a phone without the client: it installs, the VPN
      prompt appears, the status reaches **Connected**, and pages load on the
      phone.
- [ ] **Disconnect**: the VPN key icon disappears from the phone.
- [ ] Unplug while connected: **Connection interrupted**. Plug back in: the
      tunnel is restored and the phone is online again.
- [ ] Close while idle: the app exits.
- [ ] Close while connected: the window disappears, the app stays in the
      system tray, and the phone keeps working. Launching the app again
      brings the window back instead of starting a second copy.
- [ ] Linux without `libayatana-appindicator3` (or without a tray panel): the
      app starts, and closing while connected asks to disconnect and quit.
- [ ] Restore from the tray icon and **Show Gnirehtet** menu item, including
      after minimizing: the main window is visible and focused.
- [ ] Choose **Quit** from the tray while connected: the app exits, the relay
      stops, and the VPN stops on the phone.
- [ ] Unauthorized phone (revoke USB debugging authorizations): a clear message
      appears, and the phone becomes ready after accepting the prompt.
- [ ] Two phones connected: the picker appears, and the selected phone
      connects.
- [ ] `gnirehtet relay` already running in a terminal: **Connect** reports that
      the port is in use and leaves the other relay alone.
- [ ] adb missing from `PATH`: the window explains how to install it, and
      **Check again** finds it once installed.
- [ ] **Preferences → Startup**: loading reads the OS setting; enable and
      disable work and remain correct after reopening Preferences. A failed
      read/write offers a retry without claiming the change succeeded.
- [ ] Enable **Run at startup**, sign out and back in: Gnirehtet opens without
      connecting a phone automatically. Disable it and confirm it no longer
      launches at sign-in.
- [ ] Custom DNS servers and port from Preferences are applied.
- [ ] **Preferences → About** opens the GitHub page in the browser.

## Building installers

```bash
cd apps/desktop
pnpm tauri build
```

Bundles are written to `target/release/bundle/`. Build each platform on that
platform, or use the release workflow.

On Arch Linux and other distributions with very recent toolchains, the AppImage
step can fail with `failed to run linuxdeploy`. linuxdeploy's bundled `strip`
does not understand newer ELF sections. Build with `NO_STRIP=true pnpm tauri
build`. This does not affect the `.deb` and `.rpm`, and CI builds on Ubuntu
22.04, where the problem does not occur.

## Releasing

Pull requests run the **CI** workflow. Every push to `prod` runs CI again and
then the **Release** workflow, which publishes a release only when the app
version has no `v<version>` tag yet. To release:

1. In a pull request, bump `version` under `[workspace.package]` in the root
   `Cargo.toml`, then run `cargo check` to update `Cargo.lock`. That is the
   only copy: the crates inherit it, and Tauri reads it when
   `tauri.conf.json` has no `version`.
2. Move the *Unreleased* entries in `CHANGELOG.md` under a new
   `## [x.y.z]` heading. That section becomes the release notes.
3. Run the manual test checklist, then merge.

`node scripts/release-info.mjs` checks steps 1 and 2 locally. CI runs the same
check. After the merge, the Release workflow builds the Linux, Windows and
macOS installers, renames them after the system they are for, checks they are
all present, attaches `SHA256SUMS.txt`, creates the tag and publishes the
release. The release notes start with a Downloads table generated by
`scripts/release-info.mjs`; keep its file names in step with the workflow's
*Rename installers* step. If a build fails, fix it and merge again,
or re-run the workflow. The leftover draft is replaced.

The same run builds the Microsoft Store package as an artifact, which is
uploaded by hand: see [Microsoft Store handoff](MICROSOFT_STORE.md).

## Landing page

`apps/site` is the project's landing page, a prerendered SvelteKit site. Its
hero is a live demo: the real desktop UI, built from `apps/desktop` with
`DEMO_BASE` set, runs in an iframe against `demo/backend.js`, which stands in
for Tauri with a scripted phone.

```bash
cd apps/site
pnpm install
pnpm dev         # http://localhost:1440; builds the demo first if needed
pnpm demo        # rebuilds the demo into static/demo after UI changes
```

The *Site* workflow builds it and publishes it to GitHub Pages at
<https://gnirehtet.sangamadhikari.com> on pushes to `prod`. A release doesn't need a redeploy: the
page asks the GitHub API for the latest release when it opens and links its
files, matched by the patterns in `src/lib/site.ts`
(`src/lib/release.svelte.ts`). The `Cargo.toml` version is only the fallback
for when GitHub can't be reached.

## Updating gnirehtet

The relay and APK are pinned to upstream v2.5.1. To move to a new upstream
release:

1. Update `VERSION`, the archive checksums and `APK_SHA256` in
   `scripts/fetch-upstream.mjs`.
2. Replace `crates/gnirehtet-relay/src` with the new upstream `relay-rust/src`
   and update its `Cargo.toml` version.
3. Check `crates/gnirehtet-adb` against upstream `adb_monitor.rs` and the
   `main.rs` command functions for protocol changes, such as new intent extras.
4. Run the manual test checklist.

Keep `crates/gnirehtet-relay` identical to upstream. Send fixes to
[Genymobile/gnirehtet](https://github.com/Genymobile/gnirehtet).
