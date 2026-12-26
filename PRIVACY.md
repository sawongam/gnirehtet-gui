# Privacy Policy for Gnirehtet GUI

Last updated: 26 December 2026

Gnirehtet GUI does not collect, sell or send any personal information to its
developer. It has no accounts, analytics, advertising or crash reporting.

## What the app handles

- **Your phone's network traffic.** While connected, traffic from the phone is
  relayed over USB through your computer to the internet. It is processed on
  your computer and its contents are never recorded or sent to the developer.
  The sites and services you reach, and your network provider, see it as usual.
- **Connection log.** The in-app log lists the network addresses the phone
  connects to, to help with troubleshooting. It is kept in memory only, never
  sent anywhere, and discarded when the app closes. You can clear it anytime.
- **Device information.** The serial number, model and state of connected
  phones are read through adb to show them in the app and its log.
- **Settings.** Theme, port, DNS servers, routes and the startup choice are
  stored on your computer only.

## Network requests

The phone uses Google Public DNS (`8.8.8.8`) while connected, so Google
receives its DNS lookups. You can set other DNS servers in Preferences.

If you choose **Install adb**, the app downloads Android platform-tools from
Google (`dl.google.com`).

[Google's privacy policy](https://policies.google.com/privacy) applies to both.

## Removing your data

Uninstalling the Microsoft Store version removes its settings and the adb it
downloaded. adb's keys stay in the `.android` folder of your user profile, where
other Android tools may use them; you can delete them. The gnirehtet client on
your phone can be uninstalled from the phone's app settings.

## Contact

Open an issue at <https://github.com/sawongam/gnirehtet-gui/issues>.
