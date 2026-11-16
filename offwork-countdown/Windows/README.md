# 下班倒计时 · Windows

Windows 桌面小组件源码。使用 Electron + 原生 HTML/CSS/JavaScript，无框架、无网络请求。

## 环境

- Windows 10 / 11（x64）
- Node.js 20+
- npm

## 开发运行

```powershell
cd Windows
npm install
npm start
```

也可以双击 `scripts\start.vbs` 静默启动，或 `scripts\debug-start.bat` 查看日志。
`start.vbs` / `debug-start.bat` 需要先 `npm install`。

## 打包单文件 exe

```powershell
cd Windows
npm install
npm run build:win
# 或者
powershell -ExecutionPolicy Bypass -File scripts\build-windows.ps1
```

输出在 `dist\offwork-countdown-portable-1.0.0.exe`。这是 electron-builder 的 portable 目标：
单个 exe，双击即用，首次启动会先解压运行环境。

## 数据位置

- 源码 `npm start`：`Windows\data\`（已被 `.gitignore` 忽略）
- 打包后的 exe：`%APPDATA%\offwork-widget\data\`

数据不会上传。删除对应数据目录即可重置。

## 源码结构

```
Windows/
├─ main.js            Electron 主进程：窗口、托盘、IPC、数据读写
├─ preload.js         contextBridge 安全接口
├─ index.html         小组件页面
├─ css/widget.css     主题、响应式布局、动效
├─ js/calc.js         打卡、工资、午休计算（UMD，桌面和手机共用）
├─ js/renderer.js     界面、桌宠、月统计、设置
├─ assets/            桌宠、应用图标
├─ scripts/           启动与打包脚本
└─ package.json       依赖与 electron-builder 配置
```

## 说明

- 桌面版和 Linux 版共用同一套 Electron 源码；如果修改核心逻辑，请同步 `../Linux/` 下的对应文件。
- 开机自启动开关只在打包后的程序中生效（源码模式下 Electron 的路径不是最终 exe）。
- 应用数据存放在用户目录，不要把 `data/` 提交到仓库。
- 桌宠素材说明见仓库根目录 `ASSETS.md`。
