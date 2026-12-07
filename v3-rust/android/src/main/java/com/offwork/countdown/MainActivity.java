package com.offwork.countdown;

import android.Manifest;
import android.app.Activity;
import android.app.AlarmManager;
import android.app.NotificationManager;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Bundle;
import android.provider.Settings;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.window.OnBackInvokedDispatcher;
import org.json.JSONObject;
import java.lang.ref.WeakReference;

public final class MainActivity extends Activity {
    private static final int PICK_FILE = 1, NOTIFY_PERMISSION = 2;
    static volatile boolean isForeground;
    private static WeakReference<MainActivity> foreground = new WeakReference<>(null);
    private WebView web;
    private DockController dock;
    private BackupBridge backup;
    private boolean ready, requestingPermission;
    private volatile int topCss, bottomCss;
    private ValueCallback<Uri[]> fileCallback;
    private String fileType;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        try {
            // Fail visibly on an incomplete APK rather than starting a partially functional UI.
            Class.forName(NativeCore.class.getName());
            setupUi();
        } catch (LinkageError | ReflectiveOperationException | RuntimeException error) {
            android.util.Log.e("Offwork", "Startup failed", error);
            android.widget.TextView message = new android.widget.TextView(this);
            message.setText("启动失败，请检查系统 WebView 与安装包架构。\n" + error.getClass().getSimpleName());
            message.setGravity(android.view.Gravity.CENTER);
            setContentView(message);
        }
    }

    private void setupUi() {
        getWindow().setDecorFitsSystemWindows(false);
        getWindow().setNavigationBarContrastEnforced(false);
        WebView.setWebContentsDebuggingEnabled(false);
        FrameLayout root = new FrameLayout(this);
        web = new WebView(this);
        web.setBackgroundColor(android.graphics.Color.TRANSPARENT);
        web.setOverScrollMode(android.view.View.OVER_SCROLL_NEVER);
        root.addView(web);
        setContentView(root);
        getWindow().getInsetsController().setSystemBarsAppearance(
                WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS,
                WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS);
        root.setOnApplyWindowInsetsListener((view, insets) -> {
            Insets safe = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
            int bottom = Math.max(safe.bottom, insets.getInsets(WindowInsets.Type.mandatorySystemGestures()).bottom);
            int ime = insets.getInsets(WindowInsets.Type.ime()).bottom;
            // Reserve horizontal cutouts and keyboard in native pixels, vertical bars once in CSS pixels.
            view.setPadding(safe.left, 0, safe.right, Math.max(0, ime - bottom));
            float density = getResources().getDisplayMetrics().density;
            int top = Math.round(safe.top / density), bot = Math.round(bottom / density);
            if (top != topCss || bot != bottomCss) {
                topCss = top; bottomCss = bot; publishInsets();
            }
            return WindowInsets.CONSUMED;
        });
        root.requestApplyInsets();
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportZoom(false);
        settings.setTextZoom(100);
        settings.setAlgorithmicDarkeningAllowed(false);
        settings.setMediaPlaybackRequiresUserGesture(false);
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return LocalAssets.serve(getAssets(), request);
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return true; // All document navigations other than our explicit loadUrl are blocked.
            }
            @Override public void onPageFinished(WebView view, String url) {
                ready = LocalAssets.ENTRY.equals(url);
                if (ready) { publishInsets(); deliverPunchIntent(); }
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = callback;
                fileType = null;
                for (String accept : params.getAcceptTypes()) {
                    if (accept.contains("application/json") || accept.contains(".json")) fileType = "application/json";
                    if (accept.contains("image/")) fileType = "image/";
                    if (accept.contains("audio/")) fileType = "audio/";
                }
                if (fileType != null) {
                    Intent pick = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(fileType.endsWith("/") ? fileType + "*" : fileType);
                    try { startActivityForResult(pick, PICK_FILE); return true; }
                    catch (ActivityNotFoundException unavailable) { /* Cancel picker. */ }
                }
                completeFile(null); return true;
            }
        });
        dock = new DockController(this, root, web);
        backup = new BackupBridge(this, web);
        web.addJavascriptInterface(backup, "OffworkBackup");
        web.addJavascriptInterface(new LiveBridge(this), "OffworkLive");
        web.addJavascriptInterface(dock, "OffworkDock");
        web.addJavascriptInterface(new CoreBridge(), "OffworkNative");
        web.addJavascriptInterface(new ReminderBridge(), "AndroidReminder");
        getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, () -> {
            if (dock.abort()) return;
            if (!ready) { finish(); return; }
            web.evaluateJavascript("Boolean(window.androidBack && window.androidBack())", handled -> {
                if (!"true".equals(handled)) finish();
            });
        });
        web.loadUrl(LocalAssets.ENTRY);
    }

    private void publishInsets() {
        if (ready) web.evaluateJavascript("document.documentElement.style.setProperty('--native-top','" + topCss + "px');" +
                "document.documentElement.style.setProperty('--native-bottom','" + bottomCss + "px');", null);
    }

    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
        if (request == BackupBridge.CREATE) { if (backup != null) backup.result(uri); return; }
        if (request != PICK_FILE || fileCallback == null) return;
        if (uri != null && "content".equals(uri.getScheme())) {
            try {
                String type = getContentResolver().getType(uri);
                if (type != null && (fileType.endsWith("/") ? type.startsWith(fileType) : type.equals(fileType))) { completeFile(new Uri[]{uri}); return; }
            } catch (RuntimeException invalidDocument) { /* Missing permission or provider. */ }
        }
        completeFile(null);
    }

    private void completeFile(Uri[] choice) {
        ValueCallback<Uri[]> callback = fileCallback;
        fileCallback = null;
        if (callback != null) callback.onReceiveValue(choice);
    }

    public static final class CoreBridge {
        @JavascriptInterface public String call(String op, String args) {
            return NativeCore.call(op, args);
        }
    }

    public final class ReminderBridge {
        @JavascriptInterface public int topInsetCss() { return topCss; }
        @JavascriptInterface public int bottomInsetCss() { return bottomCss; }
        @JavascriptInterface public boolean notificationsEnabled() {
            return getSystemService(NotificationManager.class).areNotificationsEnabled();
        }
        @JavascriptInterface public boolean exactAlarmsEnabled() {
            return getSystemService(AlarmManager.class).canScheduleExactAlarms();
        }
        @JavascriptInterface public void syncReminders(String json) { Reminders.syncMemos(MainActivity.this, json); }
        @JavascriptInterface public void syncWorkReminders(String json) { Reminders.syncWork(MainActivity.this, json); }
        @JavascriptInterface public boolean setWorkSound(boolean enabled, String wav) { return Reminders.setSound(MainActivity.this, enabled, wav); }
        @JavascriptInterface public void playWorkSound() { Reminders.playSound(MainActivity.this); }
        @JavascriptInterface public void testNotification() { Reminders.test(MainActivity.this); }
        @JavascriptInterface public void requestNotificationPermission() {
            runOnUiThread(() -> {
                if (!requestingPermission && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                    requestingPermission = true;
                    requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, NOTIFY_PERMISSION);
                }
            });
        }
        @JavascriptInterface public void requestExactAlarmPermission() {
            openSettings(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:" + getPackageName())));
        }
        @JavascriptInterface public void openNotificationSettings() {
            openSettings(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName()));
        }
    }

    private void openSettings(Intent intent) {
        runOnUiThread(() -> {
            try { startActivity(intent); }
            catch (ActivityNotFoundException missingSettings) {
                startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName())));
            }
        });
    }
    @Override public void onRequestPermissionsResult(int request, String[] permissions, int[] result) {
        super.onRequestPermissionsResult(request, permissions, result);
        if (request == NOTIFY_PERMISSION) requestingPermission = false;
    }

    /** Called by the receiver on the main thread. */
    static void deliverWork(String kind, String body, long start, long end, Runnable fallback) {
        MainActivity a = foreground.get();
        if (a == null || !a.ready || a.isFinishing()) { fallback.run(); return; }
        a.web.evaluateJavascript("window.onWorkReminder && window.onWorkReminder(" + JSONObject.quote(kind) + "," +
                JSONObject.quote(body) + "," + start + "," + end + ")", handled -> {
                    if (!"true".equals(handled)) fallback.run();
                });
    }
    @Override public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (!focus && dock != null) dock.abort();
    }
    @Override protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent); setIntent(intent); deliverPunchIntent();
    }
    private void deliverPunchIntent() {
        if (!ready) return;
        Intent intent = getIntent();
        String kind = intent.getStringExtra("kind");
        if (kind == null) kind = intent.getStringExtra("punch");
        if (!"clockin".equals(kind) && !"clockout".equals(kind)) return;
        long start = intent.getLongExtra("start", 0), end = intent.getLongExtra("end", 0);
        intent.removeExtra("kind");
        intent.removeExtra("punch");
        web.evaluateJavascript("window.openPunchNotification && window.openPunchNotification(" +
                JSONObject.quote(kind) + "," + start + "," + end + ")", null);
    }
    @Override protected void onResume() {
        super.onResume();
        if (web != null) {
            isForeground = true;
            foreground = new WeakReference<>(this); web.onResume();
            if (dock != null) dock.resume();
            Reminders.restore(this);
        }
    }
    @Override protected void onPause() {
        if (foreground.get() == this) { isForeground = false; foreground.clear(); }
        if (dock != null) dock.pause();
        if (web != null) web.onPause();
        super.onPause();
    }
    @Override protected void onDestroy() {
        ready = false; completeFile(null);
        if (dock != null) dock.destroy();
        if (web != null) {
            web.removeJavascriptInterface("OffworkBackup");
            web.removeJavascriptInterface("OffworkLive");
            web.removeJavascriptInterface("OffworkDock");
            web.removeJavascriptInterface("OffworkNative"); web.removeJavascriptInterface("AndroidReminder");
            if (web.getParent() instanceof FrameLayout) ((FrameLayout)web.getParent()).removeView(web);
            web.destroy();
        }
        super.onDestroy();
    }
}
