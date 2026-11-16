# 下班倒计时 · Linux

Linux x64 桌面小组件源码，基于 Electron，与 Windows 版共用同一套 HTML/CSS/JS 核心。

## 环境

- Linux x64（X11 推荐；Wayland 的透明窗口支持取决于桌面环境）
- Node.js 20+
- npm
- 常见桌面运行库（见下）

## 开发运行

```bash
cd Linux
npm install
npm start
```

或：

```bash
sh scripts/start-dev.sh
```

## 打包

```bash
cd Linux
npm install
npm run build:linux
```

输出：

- `dist/linux-unpacked/`：可直接运行的目录
- `dist/offwork-countdown-linux-x64.tar.gz`：带启动脚本的压缩包

运行打包产物：

```bash
tar -xzf dist/offwork-countdown-linux-x64.tar.gz
cd linux-unpacked
chmod +x 启动.sh offwork-countdown
./启动.sh
```

想加入应用菜单：`./安装桌面图标.sh`。

## 数据位置

- 源码 `npm start`：`Linux/data/`（已被忽略）
- 打包产物：`~/.config/offwork-widget/data/`

## Linux 注意事项

- **透明窗口**需要桌面合成器：X11 一般正常；部分 Wayland 环境可能不透明，建议 X11 会话。
- **托盘图标**取决于桌面环境；没有托盘时窗口会保留在任务栏，不会消失找不回来。
- 中文显示成方块：安装 `fonts-noto-cjk`。
- Electron 沙箱报错时用 `./offwork-countdown --no-sandbox` 启动。
- Ubuntu/Debian 常见运行库：

  ```bash
  sudo apt install libnss3 libatk-bridge2.0-0 libgtk-3-0 \
    libasound2 libxss1 libgbm1 libx11-xcb1
  ```

## 说明

- 核心界面与逻辑和 `../Windows/` 相同；修改时请同步两边。
- 开机自启动开关只在打包产物中生效，会写入 `~/.config/autostart/`。
- 不要在仓库中提交 `data/`、`dist/`。
- 桌宠素材说明见仓库根目录 `ASSETS.md`。
