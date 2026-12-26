# Microsoft Store handoff

CI builds the MSIX; you upload it in [Partner Center](https://partner.microsoft.com/dashboard) by hand.

## One-time setup

1. Partner Center > **Apps and games > New product > MSIX or PWA app**. Reserve **Gnirehtet GUI**.
2. Open **Product management > Product identity** and copy the three values into
   GitHub > Settings > Secrets and variables > Actions > **Variables**:

   | Variable | Product identity field |
   |---|---|
   | `MSIX_IDENTITY_NAME` | Package/Identity/Name |
   | `MSIX_PUBLISHER` | Package/Identity/Publisher (`CN=...`) |
   | `MSIX_PUBLISHER_DISPLAY_NAME` | Package/Properties/PublisherDisplayName |

## Every release

1. Bump the version and merge to `prod` as usual. (Or run **Actions > Microsoft Store package** by hand.)
2. Download the `microsoft-store` artifact and unzip it.
3. Partner Center > the app > new submission (or **Update**) > **Packages**: upload the `.msix`.
4. Fill in **What's new** (not on the first submission) and submit.

## Test before the first submission

On a Windows machine with Developer Mode on, download the `microsoft-store-layout`
artifact from a workflow run and, in PowerShell inside that folder:

```powershell
Add-AppxPackage -Register .\AppxManifest.xml
```

Check: the app opens; **Install adb** downloads and runs; a phone connects;
**Run at startup** appears in Task Manager > Startup apps and works after signing
in again; the taskbar icon is sharp with no coloured square behind it;
uninstalling removes the app. Optionally run the Windows App
Certification Kit.

## Submission answers

- **Price / markets:** Free, all markets.
- **Category:** Utilities & tools.
- **Privacy policy URL:** `https://gnirehtet.sangamadhikari.com/privacy` (live once merged to `prod` and the Site workflow has run).
- **Website / support:** `https://gnirehtet.sangamadhikari.com` / `https://github.com/sawongam/gnirehtet-gui/issues`
- **Age rating:** questionnaire: utility app, no user-generated content, no purchases.

**Restricted capability (`runFullTrust`):**

> Gnirehtet GUI is a Win32 desktop app (Tauri). It runs a local relay process and
> Android's adb tool to share this computer's internet connection with a phone
> over USB. Both require full trust.

**Notes for certification:**

> Testing needs an Android 5.0+ phone with USB debugging enabled and a USB data
> cable. Without a phone, the app opens to a screen asking you to connect one.
> Steps: connect the phone, allow USB debugging, click Connect, accept the VPN
> prompt on the phone. No account is needed. A walkthrough is at
> https://gnirehtet.sangamadhikari.com.
> If adb is not installed, the "Install adb" button downloads Google's official
> Android platform-tools from dl.google.com, only when clicked. The app installs
> the bundled open-source gnirehtet client (Apache 2.0) on the connected phone.

## Store listing (English)

**Product name:** Gnirehtet GUI

**Short description:**

> Share your PC's internet with your Android phone over a USB cable. No root, no hotspot.

**Description** (the dependency must stay in the first paragraph, policy 10.2.4):

```
Requires an Android phone (5.0 or newer) with USB debugging enabled, a USB cable, and Google's adb tool. If adb is missing, the app can download it from Google with one click.

Gnirehtet GUI gives your Android phone your computer's internet connection through USB. This is reverse tethering: the opposite of Android's USB tethering. No root and no Wi-Fi hotspot are needed.

Plug in the phone, click Connect, accept the VPN request on the phone, and it is online. The app starts the relay, installs the client on the phone, sets up the USB tunnel and cleans up when you disconnect.

Limitations: IPv4 only; TCP and UDP only (ping does not work).

This is an independent, open-source app for gnirehtet by Genymobile. It is not affiliated with or endorsed by Genymobile or Google.
```

**Product features** (one per field):

- Connect with one click, with no terminal
- No root needed on the phone
- Connect several phones at once
- Reconnects the USB tunnel when you plug the cable back in
- Custom DNS servers, routes and relay port
- Light and dark themes, with a log for troubleshooting

**Search terms** (7 at most): reverse tethering, gnirehtet, USB internet, Android internet, share PC internet, adb, USB tether

**Copyright:** Copyright (c) Sangam Adhikari and contributors. gnirehtet (c) Genymobile.

## Images

All in [`store-assets/microsoft/`](../store-assets/microsoft). To regenerate, see the top of
[`render.py`](../store-assets/render.py).

| Upload to | File | Caption |
|---|---|---|
| Desktop screenshot 1 | `screenshots/01-connected.png` | Your phone, online through your computer |
| 2 | `screenshots/02-ready-to-connect.png` | One click to connect |
| 3 | `screenshots/03-accept-vpn.png` | Accept the VPN request on the phone |
| 4 | `screenshots/04-several-phones.png` | Connect several devices at once |
| 5 | `screenshots/05-dark-theme.png` | Dark theme |
| 6 | `screenshots/06-preferences.png` | Set DNS, routes and port |
| 7 | `screenshots/07-allow-usb-debugging.png` | Guidance when the phone needs your permission |
| 8 | `screenshots/08-log.png` | A log for troubleshooting |
| 1:1 app tile icon | `logos/app-tile-icon-300x300.png` | |
| 1:1 box art | `logos/box-art-1080x1080.png` | |
| 2:3 poster art | `logos/poster-art-1440x2160.png` | |
| 16:9 hero art | `logos/hero-1920x1080.png` | |

The screenshots are the real UI running against the website demo's scripted
backend, with a drawn Windows title bar. Replace them with captures from Windows
if certification objects.

## After it is approved

Add the Store link to the README's install table and the release notes.
