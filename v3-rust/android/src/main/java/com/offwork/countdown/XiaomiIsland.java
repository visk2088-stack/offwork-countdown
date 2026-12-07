package com.offwork.countdown;

import android.app.Notification;
import android.content.Context;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.graphics.drawable.Icon;
import android.net.Uri;
import android.os.Bundle;
import android.provider.Settings;
import org.json.JSONException;
import org.json.JSONObject;

/** Xiaomi's public client notification protocol (developer guide 2131 and its template library).
 * Only configure SCENE after this package, signing certificate and actual punch workflow have
 * passed Xiaomi's production review. A non-empty string is not a grant from Xiaomi. */
final class XiaomiIsland {
    private static final String SCENE = "com.offwork.countdown.XIAOMI_FOCUS_SCENE";
    private static final String APP_ID = "com.xiaomi.xms.APP_ID";
    static final String START = "com.offwork.countdown.SESSION_START_EPOCH_MS";
    private static final String PIC = "miui.focus.pic_offwork";
    private static final long MAX_MS = 12 * 60 * 60_000L;
    private XiaomiIsland() {}

    /** For notifications carrying the original service start time. Never infer it from 'now'. */
    static void attach(Context context, Notification n, String kind, long endEpochMs) {
        if (n != null && n.extras != null)
            attach(context, n, kind, n.extras.getLong(START, 0), endEpochMs);
    }

    /** Invoke once per lifecycle transition, before notify(), preferably on a worker thread. */
    static void attach(Context context, Notification n, String kind, long start, long end) {
        long now = System.currentTimeMillis();
        if (context == null || n == null || n.extras == null || start <= 0 || start > now || end <= now || end - start > MAX_MS) return;
        String title;
        if ("in".equals(kind)) title = "上班打卡";
        else if ("out".equals(kind)) title = "下班打卡";
        else return;
        try {
            ApplicationInfo info = context.getPackageManager().getApplicationInfo(context.getPackageName(), PackageManager.GET_META_DATA);
            Bundle meta = info.metaData;
            if (meta == null) return;
            String business = meta.getString(SCENE);
            Object appId = meta.get(APP_ID);
            if (business == null || business.trim().isEmpty() || appId == null || String.valueOf(appId).trim().isEmpty()) return;
            if (Settings.System.getInt(context.getContentResolver(), "notification_focus_protocol", 0) < 3) return;
            Bundle args = new Bundle();
            args.putString("package", context.getPackageName());
            Bundle allowed = context.getContentResolver().call(Uri.parse("content://miui.statusbar.notification.public"), "canShowFocus", null, args);
            if (allowed == null || !allowed.getBoolean("canShowFocus", false)) return;
            if (info.icon == 0 || n.contentIntent == null) return;
            Icon icon = Icon.createWithResource(context, info.icon);
            JSONObject timer = new JSONObject().put("timerType", -1).put("timerWhen", end)
                    .put("timerTotal", end - start).put("timerSystemCurrent", now);
            JSONObject pic = new JSONObject().put("type", 1).put("pic", PIC);
            JSONObject left = new JSONObject().put("type", 1).put("picInfo", pic)
                    .put("textInfo", new JSONObject().put("title", title));
            JSONObject big = new JSONObject().put("imageTextInfoLeft", left)
                    .put("sameWidthDigitInfo", new JSONObject().put("timerInfo", timer));
            long remaining = end - now;
            JSONObject island = new JSONObject().put("bigIslandArea", big)
                    .put("smallIslandArea", new JSONObject().put("picInfo", pic))
                    .put("islandTimeout", (remaining + 999) / 1000);
            JSONObject expanded = new JSONObject().put("timerInfo", timer).put("picFunction", PIC).put("content", title);
            JSONObject v2 = new JSONObject().put("protocol", 1).put("business", business.trim())
                    .put("param_island", island).put("highlightInfo", expanded)
                    .put("aodTitle", title).put("ticker", title).put("updatable", true)
                    .put("islandFirstFloat", false).put("enableFloat", false)
                    .put("filterWhenNoPermission", false).put("timeout", (remaining + 59999) / 60000);
            Bundle pics = new Bundle();
            pics.putParcelable(PIC, icon);
            Bundle result = new Bundle(n.extras);
            result.putString("miui.focus.param", new JSONObject().put("param_v2", v2).toString());
            result.putBundle("miui.focus.pics", pics);
            n.extras = result;
        } catch (PackageManager.NameNotFoundException | JSONException | RuntimeException unavailable) {
            // An absent provider, unsupported ROM or malformed metadata leaves the regular notification intact.
        }
    }
}
