# 下班倒计时 · Rust 重构

工程以 `assets/` 里的 v3.0.5 页面为表现层。Android WebView 加载本地资源，Java 负责窗口、系统提醒及 JNI，Rust 维护运行中的业务状态与连续拖动状态。纯浏览器预览会走 JavaScript 兼容路径，验证 Rust 行为请运行下方测试或使用 Android 包。

## 目录和接口

| 入口 | 职责 |
| --- | --- |
| `core/src/lib.rs` | `Core::call(op, &Value)`、`call_json(op, args)` 和 JNI 入口 |
| `core/src/business.rs` | 班次、午休、计薪、运行状态与提醒条件 |
| `core/src/dock.rs` | 连续位置、输入速度、松手后的运动和边界处理 |
| `assets/js/rust-core.js` | 把 `window.RustCore.call(op,args)` 转为 `OffworkNative.call(String,String)`，解析 JSON 成功值和错误 |
| `assets/js/business-bridge.js` | 向核心提交配置和设备当地日历锚点，向原页面提供 `WCalc` 快照 |
| `assets/js/dock-bridge.js` | 传递指针和帧时间，应用连续视觉偏移 |
| `android/` | 可重新构建的 WebView 宿主。原 `classes.dex` 只作为还原参考 |

`core.version` 返回业务 JSON 协议版本 `1`。Android 3.1.1 的高速 Dock 另走 `NativeDock` 强类型 JNI 与 Choreographer，每项输入使用单调纳秒时间。请参阅 [120 Hz 接入与验证](docs/dock-120hz.md)。`core.reset` 为新页面清空内存状态，持久数据由原页面的本地存储恢复。原生回包形如 `{"ok":true,"value":...}` 或 `{"ok":false,"error":"..."}`。时间戳以 Unix 毫秒表示。界面把系统当地日期对应的时间点传给 Rust，允许夏令时切换日包含 23 或 25 小时。

## 复测

```powershell
cargo test --manifest-path core/Cargo.toml --locked
cargo build --manifest-path core/Cargo.toml --locked --example bridge_probe
node tests/business-parity.mjs
```

差分测试让同一班次分别经过原版 `calc.js` 与新桥接层，覆盖五种计薪、日班、夜班、跨午夜午休、上海和纽约时区。纽约夏令时切换当天的计件计划打卡时刻单独按当地时钟断言。`tests/ui-compare.py` 用原始 ZIP 作为基准比较四页布局。

## 视觉与设备验收

- `index.html` 先加载 `mobile.css`，再加载 `v3.css`。同等选择器优先级下后者生效。Dock 专项规则只应改变交互时的运动，保留静态布局、字体、图标与宠物尺寸。
- 在 Android 17 和 HyperOS 4 真机上分别检查手势导航与三键导航。切换横竖屏后核对底部 Dock 与系统手势区的距离，以及页面顶部与刘海间距。
- 以 60/120 Hz 慢拖、快速甩动、在动画中途再次触摸，检查滑块是否连续且能立即接管。多指、系统取消、退后台后重新打开时，核对选中页与滑块位置。
- 在测试机上验证提醒权限、锁屏提醒、铃声选择和时区变更。用原签名做覆盖升级前先导出或备份历史记录；调试签名与原发布签名不同。
