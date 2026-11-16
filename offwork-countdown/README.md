# 🐋 下班倒计时 · OffWork Countdown

<p align="center">
  <a href="https://github.com/visk2088-stack/offwork-countdown/releases/latest">
    <img alt="release" src="https://img.shields.io/github/v/release/visk2088-stack/offwork-countdown?color=ff9fc4">
  </a>
  <img alt="platform" src="https://img.shields.io/badge/platform-Windows%20%7C%20Linux%20%7C%20Android-8fa9ff">
  <img alt="license" src="https://img.shields.io/badge/license-MIT-blue">
  <img alt="stars" src="https://img.shields.io/github/stars/visk2088-stack/offwork-countdown?style=social">
</p>

**一个可爱风、本地优先的「下班倒计时 / 工资计时」小工具。**

按天计薪，每秒看到今天又赚了多少；支持弹性打卡、提前到补录、午休计时、月统计补卡。
Windows / Linux 桌面小组件 + Android 独立 App，还有一只小桌宠陪你上班。开源、免费、无账号、无广告。

[⬇️ 下载](#-下载) · [✨ 功能](#-功能) · [🧱 从源码构建](#-从源码构建) · [English](README.en.md)

![Windows 桌面效果](docs/screenshots/desktop.png)

## ⬇️ 下载

| 平台 | 安装包 | 说明 |
| --- | --- | --- |
| Windows | [单文件便携版](https://github.com/visk2088-stack/offwork-countdown/releases/latest/download/offwork-countdown-windows-x64-portable.exe) | 双击即用，免安装 |
| Linux | [x64 图形版](https://github.com/visk2088-stack/offwork-countdown/releases/latest/download/offwork-countdown-linux-x64.tar.gz) | 解压后 `./启动.sh` |
| Android | [独立 APK](https://github.com/visk2088-stack/offwork-countdown/releases/latest/download/offwork-countdown-android.apk) | Android 7.0+ |

> 如果上面链接提示没有文件，说明对应的 Release 还没发布；可以先到 [Releases](https://github.com/visk2088-stack/offwork-countdown/releases) 页面查看。
> Windows 首次运行如果 SmartScreen 提示未知发布者，点「更多信息」→「仍要运行」即可。

## ✨ 功能

- **按天计薪**：只填日薪，收入按秒累计；下班/提前收工按实际计薪时间结算。
- **弹性打卡**：默认上班 09:00–10:00、下班 18:00–19:00；每天在岗 9 小时（含午休 1.5 小时），实际计薪 7.5 小时。
- **提前到补录**：08:30 到岗就 17:30 下班，提前多久来就提前多久走；打卡后也能修改。
- **午休计时**：12:00–13:30 自动切换到午休界面，收入暂停，结束继续。
- **月统计**：按天计薪统计出勤天数、计薪小时和预计收入；忘记打卡可以补卡。
- **小桌宠**：蓝发小鲸鲸会陪你上班、午休、下班，点一下会跳。
- **每秒入账动效**：工作状态每秒飘出一个 `+¥` 气泡，金额轻轻跳动。
- **可爱外观**：5 种主题、半透明卡片、可拖拽缩放、整体透明度、置顶、开机自启动。
- **本地优先**：数据只保存在本机/手机本地；无登录、无云同步、无广告、无统计 SDK。

## 🖥️ 三端

| 平台 | 形态 | 技术 | 源码 |
| --- | --- | --- | --- |
| Windows | 桌面小组件 / 单文件 exe | Electron + 原生 HTML/CSS/JS | [`Windows/`](Windows/) |
| Linux | 桌面小组件 / tar.gz | Electron + 原生 HTML/CSS/JS | [`Linux/`](Linux/) |
| Android | 独立 App | Android WebView + 原生 HTML/CSS/JS | [`Android/`](Android/) |

> Windows 和 Linux 共用同一套 Electron 核心代码；修改核心逻辑时请同步两边。

## 🧱 从源码构建

需要 Node.js 20+。

### Windows

```powershell
cd Windows
npm install
npm start          # 开发运行
npm run build:win  # 单文件便携 exe
```

### Linux

```bash
cd Linux
npm install
npm start           # 开发运行
npm run build:linux # linux-unpacked + tar.gz
```

Linux 的透明无边框窗口需要桌面合成器（X11 一般没问题）；Wayland 部分环境可能不透明，托盘支持取决于桌面环境。详见 [`Linux/README.md`](Linux/README.md)。

### Android

需要 JDK 17、Android SDK Platform 34、Build-Tools 34.0.0。

```bash
cd Android
chmod +x gradlew
./gradlew assembleDebug
```

APK 输出：`Android/app/build/outputs/apk/debug/app-debug.apk`。也可以用 Android Studio 直接打开 `Android/`。

## 🗂️ 项目结构

```
offwork-countdown/
├─ Windows/                 Windows Electron 源码 + 启动/打包脚本
├─ Linux/                   Linux Electron 源码 + 启动/打包脚本
├─ Android/                 Android WebView 工程 + 手机界面
├─ docs/screenshots/        README 截图
├─ .github/                 Issue / PR 模板
├─ README.md
├─ README.en.md
├─ LICENSE                  MIT（代码）
├─ ASSETS.md                桌宠/图标素材版权说明
├─ THIRD_PARTY_NOTICES.md   第三方依赖
├─ CHANGELOG.md
├─ CONTRIBUTING.md
├─ SECURITY.md
└─ GITHUB.md                仓库 About / Topics / Release 填写参考
```

## 🔐 数据与隐私

- 桌面版数据在用户目录：Windows `%APPDATA%\offwork-widget\data`，Linux `~/.config/offwork-widget/data`。
- Android 数据在 App 私有 WebView localStorage。
- 没有账号系统、云同步、埋点或业务网络请求；卸载/清除数据即清空。
- 不要把 `data/` 提交到仓库；`.gitignore` 已忽略。

## 📸 更多截图

| 设置 | 月统计 | Android |
| --- | --- | --- |
| ![设置](docs/screenshots/settings.png) | ![月统计](docs/screenshots/stats.png) | ![Android](docs/screenshots/android.png) |

## ❓ 常见问题

**Q：需要联网吗？**
不需要，纯本地工具。

**Q：桌面版和手机版数据同步吗？**
不同步，两端是独立数据；手机版可以手动补卡。

**Q：Linux 透明窗口不透明 / 没有托盘？**
透明窗口需要合成器，建议 X11；托盘取决于桌面环境，没有托盘时会保留在任务栏。详见 [`Linux/README.md`](Linux/README.md)。

**Q：Android 安装提示「未知来源」？**
这是未上架商店的本地 APK，允许文件管理器安装即可；没有广告，也没有业务联网行为。

**Q：可以商用/二次开发吗？**
代码是 MIT；桌宠立绘等素材有单独说明，详见 [`ASSETS.md`](ASSETS.md)。商用前请确认素材授权，或替换成自己的图。

**Q：为什么 Windows/Linux 源码看起来一样？**
为了三端源码各自独立可构建，桌面核心分别放了一份；改核心逻辑时请同步 `Windows/` 与 `Linux/`。

## 🤝 贡献

欢迎 Issue / PR：修 bug、加主题、加功能、补文档都可以。提交前请阅读 [`CONTRIBUTING.md`](CONTRIBUTING.md)。

如果这个项目让你少盯了几次时钟，欢迎点一个 ⭐ **Star**，也欢迎把它分享给同样需要「下班倒计时」的朋友。

## 📄 License

代码使用 [MIT License](LICENSE)。桌宠立绘、图标及截图中的角色素材版权归原提供者所有，详见 [`ASSETS.md`](ASSETS.md)。

---

### English

**OffWork Countdown** is a cute, local-first off-work countdown & daily-pay earnings widget for Windows, Linux and Android.
Flexible clock-in, early-arrival backfill, lunch timer, monthly attendance & makeup records, a desktop pet, per-second earnings animation, themes and transparency.
No account, no cloud, no telemetry. Code is MIT licensed; artwork has separate terms — see [`ASSETS.md`](ASSETS.md).

[English README](README.en.md) · [Download the latest release](https://github.com/visk2088-stack/offwork-countdown/releases/latest)
