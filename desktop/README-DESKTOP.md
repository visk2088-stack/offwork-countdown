# 下班倒计时 · 桌面挂件

一个显示今日入账和下班剩余时间的本地挂件。桌面宿主使用 Tauri 2 和 Rust，班次与计薪由纯 TypeScript 模块计算，界面使用 TypeScript 与 CSS。

## 在 Windows 使用

- 双击 Windows x64 可执行文件，悬浮卡片以 244 × 98 逻辑像素显示。托盘图标用于找回隐藏的窗口。
- 在托盘的「外观模式」或悬浮窗的外观按钮切换「极简微仪表」与「摸鱼小桌宠」。仪表有标准与迷你两种尺寸，桌宠模式使用 164 × 192 逻辑像素。金额、班次、加班和隐私共用一套状态。
- 把指针移入卡片显示操作。双击空白处切换到 288 × 58 的大字条形胶囊，拖动空白处调整位置。
- 弹性班次默认在 09:00–10:00 打上班卡。以 09:00–18:00 为基准，09:30 上班打卡，预计 18:30 下班。开启午休时，按设置的午休区间暂停累计收入，显示距离午休结束的剩余时间；结束后自动恢复计薪。
- 在托盘右键菜单打开设置，填好班次、午休和日薪或月薪，每月计薪天数默认 21.75。卡片显示三位小数，迷你模式显示两位。
- `Alt+H` 切换金额打码；快捷键可以在设置中修改。开启内容保护后，具体共享或录制软件的表现仍取决于系统和捕获方式。
- 午休从有效工时中扣除，期间保留已累计金额，完整班次结束显示全额日薪。下班后可手动开启加班计费。在设置中输入 1 至 3 的倍率（例如 1.75），保存后用于下一段加班；已经开始的加班按开启时的倍率结算。
- 想退出应用时，从托盘右键菜单选择退出。Windows WebView2 Runtime 为运行依赖。

## 构建

使用 Node.js 22.12+、Rust stable 和对应平台的 Tauri 2 构建环境。Windows 使用 WebView2 和 C++ 链接工具链。工程根目录：

```powershell
npm ci
npm run build
npm run tauri build -- --no-bundle
```

`npm run dev` 可进行浏览器预览，`npm run tauri dev` 启动原生桌面开发模式。浏览器预览使用 localStorage；全局热键、托盘、置顶、开机自启和内容保护由桌面系统提供。

## 多端复用

`src/core/` 不依赖桌面窗口。`src/platform/` 选择浏览器存储或 Rust 宿主。桌面与浏览器可以直接消费同一个 `snapshot(config, now, session)`。现有手机 APK 独立发布；本工程提供的是可被移动 WebView 引入的模块，设备之间的薪资与设置分别保存在本机。

```powershell
node tools/build-shared.mjs
```

将 `build/shared-core/offwork-core.js` 复制到网页或移动 WebView 的本地资源。示例：

```html
<p id="pay"></p><script src="offwork-core.js"></script>
<script>
const config = OffworkCore.normalizeConfig({ payMode: 'day', dayRate: 500 });
function render() {
  const state = OffworkCore.snapshot(config, new Date());
  document.querySelector('#pay').textContent = OffworkCore.formatMoney(state.earned);
}
render(); setInterval(render, 1000);
</script>
```
