# Architecture

## How gnirehtet works

gnirehtet has two parts:

- The **relay** runs on the computer and listens on a local TCP port (31416 by
  default). It opens the real network connections on the phone's behalf.
- The **client** is an Android app. It creates a local VPN that captures the
  phone's IPv4 traffic and sends it to the relay.

The two are linked by an adb reverse tunnel: `adb reverse localabstract:gnirehtet
tcp:31416` makes a connection on the phone reach the relay on the computer
through the USB cable.

Connecting a phone takes four steps:

1. Start the relay.
2. Install the client if it is missing.
3. Create the reverse tunnel.
4. Start the client with an `am start` intent.

The phone then asks the user to accept the VPN. Once they do, the client
connects to the relay, and the relay logs `Client #N connected`.

This project does not change any of that. It ships the upstream relay and APK
(v2.5.1) unchanged and automates the steps.

## Components

```
┌──────────────────────── desktop app (Tauri) ────────────────────────┐
│                                                                     │
│  UI: SvelteKit + TypeScript (apps/desktop/src)                      │
│    app.svelte.ts      state, device polling, phase transitions      │
│    components/        views                                         │
│         │  invoke(command)             ▲  events: log,              │
│         ▼                              │  relay-status, relay-client│
│  Backend: Rust (apps/desktop/src-tauri)                             │
│    commands.rs   thin async command layer                           │
│    session.rs    reverse-tethering sessions                         │
│    paths.rs      locate adb, relay and APK                          │
│         │                        │                                  │
│         ▼                        ▼                                  │
│  gnirehtet-adb             gnirehtet-controller                     │
│  (runs adb commands)       (supervises the relay process)           │
└─────────┼────────────────────────┼──────────────────────────────────┘
          ▼                        ▼
         adb  ──── USB ────►  phone: gnirehtet client (APK)
                                   │  VPN traffic via adb reverse tunnel
                                   ▼
                          gnirehtet-relay process (sidecar) ──► internet
```

### Rust crates

| Crate | Path | Role |
|-------|------|------|
| `gnirehtet-adb` | `crates/gnirehtet-adb` | adb client extracted from upstream: device listing, install, reverse tunnel, start and stop of the Android client. Every command runs with a timeout, and user-supplied DNS and route values are validated before they reach `adb shell`. Errors carry stable codes such as `DEVICE_UNAUTHORIZED` and `ADB_TIMEOUT`. |
| `gnirehtet-controller` | `crates/gnirehtet-controller` | `RelaySupervisor`: starts the relay as a child process, waits until it listens, reports early exits with the relay's own error output, and only ever stops the process it started. It refuses to start on a busy port instead of adopting a foreign relay. |
| `gnirehtet-relay` | `crates/gnirehtet-relay` | Upstream relay library (`relaylib`) at v2.5.1, vendored unchanged. |
| `gnirehtet-cli` | `crates/gnirehtet-cli` | The upstream `gnirehtet` command-line tool built from the vendored sources. Used to build the relay on platforms without an upstream binary (macOS, ARM). |
| `gnirehtet-desktop` | `apps/desktop/src-tauri` | The Tauri application. |

The desktop app does **not** link the relay library. It runs the relay binary
as a separate process (a Tauri *sidecar*, installed as `gnirehtet-relay`), for
three reasons:

- A crash in the networking code cannot take down the UI.
- The shipped relay is byte-for-byte the upstream release.
- The same code path works with any relay binary set with `GNIREHTET_BIN`.

### Backend: the session

`session.rs` owns everything that must be cleaned up: the relay process and the
serials of the devices whose client was started. Several phones can be
connected at once; they all share one relay, each through its own
`adb reverse` tunnel.

- **Serialized actions.** Connect, disconnect, install and repair take an
  operation lock, so two clicks cannot interleave. Device polling does not take
  this lock, so the device list keeps updating during a slow install.
- **Connect order.** Validate the options, start the relay (or reuse it on the
  same port), then install, tunnel and start the client. If starting the client
  fails, the relay started for this attempt is stopped again, unless other
  phones use it. While other phones are connected, a new phone joins the
  running relay even if the port was changed in Preferences meanwhile.
- **Relay monitoring.** Threads read the relay's stdout and stderr, forward
  each line to the log view, and count `Client #N connected` / `disconnected`
  lines to produce `relay-client` events. A watcher reports an unexpected exit
  as a `relay-status` event with state `crashed`. A generation counter keeps
  threads of an old relay from reporting on a new one.
- **Telling phones apart.** The relay numbers its clients but does not know
  which phone each one is. A new connection goes to the phone still waiting
  for one; with several waiting, to the one whose `GnirehtetService` is
  running (`dumpsys activity services`), which means its VPN was accepted,
  falling back to the one started first. These lookups run on their own thread
  so the relay's output keeps flowing.
- **Disconnect** stops the client on one device (or all of them) and removes
  its tunnel; the relay stops with the last phone. The computer side is always
  stopped, even when the phone can no longer be reached.
- **Close.** Handled natively in `tray.rs`. With nothing connected, the window
  closes and the app exits. While connected, the window hides if a tray icon
  is visible; the tray menu restores the window or exits. With no visible tray
  (on Linux: `libayatana-appindicator3` missing, checked before the tray is
  created, or no StatusNotifier host on the session bus, checked at close
  time), the close is cancelled and the webview asks to disconnect and quit.
- **Second launch.** `tauri-plugin-single-instance` brings the running window
  back instead of starting another instance and relay.
- **Exit.** On `RunEvent::Exit`, the relay is stopped immediately and the
  phones get a bounded amount of time to stop their clients. The app never touches
  a device it did not start a client on.

Every command returns either a value or a `CommandError { code, message }`. The
UI maps codes to explanations in `src/lib/errors.ts`.

### Frontend: phases

`app.svelte.ts` holds the application state (a single Svelte 5 runes object).
It polls `list_devices` every 2 seconds while the window is visible, and drives
each phone's connection through these phases. The view shows the phone
selected in the picker; the others keep running in the background.

| Phase | Meaning |
|-------|---------|
| `idle` | Nothing running. |
| `starting` | `connect` in progress. |
| `waiting` | Relay and client started; waiting for the user to accept the VPN. |
| `connected` | The relay reported a client connection. |
| `interrupted` | The phone disappeared from adb (cable unplugged). When it returns, the tunnel is restored automatically. |
| `failed` | The relay exited unexpectedly. Every connected phone is affected. |
| `stopping` | `disconnect` in progress. |

The pure transition helpers live in `session-logic.ts` and are unit-tested.
Settings (port, DNS, routes, theme) are validated and stored in `localStorage`
(`settings.svelte.ts`).

### Startup preference

`autostart.rs` registers the app for the current user at sign-in through
`auto-launch` (Windows Run value, XDG autostart entry, or macOS launch agent).
On Linux the AppImage file is registered rather than its temporary mount.
The path is quoted on Windows and Linux so locations with spaces launch, and
an existing registration is rewritten at launch (release builds) so it follows
the app if it moves. It is opt-in. Preferences reads the OS setting, disables changes while
loading or saving, and requires a fresh read after failures. The browser demo
cannot change startup registration. The app opens normally at sign-in; no
phone connection is started automatically.

### Tauri commands

| Command | Description |
|---------|-------------|
| `check_adb` | Run `adb version`; errors with `ADB_MISSING` or `ADB_PATH_INVALID`. |
| `list_devices` | `adb devices -l`, parsed. |
| `get_session` | The relay status and every phone's session (used after a UI reload). |
| `connect(serial, options)` | Start a session for one phone. |
| `disconnect(serial?)` | Stop one phone's session, or all of them without a serial. |
| `install_client(serial)` | Reinstall the client APK. |
| `repair_tunnel(serial)` | Recreate the reverse tunnel. |
| `get_environment` | Resolved tool paths and app version (the version is shown under Preferences → About). |
| `open_repo` | Open the project's GitHub page in the default browser. The URL is fixed in the backend. |
| `get_autostart` | Whether the app is registered to start at sign-in. |
| `set_autostart(enabled)` | Register or unregister start at sign-in; returns the resulting state. |
| `quit` | Exit the app (after the webview confirmed disconnecting). |

Events: `log` (a log entry), `relay-status` (relay state changes) and
`relay-client` (a phone's VPN connected or disconnected, with its serial).

### Locating the tools

| Tool | Resolution order |
|------|------------------|
| adb | `ADB` → `adb` on `PATH` → `platform-tools` in the Android SDK (`ANDROID_HOME`, `ANDROID_SDK_ROOT`, platform default) |
| relay | `GNIREHTET_BIN` → bundled `gnirehtet-relay` next to the app executable → `gnirehtet` on `PATH` |
| APK | `GNIREHTET_APK` → bundled resource → `resources/gnirehtet.apk` (debug builds only) |

adb is not bundled. It is widely packaged, users often have it already, and a
second adb server with a different version would fight the user's own adb over
the USB device.

## Packaging

`scripts/fetch-upstream.mjs` (`pnpm run setup`) prepares the two bundled files:

- `resources/gnirehtet.apk`
- `apps/desktop/src-tauri/binaries/gnirehtet-relay-<target-triple>[.exe]`

It downloads the pinned upstream v2.5.1 release archive and verifies its SHA-256
checksum. For targets without an upstream binary, it builds the relay from the
vendored sources. Neither file is committed.

`tauri build` then produces:

- Linux: `.deb`, `.rpm` and `.AppImage`
- Windows: NSIS `-setup.exe`
- macOS: `.app` and `.dmg`

The release workflow (`.github/workflows/release.yml`) builds all of them on a
push to `prod` with a new version, renames them after the system they are for
(for example `gnirehtet-gui-1.0.0-macos-intel.dmg`) and publishes everything but
the bare `.app`.

Installed layout on Linux:

```
/usr/bin/gnirehtet-gui
/usr/bin/gnirehtet-relay
/usr/lib/gnirehtet-gui/gnirehtet.apk
/usr/share/applications/gnirehtet-gui.desktop
```

## Security

- The content security policy allows only the app's own scripts and styles and
  the Tauri IPC channel; the app loads nothing remote.
- Capabilities are reduced to `core:default`. Window hiding, quitting, the tray
  menu and startup registration are app commands and Rust handlers. No shell, filesystem or opener plugins are included;
  the one link the app opens (its GitHub page) goes through the `open_repo`
  command, which takes no arguments.
- Values from the UI never reach a shell unvalidated. The device serial, DNS
  servers and routes are checked in the backend: IPv4 addresses and CIDR
  ranges only.
