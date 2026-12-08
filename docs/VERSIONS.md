# 版本与分发方式

| 版本 | 目录 | 最低 API | 目标 API | 用途 |
| --- | --- | --- | --- | --- |
| 3.1.3 澎湃专版 | `v3-rust/` | 37 | 37 | 小米 / Redmi 的 Android 17（澎湃 OS 4），启用高刷与系统级适配 |
| 3.1.3 通用版 | `v3-rust/` | 35 | 36 | 各品牌 Android 15 及以上，功能一致，不带澎湃专属适配 |
| 1.0.0 基础版 | `legacy/v1.0.0-android/` | 见工程内说明 | — | 最小可运行框架，适合从底层改界面与逻辑 |
| 2.1.0 桌面版 | `desktop/` | Windows 10+ | — | Tauri 2 悬浮挂件，与手机共用计薪核心 |

两个 3.1.3 安装包共用包名 `com.cute.offwork.widget.v3` 与同一签名证书，可互相覆盖，也可覆盖 v1.0.0 正式版并保留记录。

## 自己构建两个版本

```powershell
cd v3-rust/android
.\gradlew.bat assembleUniversalRelease   # 通用版
.\gradlew.bat assembleHyperos4Release    # 澎湃专版
```

Gradle 任务名来自 `v3-rust/android/build.gradle` 中的 `productFlavors`。输出为未签名包，发布前用你自己的密钥签名；发布到已有用户的手机上时，必须沿用原证书，否则只能卸载重装。

## 从基础版开始改

`legacy/v1.0.0-android/` 是一个 WebView 加网页的完整工程，改 HTML/CSS 就能换界面，不需要 Rust 与 NDK。等需要原生手感或更稳的性能，再参考 `v3-rust/` 的 Dock 与 JNI 写法迁移。

## 桌面版

```powershell
cd desktop
npm ci
npm run build
npm run tauri build -- --no-bundle
```

产物为 `desktop/src-tauri/target/release/offwork-widget.exe`，运行时需在同一目录保留 `WebView2Loader.dll`。三种外观的尺寸与切换逻辑写在 `desktop/src/main.ts`，原生窗口调整在 `desktop/src-tauri/src/windows.rs`。

计薪规则只存在于 `desktop/src/core/`。改完跑 `node tools/build-shared.mjs`，即可把同一份逻辑交给网页或移动 WebView 使用；手机版的 Rust 核心与它保持相同的规则口径。
