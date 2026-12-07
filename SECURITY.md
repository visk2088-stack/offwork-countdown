# Security Policy

## 设计

「下班倒计时」是本地优先应用：

- 没有账号系统、后端服务、云同步；
- 业务代码不发起网络请求；
- 桌面数据保存在本机 JSON 文件；
- Android 数据保存在 App 私有 WebView localStorage；
- 不收集遥测。

## 报告问题

如果你发现安全问题，请不要在公开 Issue 里贴敏感信息。
优先通过 GitHub 仓库的 **Security → Report a vulnerability**（私密安全公告）联系维护者。

如果仓库还没开启私密公告，可以先开一个不包含利用细节的 Issue，请维护者私聊联系。

## 范围

- 桌面端 Electron 主进程 / preload / IPC；
- Android WebView 加载本地资源的配置；
- 数据文件读写路径；
- 构建和签名流程。

## 不在范围

- 用户自己修改系统、桌面环境或第三方输入法导致的问题；
- 未上架应用商店的 Debug/自签名安装包被第三方二次篡改；
- 桌宠素材本身的版权问题（见 `ASSETS.md`）。
