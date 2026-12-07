# Dock 触控与帧同步

自 3.1.1 起，Android 上的触摸 Dock 优先使用 `MotionEvent → NativeDock → Choreographer → 原生合成层`。本页后续的 JSON 指令与 rAF 描述适用于兼容路径。原生实现、时间单位、热路径边界与验收方法见 [120 Hz 实现说明](dock-120hz.md)。

Android 宿主通过 `OffworkNative.call` 暴露同步 JNI 接口。脚本依次加载 `assets/js/rust-core.js`、`assets/js/dock-bridge.js`、`assets/js/mobile.js`。`RustCore.available` 为假时，浏览器预览继续走原有导航。

## 状态与协议

`RustCore.call(op,args)` 直接返回 `{position, selected, settling}`。`position` 是药丸中心相对于 Dock 外边框左缘的 CSS 像素坐标。`selected` 是已经落定的页面索引。所有 `t` 与 PointerEvent.timeStamp、rAF 时间戳共用单调毫秒时钟。

| 操作 | 参数 | 结果 |
| --- | --- | --- |
| `dock.layout` | `{anchors:[x0,x1,x2,x3],index}` | 初始布局、窗口尺寸变化或程序切页后进入 Idle，以四个真实按钮中心为锚点。 |
| `dock.down` | `{x,t}` | Idle 或 Settling → Dragging。以当前显示位置为起点，包括越界回弹中的位置。 |
| `dock.move` | `{x,t}` | 保持 Dragging。在锚点范围内，药丸位移等于手指位移。反向拖动和跨越多个按钮使用同一坐标轴。 |
| `dock.up` | `{x,t}` | Dragging → Settling。用位置与滤波后的速度外推约 100 ms，选择落点。 |
| `dock.frame` | `{t}` | 按实际时间推进临界阻尼弹簧。速度与误差都足够小时进入 Idle，提交落点。 |
| `dock.cancel` | `{t}` | 回到最后一次提交的页面，速度归零，进入 Settling。 |

边界外使用 `d / (1 + abs(d)/L)` 压缩超量位移，边缘处斜率仍为 1。新的按压使用逆映射接管越界位置。弹簧使用解析步进，实际刷新间隔决定动画进度。

## 宿主

宿主只在 Dock 内开始操作。Pointer Events 同时接收触摸、手写笔和鼠标，其他区域保留原滚动行为。第二根手指、`pointercancel`、捕获丢失、窗口失焦和切到后台会取消当前拖动。Dock 保留原底部安全区，允许系统纵向手势。按钮轻点和键盘激活仍通过原点击处理器导航。

移动事件仅保存最新样本，请求下一次 rAF；宿主按屏幕实际刷新节奏提交样本并写入 CSS transform。松手时先消费最后一条未显示样本，再提交结束坐标，收敛后调用原页面导航回调一次。渲染期间复用按钮几何数据，仅在布局变化和页面提交时重新测量。

## 验证

- `cargo test --manifest-path core/Cargo.toml` 执行求解器单测及通过实际 JSON 接口的 120 Hz 跨锚点回放。
- `node --test tests/dock-bridge.test.cjs` 检查按帧合并、亚像素渲染、取消、点击抑制和延迟提交。
- 实机检验应分别在手势导航、三键导航及横屏下，从 Dock 两端越界、立即反向、多指中断、切后台、回弹中再次接管。120 Hz 模拟时间回放验证数学轨迹，硬件掉帧需使用实机帧记录测量。
