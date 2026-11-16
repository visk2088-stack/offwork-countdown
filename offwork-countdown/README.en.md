# 🐋 OffWork Countdown

<p align="center">
  <a href="https://github.com/visk2088-stack/offwork-countdown/releases/latest">
    <img alt="release" src="https://img.shields.io/github/v/release/visk2088-stack/offwork-countdown?color=ff9fc4">
  </a>
  <img alt="platform" src="https://img.shields.io/badge/platform-Windows%20%7C%20Linux%20%7C%20Android-8fa9ff">
  <img alt="license" src="https://img.shields.io/badge/license-MIT-blue">
</p>

**A cute, local-first off-work countdown & daily-pay earnings widget for Windows, Linux and Android.**

Watch today's earnings tick up every second. Flexible clock-in, early-arrival backfill, lunch timer, monthly attendance with makeup records, a desktop pet, and a per-second earnings animation.
Open source, free, no account, no ads.

[Download](#download) · [Features](#features) · [Build](#build-from-source) · [中文](README.md)

![Windows desktop widget](docs/screenshots/desktop.png)

## Download

| Platform | Package | Notes |
| --- | --- | --- |
| Windows | [Portable exe](https://github.com/visk2088-stack/offwork-countdown/releases/latest/download/offwork-countdown-windows-x64-portable.exe) | Double-click, no install |
| Linux | [x64 tar.gz](https://github.com/visk2088-stack/offwork-countdown/releases/latest/download/offwork-countdown-linux-x64.tar.gz) | Extract and `./启动.sh` |
| Android | [APK](https://github.com/visk2088-stack/offwork-countdown/releases/latest/download/offwork-countdown-android.apk) | Android 7.0+ |

If a download link shows no file yet, check the [Releases](https://github.com/visk2088-stack/offwork-countdown/releases) page.

## Features

- **Paid by the day** — enter a daily rate and watch earnings accumulate in real time.
- **Flexible clock-in** — 09:00–10:00 in, 18:00–19:00 out; 9 hours in office including a 1.5-hour unpaid lunch (7.5 paid hours).
- **Early-arrival backfill** — arrive at 08:30, leave at 17:30; editable after clocking in.
- **Lunch timer** — automatically switches at 12:00–13:30 and pauses earnings.
- **Monthly statistics** — attendance days, paid hours and estimated income; add makeup records for missed days.
- **Desktop pet** — a chibi whale companion; tap to make it jump.
- **Per-second earnings animation** — floating `+¥` bubbles and a little money bump.
- **Cute UI** — five themes, transparent frameless window, resizable, opacity control.
- **Local-first** — no account, no cloud, no ads, no telemetry.

## Platforms

| Platform | Form | Stack | Source |
| --- | --- | --- | --- |
| Windows | Desktop widget / portable exe | Electron + vanilla HTML/CSS/JS | [`Windows/`](Windows/) |
| Linux | Desktop widget / tar.gz | Electron + vanilla HTML/CSS/JS | [`Linux/`](Linux/) |
| Android | Standalone app | Android WebView + vanilla HTML/CSS/JS | [`Android/`](Android/) |

## Build from source

Requires Node.js 20+.

### Windows

```powershell
cd Windows
npm install
npm start
npm run build:win
```

### Linux

```bash
cd Linux
npm install
npm start
npm run build:linux
```

Linux needs a compositor for the transparent window (X11 recommended). Tray support depends on the desktop environment.

### Android

Requires JDK 17, Android SDK Platform 34 and Build-Tools 34.0.0.

```bash
cd Android
chmod +x gradlew
./gradlew assembleDebug
```

Output: `Android/app/build/outputs/apk/debug/app-debug.apk`.

## Project structure

```
offwork-countdown/
├─ Windows/            Electron app + Windows scripts
├─ Linux/              Electron app + Linux scripts
├─ Android/            Android WebView project
├─ docs/screenshots/   README images
├─ .github/            Issue and PR templates
├─ GITHUB.md           GitHub repo/release copy-paste guide
└─ ASSETS.md           Artwork notice (code is MIT; artwork is separate)
```

## Privacy

All data stays local. Desktop builds store JSON files in the user data directory; the Android app uses private WebView localStorage. Nothing is uploaded, and there is no telemetry.

## License

Code is [MIT licensed](LICENSE). The bundled pet artwork and derived icons have a separate notice — see [`ASSETS.md`](ASSETS.md).

---

If this project saves you from staring at the clock, a ⭐ **Star** is appreciated.
