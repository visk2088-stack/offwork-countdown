# 🐋 下班倒计时 · OffWork Countdown

手机和电脑上都能用的「下班倒计时 / 工资计时」小工具。上班打一次卡，屏幕上的数字就开始按秒入账，一直到下班；午休自动暂停，下班后还能按倍率继续算加班。

<p align="center">
  <a href="https://github.com/visk2088-stack/offwork-countdown/releases/latest"><img alt="最新版本" src="https://img.shields.io/github/v/release/visk2088-stack/offwork-countdown?color=ff9fc4"></a>
  <img alt="平台" src="https://img.shields.io/badge/platform-Android%20%7C%20Windows-8fa9ff">
  <img alt="许可" src="https://img.shields.io/badge/license-MIT-blue">
</p>

<p align="center"><img src="docs/screenshots/mobile-home.png" width="330" alt="手机首页"></p>

## ⬇️ 下载

| 平台 | 版本 | 安装包 |
| --- | --- | --- |
| Windows 64 位 | 2.1.0 | [安装包（推荐）](https://github.com/visk2088-stack/offwork-countdown/releases/download/v2.1.0-desktop/Offwork-Widget-2.1.0-Setup.exe) · [免安装版](https://github.com/visk2088-stack/offwork-countdown/releases/download/v2.1.0-desktop/Offwork-Widget-2.1.0-Windows-x64.zip) |
| 小米 / Redmi（Android 17） | 3.1.3 | [澎湃专版 APK](https://github.com/visk2088-stack/offwork-countdown/releases/download/v3.1.3/offwork-countdown-3.1.3-hyperos4.apk) |
| 各品牌 Android 15+ | 3.1.3 | [通用版 APK](https://github.com/visk2088-stack/offwork-countdown/releases/download/v3.1.3/offwork-countdown-3.1.3-universal.apk) |
| 想自己改 | 1.0.0 | [基础版 APK](https://github.com/visk2088-stack/offwork-countdown/releases/download/v1.0.0/offwork-countdown-android.apk) |

Windows 安装包双击安装，会在桌面和开始菜单生成快捷方式，可在「设置 → 应用」里卸载，不需要管理员权限。免安装版解压后运行 EXE，旁边保留 `WebView2Loader.dll`。手机上装过旧版的话，直接覆盖安装即可，打卡记录会保留。

## 🖥️ 桌面挂件

平时缩在屏幕角落，不占任务栏，鼠标移上去才出现按钮。

| 极简微仪表 | 大字条形 | 摸鱼小桌宠 |
| --- | --- | --- |
| <img src="docs/screenshots/desktop-card.png" width="260"> | <img src="docs/screenshots/desktop-strip.png" width="260"> | <img src="docs/screenshots/desktop-pet.png" width="150"> |

- **三种外观**：244 × 98 微仪表、288 × 58 大字条、164 × 192 小桌宠。切换时窗口底部中心保持在原处，不会在屏幕上乱跳。
- **桌宠随状态换姿势**：工作、午休、最后 30 分钟冲刺、下班、加班各有一套表情，午休时还会告诉你还剩多久。
- **弹性打卡**：默认 09:00–10:00 上班窗口。09:30 打卡，预计 18:30 下班；工作按实际时长顺延。
- **午休计时**：默认 12:00–13:30，可改时间或关掉。午休期间金额暂停，倒计时改为午休剩余。
- **加班计费**：下班后手动开启，倍率可填 1～3 之间的小数，例如 1.75。每段加班按开启时的倍率结算。
- **防社死**：`Alt+H` 一秒把金额打成 `¥ ***.***`，快捷键和隐私状态都能记住。
- **托盘常驻**：左键显示/隐藏，右键切换外观、置顶、开机自启、打开设置或退出。

<img src="docs/screenshots/desktop-settings.png" width="380" alt="设置窗口">

## 📱 手机应用

- **按秒入账**：日薪和月薪都行，月薪按每月计薪天数折算（默认 21.75 天）。
- **夜班连算**：班次跨过零点仍按同一班继续，不会在午夜重置。
- **补卡与月统计**：忘了打卡可以补卡，按月看出勤天数、计薪小时和预计收入。
- **备份换机**：「设置 → 数据」导出 JSON，导入前先看冲突数量再合并，同一份文件重复导入不会重复记账。
- **连续跟手 Dock**：底部胶囊跟着手指滑动，松手按速度落位，回弹中还能再次接管。

## ✨ 两端共用一套规则

桌面端和手机端的计薪算法来自同一份 TypeScript 模块：日薪 / 月薪折算、午休扣除、跨夜班次、弹性打卡、加班倍率、三位小数都在 `desktop/src/core/`。它不依赖窗口，可以单独构建给 Web 或移动 WebView 使用：

```powershell
cd desktop
node tools/build-shared.mjs   # 产出 build/shared-core/offwork-core.js
```

## 🧱 项目结构

```
v3-rust/         手机版（Rust 核心 + 原生 Android 宿主 + 网页界面）
├─ core/         班次、计薪、提醒判断、Dock 物理
├─ android/      JNI、通知、手势、窗口适配
├─ assets/       四个页面的 HTML / CSS / JS
└─ docs/         Dock 与高刷实现说明
desktop/         桌面版（Tauri 2 + Rust + TypeScript）
├─ src/core/     与手机共用的计薪引擎
├─ src/platform/ 浏览器 localStorage / Tauri 宿主桥
├─ src-tauri/    窗口、托盘、全局快捷键、开机自启
└─ public/       桌宠素材
legacy/v1.0.0-android/   1.0 基础版，改界面从这套最简单的工程起步
docs/            截图、版本说明、各版本构建方式
```

## 🛠️ 自己编译

手机版需要 JDK 17、Android SDK 37、NDK 28.2.13676358、Rust 与 `cargo-ndk`：

```powershell
cd v3-rust/android
.\gradlew.bat assembleUniversalRelease   # 通用版
.\gradlew.bat assembleHyperos4Release    # 澎湃专版
```

桌面版需要 Node.js 22.12+、Rust stable 和 Tauri 2 的 Windows 构建环境：

```powershell
cd desktop
npm ci
npm run build
npm run tauri build -- --no-bundle
```

详细说明见 [`v3-rust/README-Rust.md`](v3-rust/README-Rust.md)、[`desktop/README-DESKTOP.md`](desktop/README-DESKTOP.md) 和 [`docs/VERSIONS.md`](docs/VERSIONS.md)。

## 📄 版本记录

- [CHANGELOG.md](CHANGELOG.md)：各版本改动
- [docs/RELEASE-3.1.3.md](docs/RELEASE-3.1.3.md)：手机版 3.1.3 发布说明

## 🔐 隐私

所有记录只保存在本机。手机应用不申请网络权限，桌面挂件没有联网功能，也没有埋点和第三方统计；清除数据或卸载即清空。素材版权见 [ASSETS.md](ASSETS.md)，第三方依赖见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
