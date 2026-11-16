# GitHub 创建仓库 & 发布填写参考

仓库地址：`https://github.com/visk2088-stack/offwork-countdown`

按下面的内容直接复制粘贴即可。

---

## 1. 新建仓库页面（你截图这一页）

| 字段 | 填写 |
| --- | --- |
| Owner | `visk2088-stack`（保持截图里的账号） |
| Repository name | `offwork-countdown` |
| Description | 见下方“仓库描述” |
| Visibility | **Public / 民众** |
| 添加 README 文件 | **关闭**（`离开`）——我们要上传自己的 README |
| 添加 .gitignore | **没有 .gitignore 文件** |
| 添加许可证 | **无许可证**——上传我们自己的 `LICENSE`，GitHub 会自动识别 MIT |

### 仓库描述（350 字符以内，直接粘贴）

```text
🐋 可爱风下班倒计时 / 工资计时桌面小组件 + Android App｜Windows · Linux · Android。按天计薪、弹性打卡、提前到补录、午休计时、月统计补卡、桌宠与每秒入账动效；本地优先、开源免费。Cute local-first off-work countdown & daily-pay widget.
```

### 为什么这样填

- README 关闭：我们已经有排版好的 `README.md`，让 GitHub 自动生成反而会多一个空白 README。
- .gitignore 选无：项目里有完整的 `.gitignore`，会自动忽略 node_modules、data、构建产物。
- License 选无：上传 `LICENSE` 后 GitHub 会自动识别 MIT，避免两套 License。
- 描述同时包含中文和英文关键词，方便被 GitHub 搜索和推荐。

## 2. 创建后上传源码

**推荐：GitHub Desktop**（会自动带上 `.gitignore`、`.github` 等隐藏文件）
1. 安装 GitHub Desktop，登录 `visk2088-stack`。
2. File → Add local repository → 选择 `D:\time\opensource\offwork-countdown`。
3. 如果提示该目录还不是 Git 仓库，选「create a repository」并按默认设置初始化。
4. Commit message：`feat: initial open-source release v1.0.0`
5. Publish repository，取消勾选 “Keep this code private”。

**或者网页上传**：
1. 创建空仓库后，点 **uploading an existing file**。
2. 打开 `D:\time\opensource\offwork-countdown`，把里面的**所有文件和文件夹**拖进去。
3. 注意 `.gitignore`、`.github` 是隐藏文件，Windows 资源管理器需要开启「显示隐藏的项目」才能一起拖；如果没有带上，可以稍后手工补。
4. Commit changes。

**不要上传**：
- `D:\time\opensource\archives`（源码压缩包）
- `D:\time\opensource\release-assets`（二进制安装包，传到 Releases）
- `node_modules`、`data`、`dist`、`build`、`local.properties`

## 3. 仓库 About（右上角齿轮）

**Description**：和创建时一致，直接粘贴上面的仓库描述。

**Topics**（20 个，逐个添加）：

```text
electron
desktop-widget
android
android-app
linux
windows
countdown
off-work
salary
daily-pay
productivity
time-tracker
work-life-balance
cute
desktop-pet
javascript
java
webview
local-first
open-source
```

**Website**：留空，或填 Releases 地址：
`https://github.com/visk2088-stack/offwork-countdown/releases`

**Social preview**：上传 `docs/screenshots/social-preview.png`。
一张好看的预览图会明显提高别人点进来的概率。

## 4. 发布 v1.0.0 Release

源码上传完成后：

1. 右侧 **Releases → Create a new release**
2. **Choose a tag**：`v1.0.0` → Create new tag
3. **Release title**：

```text
v1.0.0 · 下班倒计时首个开源版本
```

4. **Release notes**：

```markdown
## 🐋 下班倒计时 v1.0.0

跨平台、本地优先的下班倒计时 / 按天计薪小工具。

### 三端
- Windows 桌面小组件（Electron 单文件便携 exe）
- Linux 桌面小组件（Electron x64）
- Android 独立 App（Android WebView，Android 7.0+）

### 功能
- 按天计薪、每秒实时入账
- 弹性打卡 09:00–10:00 / 18:00–19:00
- 提前到补录，提前多久来就提前多久走
- 午休 12:00–13:30 专属倒计时，午休不计薪
- 月统计 + 补卡
- 小桌宠、5 种主题、半透明/可缩放桌面窗口
- 所有数据保存在本地，无账号、无云同步、无广告

### 安装
- Windows：下载 `offwork-countdown-windows-x64-portable.exe`，双击运行
- Linux：下载 `offwork-countdown-linux-x64.tar.gz`，解压后 `./启动.sh`
- Android：下载 `offwork-countdown-android.apk`，允许未知来源安装

### 说明
- Linux 透明窗口需要合成器（推荐 X11）；托盘支持取决于桌面环境。
- Android 版与桌面版数据独立，不自动同步。
- 代码 MIT；桌宠立绘素材有单独授权说明，见 ASSETS.md。
```

5. **Attach binaries**（从 `D:\time\opensource\release-assets` 拖入）：
   - `offwork-countdown-windows-x64-portable.exe`
   - `offwork-countdown-linux-x64.tar.gz`
   - `offwork-countdown-android.apk`
   - `SHA256SUMS.txt`
6. Publish release。

> README 里的 `releases/latest/download/...` 下载链接就是给这个 Release 用的；发布后自动生效。

## 5. 让更多人看到的设置

- **仓库保持 Public**。
- **About 描述 + Topics 填满**：这是 GitHub 搜索和推荐的主要入口。
- **Social preview 上传**：别人分享链接时显示这张图。
- **Releases 上传三个安装包**：README 的下载按钮才不是空的。
- **Pin 到个人主页**：GitHub 个人主页 → Customize your pins → 勾选这个仓库。
- **README 顶部有截图 + 下载表格 + 中英文说明**：别人 10 秒内能判断要不要点 Star。
- **发布后可以发到**：V2EX、少数派、小红书、B 站、即刻、Reddit 的 r/electron / r/androidapps / r/opensource、Hacker News Show HN。
  推广文案见 `D:\time\opensource\推广文案.md`。

## 6. 第一次提交说明（可选）

```text
feat: initial open-source release v1.0.0

- Windows/Linux Electron widget
- Android WebView app
- local-first data, no account or telemetry
- MIT licensed code; artwork has separate notice
```

## 7. 对外介绍文案（直接复制）

> 做了一个可爱风的下班倒计时：Windows 桌面小组件 + Linux 桌面版 + Android App。
> 按天计薪，每秒看到今天赚了多少；支持弹性打卡、提前到补录、午休倒计时、月统计补卡，还有一只小桌宠。
> 全部本地运行，无账号、无广告、无云同步。代码 MIT 开源，欢迎来改主题/加功能。
> https://github.com/visk2088-stack/offwork-countdown
