# 第三方依赖说明

本项目在构建和运行时使用以下开源项目，感谢它们的作者：

## 桌面端（Windows / Linux）

- **Electron** — MIT License
  https://github.com/electron/electron
- **electron-builder** — MIT License
  https://github.com/electron-userland/electron-builder
- **Node.js / npm** — 仅构建时需要
  https://nodejs.org/

桌面端的界面、计算和交互代码为项目原创，未使用前端 UI 框架。

## Android

- **AndroidX WebKit** (`androidx.webkit:webkit`) — Apache License 2.0
  https://developer.android.com/jetpack/androidx/releases/webkit
- **Android Gradle Plugin** — Apache License 2.0
  https://developer.android.com/build
- **Gradle** — Apache License 2.0
  https://gradle.org/
- **Gradle Wrapper** — Apache License 2.0

Android 端使用系统 WebView 渲染 HTML/CSS/JavaScript 界面，Web 界面代码为项目原创。

## 其他

- 中文字体使用操作系统自带字体，不随本项目分发。
- 桌宠立绘与图标素材有单独说明，见 `ASSETS.md`。

如果发现遗漏的第三方声明，欢迎提 Issue 补充。
