# Contributing

感谢你愿意一起完善「下班倒计时」！欢迎 Issue、PR、主题、文档和翻译。

## 开发环境

- Node.js 20+
- Windows：Windows 10/11 x64
- Linux：常见桌面发行版，X11 推荐
- Android：JDK 17 + Android SDK 34 + Build-Tools 34.0.0

## 项目结构

- `Windows/` 和 `Linux/` 是两套独立的 Electron 源码，但**核心逻辑完全相同**。
  修改 `main.js`、`preload.js`、`index.html`、`css/`、`js/`、`assets/` 时，请同步两边。
- `Android/` 是 WebView 工程；手机界面在 `app/src/main/assets/`。
  桌面和手机的打卡/工资算法都来自 `js/calc.js`，改算法时请确认三端行为一致。

## 本地运行

```bash
# Windows
cd Windows
npm install
npm start

# Linux
cd Linux
npm install
npm start

# Android
cd Android
chmod +x gradlew
./gradlew assembleDebug
```

## 提交前检查

- [ ] 没有提交 `node_modules/`、`data/`、`dist/`、`build/`、`local.properties` 或个人设置。
- [ ] Windows / Linux 核心文件保持同步（如改了）。
- [ ] 桌面窗口能正常打卡、午休、下班、月统计。
- [ ] Android 没装 SDK 的话至少确认 JS 文件和资源路径没写错。
- [ ] UI 改动附上截图（Windows 和/或 Android）。
- [ ] 新增素材有明确授权，或来自可商用素材；详见 `ASSETS.md`。

## 代码风格

- 原生 JavaScript（ES5 风格为主，避免引入不必要依赖）。
- 不提交格式化工具产生的大规模无关 diff。
- 新功能尽量保持“本地优先”：不引入登录、云端、广告、统计 SDK。
- 文案使用中文时会尽量可爱，但不要影响可读性。

## Commit Message

推荐使用简洁的约定式前缀：

```text
feat: add pomodoro mode
fix: lunch countdown on android
docs: update linux build steps
style: tweak theme colors
```

## Pull Request

- 一个 PR 只做一件事，描述清楚改了什么、怎么验证。
- 关联相关 Issue（`Closes #123`）。
- 如果是 UI 改动，附 before/after 截图。
- 如果是平台特定改动，说明是否同步了其他平台。

## Bug 反馈

请使用 `.github/ISSUE_TEMPLATE/bug_report.yml`，附上：

- 平台和版本（Windows / Linux / Android，系统版本）
- 复现步骤
- 期望行为和实际行为
- 截图或日志

## 素材与授权

代码使用 MIT。桌宠立绘等素材有单独说明，见 `ASSETS.md`。请不要在 PR 中加入来源不明的图片、字体或音频。
