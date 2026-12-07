package com.offwork.countdown;

import android.content.Context;
import android.webkit.JavascriptInterface;

/** Explicit user actions for one local countdown notification. */
public final class LiveBridge {
    private final Context app;
    LiveBridge(Context context) { app = context.getApplicationContext(); }
    @JavascriptInterface public String start(String kind, long start, long end) { return LiveCountdown.start(app, kind, start, end); }
    @JavascriptInterface public String update(String kind, long start, long end) { return LiveCountdown.update(app, kind, start, end); }
    @JavascriptInterface public String status() { return LiveCountdown.status(app); }
    @JavascriptInterface public String kind() { return LiveCountdown.kind(app); }
    @JavascriptInterface public void stop() { LiveCountdown.stop(app); }
}
