#!/usr/bin/env python3
"""Brand the freshly generated Capacitor Android project for 首义行.

Run from the repository root after `npx cap add android`.
Requires Pillow (`python3 -m pip install pillow`).
"""

from __future__ import annotations

import math
import re
import shutil
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parents[1]
ANDROID = ROOT / "android"
RES = ANDROID / "app" / "src" / "main" / "res"
VERSION_FILE = ROOT / "VERSION"

GREEN = "#173D34"
GREEN_DARK = "#102D27"
GREEN_MID = "#2B5A4C"
SAGE = "#9CB8A0"
SAND = "#F4EFE4"
CREAM = "#F8F1DF"
ORANGE = "#EF8A62"
ORANGE_DEEP = "#D96A45"


def read_version() -> tuple[str, int]:
    raw = VERSION_FILE.read_text(encoding="utf-8-sig").strip()
    match = re.fullmatch(r"(\d+)\.(\d+)\.(\d+)", raw)
    if not match:
        raise SystemExit(f"VERSION must be X.Y.Z, got {raw!r}")
    major, minor, patch = (int(part) for part in match.groups())
    return raw, major * 10000 + minor * 100 + patch


def rgb(hex_color: str) -> tuple[int, int, int]:
    value = hex_color.lstrip("#")
    return tuple(int(value[i : i + 2], 16) for i in (0, 2, 4))  # type: ignore[return-value]


def cubic(p0, c1, c2, p1, steps=90):
    points = []
    for i in range(steps + 1):
        t = i / steps
        m = 1 - t
        x = m**3 * p0[0] + 3 * m * m * t * c1[0] + 3 * m * t * t * c2[0] + t**3 * p1[0]
        y = m**3 * p0[1] + 3 * m * m * t * c1[1] + 3 * m * t * t * c2[1] + t**3 * p1[1]
        points.append((x, y))
    return points


ROUTE = cubic((370, 670), (300, 500), (470, 420), (520, 520), 110) + cubic(
    (520, 520), (570, 620), (735, 545), (680, 405), 110
)[1:]


def draw_dashed_route(draw: ImageDraw.ImageDraw, transform, width: int, on: int, off: int):
    pts = [transform(x, y) for x, y in ROUTE]
    dist = [0.0]
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        dist.append(dist[-1] + math.hypot(x1 - x0, y1 - y0))
    total = dist[-1]
    radius = max(1, int(round(width / 2)))

    def at(target: float):
        target = max(0.0, min(total, target))
        for i in range(1, len(dist)):
            if dist[i] >= target:
                span = dist[i] - dist[i - 1] or 1.0
                ratio = (target - dist[i - 1]) / span
                return (
                    pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * ratio,
                    pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * ratio,
                )
        return pts[-1]

    # Start and finish inside the rounded nodes so dashes connect cleanly.
    cursor = 46.0
    while cursor < total:
        start = at(cursor)
        end = at(min(total, cursor + on))
        draw.line([start, end], fill=rgb(CREAM), width=width)
        for x, y in (start, end):
            draw.ellipse((x - radius, y - radius, x + radius, y + radius), fill=rgb(CREAM))
        cursor += on + off


def draw_mark(background: str | None, scale: float, rounded: bool, circle: bool) -> Image.Image:
    """Draw at 1080 px then downsample for crisp launcher assets."""
    canvas = Image.new("RGBA", (1080, 1080), (0, 0, 0, 0))
    draw = ImageDraw.Draw(canvas)
    if background:
        box = (0, 0, 1080, 1080)
        if circle:
            draw.ellipse(box, fill=rgb(background))
        elif rounded:
            draw.rounded_rectangle(box, radius=238, fill=rgb(background))
        else:
            draw.rectangle(box, fill=rgb(background))

    cx = cy = 540.0

    def tr(x, y):
        return (cx + (x - cx) * scale, cy + (y - cy) * scale)

    # Soft contour rings add depth to the tile without competing with the route.
    if background:
        ring = Image.new("RGBA", (1080, 1080), (0, 0, 0, 0))
        rdraw = ImageDraw.Draw(ring)
        for radius, alpha in ((430, 26), (376, 18)):
            rdraw.ellipse((540 - radius, 540 - radius, 540 + radius, 540 + radius), outline=(*rgb(SAGE), alpha), width=5)
        canvas.alpha_composite(ring)
        draw = ImageDraw.Draw(canvas)

    draw_dashed_route(draw, tr, int(78 * scale), int(58 * scale), int(37 * scale))

    sx, sy = tr(*ROUTE[0])
    ex, ey = tr(*ROUTE[-1])
    # Origin: cream ring with a dark centre.
    sr = 84 * scale
    draw.ellipse((sx - sr, sy - sr, sx + sr, sy + sr), fill=rgb(CREAM))
    draw.ellipse((sx - sr * 0.44, sy - sr * 0.44, sx + sr * 0.44, sy + sr * 0.44), fill=rgb(GREEN))
    draw.ellipse((sx - sr * 0.18, sy - sr * 0.18, sx + sr * 0.18, sy + sr * 0.18), fill=rgb(CREAM))

    # Destination: terracotta ring and cream core.
    er = 94 * scale
    draw.ellipse((ex - er, ey - er, ex + er, ey + er), fill=rgb(CREAM))
    draw.ellipse((ex - er * 0.82, ey - er * 0.82, ex + er * 0.82, ey + er * 0.82), fill=rgb(ORANGE))
    draw.ellipse((ex - er * 0.30, ey - er * 0.30, ex + er * 0.30, ey + er * 0.30), fill=rgb(CREAM))

    # A small sage leaf beside the destination gives the mark its campus character.
    lx, ly = tr(762, 308)
    leaf = [
        (lx - 8, ly + 24),
        (lx + 20, ly - 32),
        (lx + 66, ly - 48),
        (lx + 42, ly - 4),
        (lx + 20, ly + 16),
    ]
    draw.polygon(leaf, fill=rgb(SAGE))
    draw.line([(lx - 2, ly + 18), (lx + 44, ly - 34)], fill=rgb(GREEN_MID), width=max(2, int(5 * scale)))
    return canvas


def save_resized(image: Image.Image, path: Path, size: tuple[int, int]):
    path.parent.mkdir(parents=True, exist_ok=True)
    resized = image.resize(size, Image.Resampling.LANCZOS)
    resized.save(path, "PNG", optimize=True)


def make_icons():
    # Foreground for adaptive icons: transparent, drawn inside the 66dp safe area.
    foreground_1080 = draw_mark(None, 1.0, False, False)
    legacy_1080 = draw_mark(GREEN, 1.18, True, False)
    round_1080 = draw_mark(GREEN, 1.18, False, True)

    densities = {
        "mdpi": (48, 108),
        "hdpi": (72, 162),
        "xhdpi": (96, 216),
        "xxhdpi": (144, 324),
        "xxxhdpi": (192, 432),
    }
    for density, (legacy_size, foreground_size) in densities.items():
        folder = RES / f"mipmap-{density}"
        save_resized(legacy_1080, folder / "ic_launcher.png", (legacy_size, legacy_size))
        save_resized(round_1080, folder / "ic_launcher_round.png", (legacy_size, legacy_size))
        save_resized(foreground_1080, folder / "ic_launcher_foreground.png", (foreground_size, foreground_size))


def font(size: int):
    for candidate in (
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/liberation2/LiberationSans-Bold.ttf",
    ):
        if Path(candidate).exists():
            return ImageFont.truetype(candidate, size)
    try:
        return ImageFont.load_default(size=size)
    except TypeError:
        return ImageFont.load_default()


def make_splash():
    folder = RES / "drawable"
    folder.mkdir(parents=True, exist_ok=True)
    base = draw_mark(GREEN, 1.18, True, False)
    for path in sorted(RES.glob("drawable*/*splash*.png")):
        with Image.open(path) as existing:
            width, height = existing.size
        # Draw once at 2× for clean downsampling and a soft dotted backdrop.
        scale = 2
        w, h = width * scale, height * scale
        splash = Image.new("RGBA", (w, h), (*rgb(SAND), 255))
        draw = ImageDraw.Draw(splash)
        step = max(28, int(min(w, h) * 0.07))
        for yy in range(step // 2, h, step):
            for xx in range(step // 2, w, step):
                draw.ellipse((xx - 2 * scale, yy - 2 * scale, xx + 2 * scale, yy + 2 * scale), fill=(*rgb(SAGE), 65))
        tile = max(58 * scale, int(min(w, h) * 0.26))
        icon = base.resize((tile, tile), Image.Resampling.LANCZOS)
        x0 = (w - tile) // 2
        y0 = (h - tile) // 2 - int(tile * 0.11)
        splash.alpha_composite(icon, (x0, y0))
        label = "SHOUYI CAMPUS WALK"
        label_font = font(max(14 * scale, int(tile * 0.085)))
        bbox = draw.textbbox((0, 0), label, font=label_font)
        tw = bbox[2] - bbox[0]
        tracking = max(2, int(tile * 0.012))
        total = tw + tracking * (len(label) - 1)
        tx = (w - total) / 2
        ty = y0 + tile + int(tile * 0.16)
        for ch in label:
            draw.text((tx, ty), ch, font=label_font, fill=rgb("#63766A"))
            cx_box = draw.textbbox((0, 0), ch, font=label_font)
            tx += (cx_box[2] - cx_box[0]) + tracking
        splash = splash.convert("RGB").resize((width, height), Image.Resampling.LANCZOS)
        splash.save(path, "PNG", optimize=True)


def write_brand_resources():
    values = RES / "values"
    values.mkdir(parents=True, exist_ok=True)
    (values / "colors.xml").write_text(
        '<?xml version="1.0" encoding="utf-8"?>\n'
        "<resources>\n"
        '    <color name="colorPrimary">#173D34</color>\n'
        '    <color name="colorPrimaryDark">#102D27</color>\n'
        '    <color name="colorAccent">#EF8A62</color>\n'
        '    <color name="colorSand">#F4EFE4</color>\n'
        "</resources>\n",
        encoding="utf-8",
    )
    (values / "ic_launcher_background.xml").write_text(
        '<?xml version="1.0" encoding="utf-8"?>\n'
        "<resources>\n"
        '    <color name="ic_launcher_background">#173D34</color>\n'
        "</resources>\n",
        encoding="utf-8",
    )
    (values / "styles.xml").write_text(
        '<?xml version="1.0" encoding="utf-8"?>\n'
        "<resources>\n"
        '    <style name="AppTheme" parent="Theme.AppCompat.Light.NoActionBar">\n'
        '        <item name="colorPrimary">@color/colorPrimary</item>\n'
        '        <item name="colorPrimaryDark">@color/colorPrimaryDark</item>\n'
        '        <item name="colorAccent">@color/colorAccent</item>\n'
        '        <item name="android:windowLightStatusBar">true</item>\n'
        '        <item name="android:statusBarColor">@color/colorSand</item>\n'
        '        <item name="android:navigationBarColor">@color/colorPrimaryDark</item>\n'
        '        <item name="android:forceDarkAllowed">false</item>\n'
        "    </style>\n"
        '    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.Light.NoActionBar">\n'
        '        <item name="windowActionBar">false</item>\n'
        '        <item name="windowNoTitle">true</item>\n'
        '        <item name="android:background">@null</item>\n'
        '        <item name="android:windowLightStatusBar">true</item>\n'
        '        <item name="android:statusBarColor">@color/colorSand</item>\n'
        '        <item name="android:navigationBarColor">@color/colorPrimaryDark</item>\n'
        '        <item name="android:windowOptOutEdgeToEdgeEnforcement">true</item>\n'
        '        <item name="android:forceDarkAllowed">false</item>\n'
        "    </style>\n"
        '    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">\n'
        '        <item name="windowSplashScreenBackground">@color/colorSand</item>\n'
        '        <item name="windowSplashScreenAnimatedIcon">@mipmap/ic_launcher</item>\n'
        '        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>\n'
        '        <item name="android:background">@drawable/splash</item>\n'
        "    </style>\n"
        "</resources>\n",
        encoding="utf-8",
    )
    (values / "strings.xml").write_text(
        '<?xml version="1.0" encoding="utf-8"?>\n'
        "<resources>\n"
        '    <string name="app_name">首义行</string>\n'
        '    <string name="title_activity_main">首义行</string>\n'
        '    <string name="package_name">com.myuoccjgc.shouyixing</string>\n'
        '    <string name="custom_url_scheme">com.myuoccjgc.shouyixing</string>\n'
        "</resources>\n",
        encoding="utf-8",
    )
    version, version_code = read_version()
    gradle = ANDROID / "app" / "build.gradle"
    text = gradle.read_text(encoding="utf-8")
    text = re.sub(r'versionCode\s+\d+', f"versionCode {version_code}", text, count=1)
    text = re.sub(r'versionName\s+"[^"]+"', f'versionName "{version}"', text, count=1)
    if "signingConfigs {" not in text:
        signing_block = '''    signingConfigs {
        release {
            if (System.getenv("ANDROID_KEYSTORE_PATH")) {
                storeFile file(System.getenv("ANDROID_KEYSTORE_PATH"))
                storeType "PKCS12"
                storePassword System.getenv("ANDROID_KEYSTORE_PASSWORD")
                keyAlias System.getenv("ANDROID_KEY_ALIAS")
                keyPassword System.getenv("ANDROID_KEY_PASSWORD")
            }
        }
    }
'''
        text = text.replace("    buildTypes {", signing_block + "    buildTypes {", 1)
    release_anchor = "    buildTypes {\n        release {\n            minifyEnabled false"
    if "signingConfig signingConfigs.release" not in text:
        text = text.replace(
            release_anchor,
            '    buildTypes {\n        release {\n'
            '            if (System.getenv("ANDROID_KEYSTORE_PATH")) {\n'
            '                signingConfig signingConfigs.release\n'
            '            }\n'
            '            minifyEnabled false',
            1,
        )
    gradle.write_text(text, encoding="utf-8")


def inject_bridge():
    """Copy the tiny Capacitor shell helper into www and load it last."""
    source = ROOT / "native" / "android-bridge.js"
    www = ROOT / "www"
    if not (www / "index.html").is_file():
        raise SystemExit("www/ was not restored yet. Extract the asset bundle first.")
    shutil.copyfile(source, www / "android-bridge.js")
    index = www / "index.html"
    text = index.read_text(encoding="utf-8")
    if "android-bridge.js" not in text:
        if "</body>" not in text:
            raise SystemExit("Cannot find </body> in www/index.html")
        text = text.replace("</body>", '  <script src="./android-bridge.js"></script>\n</body>', 1)
        index.write_text(text, encoding="utf-8")


def install_native_sources():
    """Install updater, voice and location permissions, plus the FileProvider path."""
    package = ANDROID / "app" / "src" / "main" / "java" / "com" / "myuoccjgc" / "shouyixing"
    package.mkdir(parents=True, exist_ok=True)
    for name in ("MainActivity.java", "AppUpdaterPlugin.java", "VoiceGuidePlugin.java", "OrientationGuidePlugin.java"):
        shutil.copyfile(ROOT / "native" / name, package / name)

    manifest = ANDROID / "app" / "src" / "main" / "AndroidManifest.xml"
    text = manifest.read_text(encoding="utf-8")
    anchor = '    <uses-permission android:name="android.permission.INTERNET" />'
    if anchor not in text:
        raise SystemExit("Cannot find INTERNET permission in AndroidManifest.xml")
    if "REQUEST_INSTALL_PACKAGES" not in text:
        text = text.replace(
            anchor,
            anchor
            + '\n    <uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES" />',
            1,
        )
    # Capacitor's WebChromeClient turns navigator.geolocation into the runtime
    # permission request. Android 12+ lets the user grant only approximate
    # location, so declare both and let the system show its normal choice.
    for permission in ("ACCESS_COARSE_LOCATION", "ACCESS_FINE_LOCATION"):
        if f'android.permission.{permission}' not in text:
            text = text.replace(
                anchor,
                anchor + f'\n    <uses-permission android:name="android.permission.{permission}" />',
                1,
            )
    # navigator.vibrate() in the WebView needs the normal VIBRATE permission.
    if 'android.permission.VIBRATE' not in text:
        text = text.replace(
            anchor,
            anchor + '\n    <uses-permission android:name="android.permission.VIBRATE" />',
            1,
        )
    if "<queries>" not in text:
        queries = '''    <queries>
        <intent>
            <action android:name="android.intent.action.VIEW" />
            <data android:mimeType="application/vnd.android.package-archive" />
        </intent>
        <intent>
            <action android:name="android.intent.action.TTS_SERVICE" />
        </intent>
    </queries>

'''
        text = text.replace("    <application", queries + "    <application", 1)
    elif "android.intent.action.TTS_SERVICE" not in text:
        text = text.replace(
            "    </queries>",
            '        <intent>\n            <action android:name="android.intent.action.TTS_SERVICE" />\n        </intent>\n    </queries>',
            1,
        )
    manifest.write_text(text, encoding="utf-8")

    paths = RES / "xml" / "file_paths.xml"
    paths.parent.mkdir(parents=True, exist_ok=True)
    paths.write_text(
        '<?xml version="1.0" encoding="utf-8"?>\n'
        '<paths xmlns:android="http://schemas.android.com/apk/res/android">\n'
        '    <cache-path name="updater_cache" path="updates/" />\n'
        '    <cache-path name="my_cache_images" path="." />\n'
        '    <external-path name="my_images" path="." />\n'
        '</paths>\n',
        encoding="utf-8",
    )


def main():
    if not (ANDROID / "app" / "build.gradle").is_file():
        raise SystemExit("android/ was not generated yet. Run `npx cap add android` first.")
    write_brand_resources()
    make_icons()
    make_splash()
    inject_bridge()
    install_native_sources()
    version, version_code = read_version()
    print(f"Android configured for v{version} ({version_code}): branding, updater + location permissions and signing.")


if __name__ == "__main__":
    main()
