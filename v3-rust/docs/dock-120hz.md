# Android Dock 的 120 Hz 实现与验收

## 显式刷新率请求

`DockPill.setMotionActive(true)` 保存当前窗口及 View 的投票，使用 `WindowManager.LayoutParams.preferredRefreshRate = 120f` 和 `Window.setAttributes()` 声明窗口首选档位，并对硬件层调用 `View.setRequestedFrameRate(120f)`。请求在按住、拖动及回弹期间一直有效；结束或中断时恢复先前值。硬件层属于宿主窗口，没有另建独立 Surface。

## 输入、求解和显示

1. 页面在布局稳定、页签切换、弹窗或窗口尺寸变化时交付四个按钮的真实几何。Android 在 Dock 区域接管单指操作。UI 线程持有一个求解器，和业务 JSON 桥的互斥锁分离。
2. `DockController.feed()` 遍历活动 pointer 的 `getHistorySize()` 条记录，再处理当前点。触点按 native byte order 写入初始化时分配的 4 KiB direct ByteBuffer，每项 `int64 timeNanos, float32 x, float32 y`，两轴均为相对 Dock 的 CSS 像素。超过 256 项时按顺序分批直传 JNI。Rust 从批内的实际时间差更新水平速度。Y 用于识别纵向意图。
3. 按下到松手收敛之间，`Choreographer.FrameCallback` 持续注册下一次 VSync。`NativeDock.frame(frameTimeNanos)` 接收真实帧时间。按住时，帧回调读取最新位置，保留速度估计所用的触点时间；松手后，时间差驱动临界阻尼弹簧的解析解。8.33 ms 是 120 Hz 的预算，物理步长来自时间戳。
4. JNI 每次返回一个 `long`。高 32 位是中心坐标的 IEEE-754 float 位模式，低两位为已提交页签，bit 8 表示回弹中。Android 在原生硬件加速 View 上应用平移和横向缩放。每帧路径复用视图、缓冲区和回调，省去逐帧 JSON、WebView 脚本调用、布局测量以及磁盘操作。手势配置和页面提交属于低频路径。

## 验证方法

- Rust 测试包含 256,000 个触点的变间隔批处理测试，以及亚像素位置和多种刷新节奏下的收敛一致性测试。
- `tests/jni/DockJniSmoke.java` 用桌面 JVM 加载带 `dock-jni-test` feature 的真实 Rust 动态库，使用 Android 同一份 `NativeDock.java` 方法声明，覆盖 direct buffer、打包回值与混合帧时间。
- 用 [Perfetto 实机步骤](../android/perf/README.md) 在目标设备录制持续移动段，分别核对屏幕实际刷新档、窗口实际呈现间隔、丢帧数和输入延迟。`Offwork.DockFrame` 的执行次数只说明应用收到了回调。
- 系统刷新率请求由 Android 与厂商显示策略仲裁。设备面板、用户设置、省电与温控影响实际呈现。固定 60 Hz 或 VRR 切换时仍按真实时间推进。长按静止时可以复用同一画面。
