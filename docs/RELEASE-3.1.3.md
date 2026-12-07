# v3.1.3 · 打卡记录备份与换机

现在可以把一部手机上的打卡记录带到另一部手机。导入前会先列出文件里有哪些新记录、哪些与本机重复，由你决定是否合并。

## 选择安装包

| 附件 | 适用设备 |
| --- | --- |
| `offwork-countdown-3.1.3-universal.apk` | **推荐**。各品牌 Android 15 及以上，面向 API 36 构建 |
| `offwork-countdown-3.1.3-hyperos4.apk` | 小米 / Redmi 的 Android 17（澎湃 OS 4），最低 API 37，含高刷与系统级适配 |

两个包功能一致、包名与签名相同，可以互相覆盖，也能直接覆盖 v3.0.5 正式版并保留记录。卸载应用会清除数据。

## 本次更新

- **导出备份**　在「设置 → 数据」将设置、当日打卡、历史记录、提醒和额外收入保存为一份 JSON 文件。
- **预览后合并**　选择备份文件即可看到新增、重复、冲突和忽略的数量。冲突时保留本机已有记录，重复导入同一份备份不会重复记账。
- **在应用里看更新**　设置页底部新增折叠的「更新日志」，可查看每次发布的改动、构建号和技术栈。

## 安装包信息

| 项目 | 信息 |
| --- | --- |
| 版本 | 3.1.3（构建 32） |
| 包名 | `com.cute.offwork.widget.v3` |
| 兼容性 | 通用版 Android 15+；澎湃专版 Android 17+ |
| 架构 | arm64-v8a / x86_64 |

校验值：

- 通用版 `sha256:4df68299ceeb1551b8d4fe739f9e2575189d465f22839f09cea51bbd587cf0c8`
- 澎湃专版 `sha256:2c05846a33ad52f2bec54ed1fb2623406792fc9b449ae7602693ae13664c1834`

## 想自己改

源码在仓库的 [`v3-rust/`](https://github.com/visk2088-stack/offwork-countdown/tree/main/v3-rust)，包含 Rust 核心、Android 宿主和网页界面。想从最简单的框架起步，可以看 [`legacy/v1.0.0-android/`](https://github.com/visk2088-stack/offwork-countdown/tree/main/legacy/v1.0.0-android)。
