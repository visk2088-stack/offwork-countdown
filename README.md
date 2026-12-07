# 🐋 下班倒计时 · OffWork Countdown

今天几点能下班？扣掉午休，这一班已经挣了多少？打开应用，设好班次，上班时打一次卡，首页就会按秒显示剩余时间和累计收入。跨过午夜的夜班也按同一班次接着算，记录只留在本机。

<p align="center">
  <a href="https://github.com/visk2088-stack/offwork-countdown/releases/latest"><img alt="最新版本" src="https://img.shields.io/github/v/release/visk2088-stack/offwork-countdown?color=ff9fc4"></a>
  <img alt="平台" src="https://img.shields.io/badge/platform-Windows%20%7C%20Linux%20%7C%20Android-8fa9ff">
  <img alt="许可" src="https://img.shields.io/badge/license-MIT-blue">
</p>

## ⬇️ 下载

| 平台 | 安装包 | 说明 |
| --- | --- | --- |
| Android | [v3.1.3 APK](https://github.com/visk2088-stack/offwork-countdown/releases/download/v3.1.3/offwork-countdown-3.1.3-original-signed.apk) | **最新版** · Android 15 及以上 |
| Windows | [单文件便携版](https://github.com/visk2088-stack/offwork-countdown/releases/download/v1.0.0/offwork-countdown-windows-x64-portable.exe) | 双击即用，免安装（v1.0.0） |
| Linux | [x64 压缩包](https://github.com/visk2088-stack/offwork-countdown/releases/download/v1.0.0/offwork-countdown-linux-x64.tar.gz) | 解压后运行 `./启动.sh`（v1.0.0） |

桌面端目前停在 v1.0.0，手机端已更新到 v3.1.3。只要 Android 新版，直接打开上面的 APK 选择「更新」；卸载旧版会清除本机打卡记录。

## ✨ 现在能做什么

- **按秒入账**　只填日薪，工作期间收入按秒累计；提前收工按实际计薪时间结算。
- **弹性打卡**　默认上班 09:00–10:00，下班 18:00–19:00，午休 12:00–13:30 自动暂停计薪。
- **夜班连算**　班次跨过零点时，仍按同一班接着计算，不会在午夜重置。
- **补卡与月统计**　忘记打卡可以补卡，按月查看出勤天数、计薪小时和预计收入。
- **备份与换机**　新版可在「设置 → 数据」导出 JSON 备份，导入前预览冲突再合并。
- **本地优先**　无账号、无云同步、无广告、无统计 SDK；卸载或清除数据即清空。

![Windows 桌面效果](offwork-countdown/docs/screenshots/desktop.png)

## 📱 手机上怎么用

1. 在 **设置** 填写上下班时间和午休区间。
2. 在 **薪资** 选择日薪、月薪、年薪、时薪或计件，填好金额。
3. 回到 **首页** 打卡。点按或连续拖动底部胶囊，可以在 **月统计** 回看历史。

换手机时，在旧机的 **设置 → 数据** 导出 JSON，传到新机后在同一入口导入。历史记录按日期合并，冲突时保留本机版本，重复导入同一份文件不会重复记账。

## 🧱 从源码构建

三端源码都在 [`offwork-countdown/`](offwork-countdown/)：Windows 与 Linux 使用 Electron，Android 使用 WebView + 原生页面。构建要求、目录结构和常见问题见[项目说明](offwork-countdown/README.md)。

## 📄 变更记录

每个版本的改动写在 [`CHANGELOG.md`](offwork-countdown/CHANGELOG.md)，v3.1.3 的发布说明见 [`docs/RELEASE-3.1.3.md`](offwork-countdown/docs/RELEASE-3.1.3.md)。
