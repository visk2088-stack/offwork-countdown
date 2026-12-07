package com.offwork.countdown;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/** Only the system-selected document receives the caller's serialized backup. */
public final class BackupBridge {
    static final int CREATE = 83;
    private static final int MAX_BYTES = 12 * 1024 * 1024;
    private final Activity activity;
    private final WebView web;
    private byte[] pending;
    BackupBridge(Activity activity, WebView web) { this.activity = activity; this.web = web; }
    @JavascriptInterface public void save(String jsonText) {
        if (jsonText == null || jsonText.length() > MAX_BYTES) { signal(false); return; }
        byte[] bytes = jsonText.getBytes(StandardCharsets.UTF_8);
        if (bytes.length > MAX_BYTES) { signal(false); return; }
        try {
            org.json.JSONObject doc = new org.json.JSONObject(jsonText);
            if (!"offwork-local-storage".equals(doc.getString("format")) || doc.getInt("version") != 1) { signal(false); return; }
            org.json.JSONObject storage = doc.getJSONObject("storage");
            for (java.util.Iterator<String> it = storage.keys(); it.hasNext();) {
                String key = it.next();
                if (!key.matches("offwork_mobile_(config|today|history|reminders|extra_incomes)_v1") || !(storage.get(key) instanceof String)) { signal(false); return; }
            }
        } catch (org.json.JSONException invalid) { signal(false); return; }
        activity.runOnUiThread(() -> {
            if (activity.isFinishing() || activity.isDestroyed() || !LocalAssets.ENTRY.equals(web.getUrl())) { signal(false); return; }
            if (pending != null) return;
            pending = bytes;
            Intent create = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType("application/json").putExtra(Intent.EXTRA_TITLE, "offwork-backup-" + java.time.LocalDate.now() + ".json");
            try { activity.startActivityForResult(create, CREATE); }
            catch (RuntimeException noPicker) { pending = null; signal(false); }
        });
    }
    void result(Uri uri) {
        byte[] bytes = pending; pending = null;
        if (bytes == null || uri == null || !"content".equals(uri.getScheme())) { signal(false); return; }
        new Thread(() -> {
            try (OutputStream out = activity.getContentResolver().openOutputStream(uri, "wt")) {
                if (out == null) throw new IOException("Document provider unavailable");
                out.write(bytes);
            } catch (IOException | RuntimeException error) { signal(false); return; }
            signal(true);
        }, "offwork-export").start();
    }
    private void signal(boolean saved) {
        activity.runOnUiThread(() -> {
            if (!activity.isDestroyed() && !activity.isFinishing() && LocalAssets.ENTRY.equals(web.getUrl()))
                web.evaluateJavascript("window.dispatchEvent(new CustomEvent('offwork-backup-saved',{detail:" + saved + "}))", null);
        });
    }
}
