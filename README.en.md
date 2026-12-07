# OffWork Countdown (Android)

A local-first countdown to quitting time. Punch in once and the home screen shows, second by second, how long is left in your shift and how much you have earned so far. Overnight shifts keep counting past midnight. No account, no cloud sync, no ads.

This repository now keeps the **Android app only**. The Windows and Linux widgets are no longer maintained; their sources remain in the `v1.0.0` tag and in this repository's history.

## Downloads

| Build | Devices | Package |
| --- | --- | --- |
| HyperOS 4 / Android 17 | Xiaomi and Redmi devices on Android 17 | [APK](https://github.com/visk2088-stack/offwork-countdown/releases/download/v3.1.3/offwork-countdown-3.1.3-hyperos4.apk) |
| Universal (recommended) | Any brand, Android 15 or later | [APK](https://github.com/visk2088-stack/offwork-countdown/releases/download/v3.1.3/offwork-countdown-3.1.3-universal.apk) |
| v1.0.0 base | Start from the simplest framework | [APK](https://github.com/visk2088-stack/offwork-countdown/releases/download/v1.0.0/offwork-countdown-android.apk) |

Both 3.1.3 builds share one package name and one signing certificate, so they upgrade in place and keep your records. Uninstalling clears the data.

The universal build targets API 36 with a minimum of API 35. The HyperOS build requires API 37 and adds the display and system integrations used on HyperOS 4. Features are the same.

## Features

- Pay accumulates by the second from your daily rate; early clock-out settles on the time actually paid.
- Flexible clock-in, a configurable lunch break that pauses pay, and overnight shifts that cross midnight.
- Make-up punches and a monthly summary of attendance, paid hours and estimated pay.
- JSON backup with a preview of duplicates and conflicts before merging.
- A draggable pill Dock that follows your finger continuously and lands on a tab by speed.

## Build

Requires JDK 17, Android SDK 37, NDK 28.2.13676358, Rust stable and `cargo-ndk`.

```powershell
cd v3-rust/android
cargo install cargo-ndk --locked
.\gradlew.bat assembleUniversalRelease
.\gradlew.bat assembleHyperos4Release
```

See [v3-rust/README-Rust.md](v3-rust/README-Rust.md) for details. To modify the interface with the least setup, start from `legacy/v1.0.0-android/`.

Records never leave the device; the app requests no network permission.
