# Android 宿主

从 `android/` 运行 Gradle Wrapper。项目直接打包上一级的 `assets/`，不复制网页源码。Java 类 `com.offwork.countdown.NativeCore` 加载 `liboffwork_core.so`，方法为 `public static native String call(String op, String args)`。JS 以 JSON 字符串调用 `window.OffworkNative.call(op,args)`，Java 原样返回 Rust 的 `{ok:true,value:…}` 或 `{ok:false,error:…}` 字符串。

## 构建与检查

使用 JDK 17、Android SDK 37、NDK r28c、Rust stable 与 `cargo-ndk`。设置 `ANDROID_HOME` 指向装有对应包的 SDK。安装 SDK 自带的命令行工具、Build Tools 及平台，用 `sdkmanager --list` 可核对包名。

```powershell
sdkmanager "platforms;android-37.0" "build-tools;36.0.0" "ndk;28.2.13676358" "platform-tools"
rustup target add aarch64-linux-android x86_64-linux-android
cargo install cargo-ndk --locked
.\gradlew.bat assembleDebug
python verify.py
# 用实际输出路径检查资源逐字节一致、两种 ABI、ZIP 和 ELF 的 16 KiB 对齐
$apk = (Get-ChildItem build/outputs/apk/debug/*.apk | Select-Object -First 1).FullName
python verify.py $apk
```

Linux/macOS 使用 `./gradlew assembleDebug`。最小 API 35，compile/target API 37，包名 `com.cute.offwork.widget.v3`，版本 31 / 3.1.2。默认调试签名与原 v3 签名不同。保留已有记录的覆盖安装需要原 `offwork-v3-release.keystore` 签名并使用 `adb install -r`。已有正式版的设备请勿为了装调试版而卸载旧版，卸载会删除应用数据。

## 与 3.0.5 比对

| 原功能或持久数据 | 此宿主的处理 |
| --- | --- |
| 本地页面与记录 | 保留 DEX 中的 `https://appassets.androidplatform.net/assets/index.html`，启用 DOM Storage。只接受内置的 HTML、JS、CSS 和图片，无 INTERNET 权限。禁用 WebView 的文件/content 访问，CSP 禁止 frame 与网络请求。 |
| 12 个 `AndroidReminder` 方法 | 保留 DEX 的权限设置、精确闹钟、测试通知、备忘同步、班次同步、工作提示音设置/播放与两项 inset 查询。`python verify.py` 从原 DEX 方法表自动对照。 |
| 导入与返回 | 壁纸和音频经系统文档选择器返回授权的单个 URI，取消操作正常返回；系统返回先调用 `window.androidBack()`，页面未处理时退出。保持文字缩放 100%、关闭算法暗色、允许页面提示音自动播放。 |
| 通知交接与升级 | 继续使用原响铃文件目录与 provider authority、提醒首选项和通知渠道。开机、更新、时间或时区、精确提醒授权变化时重排；前台由 JS 确认是否已经展示，后台走系统通知。保留原 Activity 组件别名与旧打卡通知 `punch` 参数。 |
| 窗口与键盘 | `systemBars` 与 `displayCutout` 一起计算，底部再与 `mandatorySystemGestures` 取最大值。原有 CSS 消费竖直的 `--native-top` / `--native-bottom`，根容器独自处理横向避让及 IME 增量。旋转、键盘、手势/三键切换均触发重算，不设置全屏手势排除区域。 |

## 原生 Dock 与帧率验收

网页在布局、材质、遮挡或页面变化时将四个标签的 CSS 几何交给宿主。单指从 Dock 内按下时，`DockController` 读取 `MotionEvent` 的当前与历史采样，以复用的 direct ByteBuffer 传给 Rust。`Choreographer` 在 VSYNC 更新原生指示器的合成属性。每帧没有 JSON、JavaScript 回调或页面布局。手势结束才向页面提交最终标签，静止时由原 DOM 绘制。触屏探索模式沿用原网页按钮。返回、失焦、多指和 `ACTION_CANCEL` 均会撤销手势。

活动期间以 Window 和 View 两种方式请求高刷新率，系统最终根据面板档位、电源与应用策略调度。Perfetto 的 `Offwork.DockGesture` 表示按下到收敛或取消，`Offwork.DockFrame` 表示应用 VSYNC 回调执行时间。实际呈现帧率应使用真机 FrameTimeline 的展示时间戳检查。

## 上下班系统倒计时

用户在当前班次主动开启后，Android 使用系统 Chronometer 显示剩余时间。`OffworkLive.start(kind,start,end)` 创建单个活动，`update` 仅更新已开启的同一活动，`stop` 关闭，`kind/status` 查询状态。计时由 System UI 绘制；应用无需按秒唤醒。应用通知权限和独立通知渠道均会影响展示。Android 16+ 可按用户设置及活动时效请求实时更新，普通通知兼容 API 35。[Android 实时更新文档](https://developer.android.com/develop/ui/views/notifications/live-update)

小米超级岛由系统决定展示，场景提报、签名校验、设备联调以及上线验证均由小米开发者平台管理。小米将原生闹钟和系统倒计时列在重复接入场景中。若申请的是独立班次打卡业务，应按实际用途提报，由平台判断。岛内活动全生命周期最长 12 小时，常规通知支持更长的计时。发布方尚未提供获批的班次场景标识、App ID 和签名配置，默认构建使用系统通知。验收时应分别记录通知抽屉的系统卡和收起通知栏后的岛区域。[准入原则](https://dev.mi.com/xiaomihyperos/documentation/detail?pId=2140) · [接入流程](https://dev.mi.com/xiaomihyperos/documentation/detail?pId=2132) · [客户端开发指南](https://dev.mi.com/xiaomihyperos/documentation/detail?pId=2131)

## 设备验收

1. 用独立模拟器安装调试包，或用原证书签名的版本对原包覆盖。保存一次打卡、备忘与壁纸，退出重开并核对记录。
2. 在 Android 17 / HyperOS 4 实机切换手势与三键、竖横屏及键盘，检查状态栏、摄像头切口和 Dock 底部间距。用系统返回键逐层关闭弹窗，再退到桌面。
3. 在通知授权、禁用和精确提醒两种权限状态下验证前台提醒、后台通知、点击打卡、重启/改变时区后重排和自定义铃声。厂商省电、勿扰、用户改过的通知渠道、强行停止都会影响实际到达及声音。
4. 从系统文件选择器导入实际 PNG/JPEG 与短 WAV/MP3，再取消一次。高刷设备用 Perfetto FrameTimeline 记录连续拖动、多指中断和屏幕边缘系统接管，检查交互与丢帧。
