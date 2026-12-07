# 🐋 下班倒计时 · OffWork Countdown（Android）

今天几点能下班？扣掉午休，这一班已经挣了多少？上班时打一次卡，首页按秒显示剩余时间和累计收入。跨过午夜的夜班按同一班次接着算，记录只存在手机本地，没有账号、没有云同步、没有广告。

这个仓库现在只维护 **Android 手机版**。桌面小组件已停止更新，源码仍可在 `v1.0.0` 标签和本仓库历史中查看。

## ⬇️ 下载

| 版本 | 适用设备 | 安装包 |
| --- | --- | --- |
| **澎湃 OS 4 / Android 17 专版** | 小米、Redmi 的 Android 17 设备 | [下载](https://github.com/visk2088-stack/offwork-countdown/releases/download/v3.1.3/offwork-countdown-3.1.3-hyperos4.apk) |
| **通用版**（推荐大多数手机） | 各品牌 Android 15 及以上 | [下载](https://github.com/visk2088-stack/offwork-countdown/releases/download/v3.1.3/offwork-countdown-3.1.3-universal.apk) |
| v1.0.0 基础版 | 想从最简单的框架自己改的人 | [下载](https://github.com/visk2088-stack/offwork-countdown/releases/download/v1.0.0/offwork-countdown-android.apk) |

两个 3.1.3 安装包共有同一包名与同一签名，可以在旧版之上直接覆盖安装，打卡记录会保留。卸载应用会清除记录。

> 通用版面向 API 36 构建、最低 API 35；澎湃专版最低与目标均为 API 37，用于在 HyperOS 4 上请求高刷与系统级联动。功能一致，主要差别在这些系统适配。

## ✨ 能做什么

- **按秒入账**　只填日薪，工作期间收入按秒累计；提前收工按实际计薪时间结算。
- **弹性打卡**　默认上班 09:00–10:00、下班 18:00–19:00，午休 12:00–13:30 自动暂停计薪。
- **夜班连算**　班次跨过零点仍按同一班继续，不会在午夜重置。
- **补卡与月统计**　忘了打卡可以补卡，按月查看出勤天数、计薪小时与预计收入。
- **备份与换机**　「设置 → 数据」导出 JSON，导入前先预览冲突再合并。
- **连续跟手 Dock**　底部胶囊跟着手指连续滑动，松手按速度落位，回弹中可再次接管。

## 📱 怎么用

1. 在 **设置** 填写上下班时间与午休区间。
2. 在 **薪资** 选日薪、月薪、年薪、时薪或计件，填好金额。
3. 回 **首页** 打卡。点按或连续拖动底部胶囊，可切到 **月统计** 查看历史。

换手机时，在旧机「设置 → 数据」导出 JSON，传到新机后在同一入口导入。历史按日期合并，冲突保留本机版本，重复导入同一份文件不会重复记账。

## 🧱 项目结构

```
v3-rust/           Rust + 原生 Android 的 3.1.3 源码
├─ core/           班次、计薪、提醒判断、Dock 物理
├─ android/        Android 宿主：JNI、通知、手势、窗口适配
├─ assets/         四个页面的 HTML / CSS / JS
├─ tests/          业务快照差分与界面回归
└─ docs/           Dock 与高刷实现说明
legacy/v1.0.0-android/   v1.0.0 基础版（WebView + 原生页面，结构简单）
docs/              截图与版本说明
```

想自己改，推荐从 `legacy/v1.0.0-android/` 开始：它只有 WebView 与一套网页，改界面最快。需要原生 Dock、Rust 计算或更好的性能时，看 `v3-rust/`。

## 🛠️ 自己编译

需要 JDK 17、Android SDK 37、NDK 28.2.13676358、Rust stable 与 `cargo-ndk`：

```powershell
cd v3-rust/android
cargo install cargo-ndk --locked
.\gradlew.bat assembleUniversalRelease   # 通用版
.\gradlew.bat assembleHyperos4Release    # 澎湃专版
```

产出位于 `android/build/outputs/apk/`。默认生成未签名包，自己发布时需要自己的签名证书。详细说明见 [`v3-rust/README-Rust.md`](v3-rust/README-Rust.md)。

## 📄 版本记录

- [CHANGELOG.md](CHANGELOG.md)：各版本改动
- [docs/RELEASE-3.1.3.md](docs/RELEASE-3.1.3.md)：当前版本发布说明

## 🔐 隐私

所有记录只保存在手机本地。应用不申请网络权限，没有埋点与第三方统计；清除应用数据或卸载即清空。素材版权见 [ASSETS.md](ASSETS.md)，第三方依赖见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
