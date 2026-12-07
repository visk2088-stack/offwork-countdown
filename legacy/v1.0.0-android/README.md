# 下班倒计时 · Android

Android 独立版源码：原生 Android WebView 外壳 + 纯 HTML/CSS/JavaScript 手机界面。
数据完全保存在手机 WebView 的 localStorage 中，不需要电脑、不需要网络。

## 环境

- Android Studio（推荐）或 Android SDK Command-line Tools
- JDK 17
- Android SDK Platform 34、Build-Tools 34.0.0
- 最低 Android 7.0（minSdk 24），targetSdk 34

## 用 Android Studio 打开

用 Android Studio 打开本 `Android/` 文件夹，等待 Gradle 同步后运行 `app`。
`local.properties` 由 Android Studio 自动生成，已在 `.gitignore` 中忽略。

## 命令行编译

需要先设置 `ANDROID_HOME`（或创建 `local.properties`，内容示例见 `local.properties.example`）。

```bash
cd Android
chmod +x gradlew
./gradlew assembleDebug
```

Windows：

```powershell
cd Android
.\gradlew.bat assembleDebug
```

输出：

```
app/build/outputs/apk/debug/app-debug.apk
```

Android Studio 里也可以直接 Build → Build APK(s)。

## 架构

```
Android/
├─ app/src/main/java/com/cute/offwork/widget/MainActivity.java  WebView 外壳、返回键处理
├─ app/src/main/assets/
│  ├─ index.html       手机界面
│  ├─ css/mobile.css
│  ├─ js/calc.js       打卡/工资计算（和桌面版共用算法）
│  └─ js/mobile.js     手机端逻辑，数据存 localStorage
├─ app/src/main/res/   图标、主题、字符串
├─ settings.gradle / build.gradle / gradle.properties
└─ gradlew / gradle/   Gradle Wrapper 8.7
```

WebView 通过 AndroidX `WebViewAssetLoader` 加载 `https://appassets.androidplatform.net/assets/index.html`，
因此 localStorage 有稳定的安全来源（app 私有目录），不依赖 file://。

## 数据与权限

- 设置、今日打卡、月统计都存在 App 私有 WebView localStorage。
- 清除 App 数据或卸载会清空记录；升级安装会保留。
- Manifest 声明了 `INTERNET` 权限，是为了 WebView 的 https 本地资源加载稳定；
  应用没有任何业务网络请求、没有上传逻辑。
- 无广告、无统计 SDK。

## 说明

- 手机版和 Windows/Linux 桌面版是**两套独立数据**，不会自动同步。
- 手机版不常驻后台，关闭后不会推送提醒；重新打开会按时间戳继续计算。
- 如果要修改手机界面，改 `app/src/main/assets/` 下的 HTML/CSS/JS 后重新打包。
- 桌宠素材说明见仓库根目录 `ASSETS.md`。
