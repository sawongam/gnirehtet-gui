#!/usr/bin/env python3
"""Renders the Microsoft Store images and the MSIX package icons.

The screenshots are the real desktop UI, run in headless Chromium against the
scripted backend of the website demo (apps/site/demo/backend.js), inside a
drawn Windows title bar.

Run from the repository root:

    pnpm --dir apps/desktop install
    node apps/site/scripts/build-demo.mjs
    python3 -m pip install playwright pillow && python3 -m playwright install chromium
    python3 store-assets/render.py
"""

import base64
import datetime
import io
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "apps/site/static"
OUT = ROOT / "store-assets/microsoft"
TAURI = ROOT / "apps/desktop/src-tauri"
MSIX_ASSETS = TAURI / "windows/msix/Assets"
ICON_SVG = (ROOT / "apps/desktop/app-icon.svg").read_text()

# The window's size in tauri.conf.json.
WIDTH, HEIGHT = 760, 720

FONT = "'Segoe UI Variable', 'Segoe UI', 'Adwaita Sans', Inter, sans-serif"

SCREENS = [  # file name, capture, dark
    ("01-connected", "connected", False),
    ("02-ready-to-connect", "ready", False),
    ("03-accept-vpn", "vpn-prompt", False),
    ("04-several-phones", "several-phones", False),
    ("05-dark-theme", "connected-dark", True),
    ("06-preferences", "preferences", False),
    ("07-allow-usb-debugging", "allow-debugging", False),
    ("08-log", "log", False),
]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def windows_backend():
    """The demo backend, reporting what a Windows install would."""
    script = (ROOT / "apps/site/demo/backend.js").read_text()
    for old, new in (
        ("/usr/bin/adb", r"C:\\Android\\platform-tools\\adb.exe"),
        ('"Pixel 8"', '"Android phone"'),
        # Lets a second phone accept the VPN request.
        ("clientId: 0, serial: PHONE.serial", "clientId: 0, serial: demo.target ?? PHONE.serial"),
    ):
        if old not in script:
            raise SystemExit(f"apps/site/demo/backend.js no longer contains {old!r}")
        script = script.replace(old, new)
    return script


def capture(browser, url):
    """One PNG of the app's content per screen, at 2x."""
    backend = windows_backend()
    shots = {}

    def open_app():
        page = browser.new_page(
            viewport={"width": WIDTH, "height": HEIGHT},
            device_scale_factor=2,
            reduced_motion="reduce",
        )
        page.clock.install(time=datetime.datetime(2026, 1, 15, 10, 24))
        page.route("**/backend.js", lambda route: route.fulfill(
            body=backend, content_type="text/javascript"))
        page.goto(url)
        page.get_by_text("Plug in your phone").wait_for()
        return page

    def shot(page, name):
        # No button may look hovered or focused.
        page.mouse.move(1, HEIGHT - 1)
        page.evaluate("document.activeElement?.blur()")
        page.wait_for_timeout(1200)  # transitions
        shots[name] = page.screenshot()

    def click(page, name):
        page.get_by_role("button", name=name, exact=True).click()

    def connect(page):
        click(page, "Connect")
        page.wait_for_function("__demo.stage === 'waiting'")

    page = open_app()
    page.evaluate("__demo.plug()")
    page.get_by_role("heading", name="Allow USB debugging").wait_for()
    shot(page, "allow-debugging")
    page.evaluate("__demo.allow()")
    page.get_by_role("heading", name="Ready to connect").wait_for()
    shot(page, "ready")
    connect(page)
    shot(page, "vpn-prompt")
    page.evaluate("__demo.accept()")
    page.get_by_role("heading", name="Connected").wait_for()
    click(page, "Log")
    shot(page, "log")
    page.keyboard.press("Escape")
    page.clock.fast_forward("12:34")
    shot(page, "connected")
    click(page, "Preferences")
    shot(page, "preferences")
    page.get_by_text("Dark", exact=True).click()
    page.keyboard.press("Escape")
    shot(page, "connected-dark")
    page.close()

    page = open_app()
    page.evaluate("__demo.plug(); __demo.allow()")
    connect(page)
    page.evaluate("__demo.accept()")
    page.evaluate("""() => {
        __demo.target = "R5CT10ABCDE";
        __demo.devices = [...__demo.devices,
            { serial: __demo.target, state: "device", model: "Android tablet", product: "tablet" }];
    }""")
    page.get_by_text("Android tablet").first.click()
    connect(page)
    page.evaluate("__demo.accept()")
    page.get_by_role("heading", name="Connected").wait_for()
    page.clock.fast_forward("03:21")
    shot(page, "several-phones")
    page.close()
    return shots


def html(browser, body, width, height, scale=1.0, transparent=False):
    """Renders an HTML body to a PNG `scale` times width x height."""
    page = browser.new_page(viewport={"width": width, "height": height}, device_scale_factor=scale)
    page.set_content(
        "<style>* { box-sizing: border-box; margin: 0 } "
        f"body {{ width: {width}px; height: {height}px; overflow: hidden; font-family: {FONT}; "
        "display: grid; place-items: center }</style>" + body)
    page.evaluate("Promise.all([...document.images].map((i) => i.decode()))")
    png = page.screenshot(omit_background=transparent)
    page.close()
    image = Image.open(io.BytesIO(png))
    return image.convert("RGBA" if transparent else "RGB")


def data_url(data, mime):
    return f"data:{mime};base64,{base64.b64encode(data).decode()}"


ICON_URL = data_url(ICON_SVG.encode(), "image/svg+xml")

LIGHT = ("radial-gradient(90% 120% at 18% 0%, #eaf3ff, transparent 70%), "
         "radial-gradient(90% 120% at 90% 100%, #8fbdf3, transparent 75%), #c3dbf8")
DARK = ("radial-gradient(90% 120% at 18% 0%, #28374d, transparent 70%), "
        "radial-gradient(90% 120% at 90% 100%, #12335c, transparent 75%), #14181f")


def screenshot(browser, content, dark):
    zoom = 1.3
    ink, bar, edge = ("#fff", "#202020", "#ffffff24") if dark else ("#1a1a1a", "#f3f3f3", "#0000001f")
    glyphs = "".join(
        f'<svg width="46" height="32" fill="none" stroke="{ink}">{path}</svg>' for path in (
            '<path d="M18 16.5h10"/>',
            '<rect x="18.5" y="11.5" width="9" height="9" rx="1"/>',
            '<path d="M18 11l10 10M28 11l-10 10"/>'))
    return html(browser, f"""
      <style>body {{ background: {DARK if dark else LIGHT} }}</style>
      <div style="zoom: {zoom}; width: {WIDTH}px; border-radius: 8px; overflow: hidden;
                  box-shadow: 0 0 0 1px {edge}, 0 4px 10px #0a254533, 0 28px 60px #0a254559">
        <div style="height: 32px; background: {bar}; color: {ink}; display: flex; align-items: center;
                    font-size: 12px">
          <img src="{ICON_URL}" width="16" style="margin: 0 10px 0 12px">
          <span style="flex: 1">Gnirehtet</span>{glyphs}
        </div>
        <img src="{data_url(content, 'image/png')}" width="{WIDTH}" height="{HEIGHT}" style="display: block">
      </div>""", 1920, 1080, 4 / 3)


def logo_art(browser, width, height, mark):
    """The icon and the name."""
    return html(browser, f"""
      <style>body {{ background: {LIGHT} }}</style>
      <div style="text-align: center">
        <img src="{ICON_URL}" width="{mark}" style="display: block; margin: 0 auto;
             filter: drop-shadow(0 {mark // 24}px {mark // 14}px #0a254555)">
        <div style="margin-top: {mark // 7}px; font-size: {mark // 5}px; font-weight: 700;
                    letter-spacing: -0.02em; color: #12304f">Gnirehtet GUI</div>
      </div>""", width, height)


def hero(browser):
    """Background art. The Store forbids text and advises against UI here."""
    rings = "".join(
        f'<circle cx="960" cy="540" r="{r}" fill="none" stroke="#fff" stroke-opacity="{o}" stroke-width="2"/>'
        for r, o in ((330, .34), (450, .24), (590, .16), (750, .1), (930, .06)))
    return html(browser, f"""
      <style>body {{ background: radial-gradient(60% 90% at 50% 50%, #62a8f5, #2a76d4 55%, #174f98) }}</style>
      <svg width="1920" height="1080" style="grid-area: 1/1">{rings}</svg>
      <img src="{ICON_URL}" width="440" style="grid-area: 1/1; filter: drop-shadow(0 18px 40px #0a254580)">
      """, 1920, 1080)


def package_assets(browser):
    MSIX_ASSETS.mkdir(parents=True, exist_ok=True)

    def save(name, width, height, mark):
        html(browser, f'<img src="{ICON_URL}" width="{mark}" style="display: block">',
             width, height, transparent=True).save(MSIX_ASSETS / name)

    tiles = {  # base size, and how much of it the icon fills
        "StoreLogo": (50, 50, 1.0),
        "Square44x44Logo": (44, 44, 1.0),
        "Square71x71Logo": (71, 71, 0.66),
        "Square150x150Logo": (150, 150, 0.66),
        "Square310x310Logo": (310, 310, 0.66),
        "Wide310x150Logo": (310, 150, 0.66),
    }
    for name, (w, h, fraction) in tiles.items():
        for scale in (1, 2):
            save(f"{name}.scale-{scale}00.png", w * scale, h * scale, round(h * scale * fraction))
    # Taskbar, Start list and Alt+Tab sizes, without a coloured plate.
    for size in (16, 24, 32, 48, 256):
        for suffix in ("", "_altform-unplated", "_altform-lightunplated"):
            save(f"Square44x44Logo.targetsize-{size}{suffix}.png", size, size, size)


def main():
    if not (SITE / "demo/index.html").is_file():
        raise SystemExit("Build the demo first: node apps/site/scripts/build-demo.mjs")
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=str(SITE)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    for folder in ("screenshots", "logos"):
        (OUT / folder).mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch()
        shots = capture(browser, f"http://127.0.0.1:{server.server_port}/demo/")
        for name, key, dark in SCREENS:
            screenshot(browser, shots[key], dark).save(OUT / "screenshots" / f"{name}.png")
        logos = OUT / "logos"
        html(browser, f'<img src="{ICON_URL}" width="300" style="display: block">',
             300, 300, transparent=True).save(logos / "app-tile-icon-300x300.png")
        logo_art(browser, 1080, 1080, 540).save(logos / "box-art-1080x1080.png")
        logo_art(browser, 1440, 2160, 760).save(logos / "poster-art-1440x2160.png")
        hero(browser).save(logos / "hero-1920x1080.png")
        package_assets(browser)
        browser.close()
    server.shutdown()
    print(f"Wrote {OUT} and {MSIX_ASSETS}")


if __name__ == "__main__":
    main()
