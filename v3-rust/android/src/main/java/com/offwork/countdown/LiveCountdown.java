package com.offwork.countdown;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.service.notification.StatusBarNotification;
import android.util.Log;
import java.util.UUID;

/** User-started countdown. SystemUI owns ticking and expiration even when the app exits. */
public final class LiveCountdown extends BroadcastReceiver {
    private static final String CHANNEL = "live_countdown";
    private static final int ID = 1741;
    private static final String TAG = "OffworkLive";
    private static final String TOKEN = "session";
    private static final String KIND = "kind";
    private static final long MAX_FEATURED = 12L * 3600000;

    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences(CHANNEL, 0); }
    private static NotificationManager manager(Context c) { return c.getSystemService(NotificationManager.class); }

    private static String access(Context c) {
        if (c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED || !manager(c).areNotificationsEnabled()) return "permission";
        NotificationChannel channel = manager(c).getNotificationChannel(CHANNEL);
        if (channel != null && channel.getImportance() == NotificationManager.IMPORTANCE_NONE) return "channel";
        return "running";
    }

    public static synchronized String status(Context c) {
        try {
            SharedPreferences p = prefs(c);
            String token = p.getString(TOKEN, "");
            String access = access(c);
            if (!"running".equals(access)) {
                if (!token.isEmpty()) stop(c);
                return access;
            }
            if (token.isEmpty()) return "disabled";
            if (p.getLong("end", 0) <= System.currentTimeMillis()) { stop(c); return "expired"; }
            for (StatusBarNotification n : manager(c).getActiveNotifications()) {
                if (TAG.equals(n.getTag()) && n.getId() == ID && token.equals(n.getNotification().extras.getString(TOKEN))) return "running";
            }
            p.edit().clear().apply();
            return "disabled";
        } catch (RuntimeException e) { Log.w(TAG, "Read countdown", e); return "error"; }
    }

    public static synchronized String kind(Context c) {
        return "running".equals(status(c)) ? prefs(c).getString(KIND, "") : "";
    }

    public static synchronized void stop(Context c) {
        manager(c).cancel(TAG, ID);
        prefs(c).edit().clear().apply();
    }

    public static synchronized String start(Context c, String kind, long start, long end) {
        return post(c, kind, start, end, UUID.randomUUID().toString());
    }

    public static synchronized String update(Context c, String kind, long start, long end) {
        String current = status(c);
        if (!"running".equals(current)) return current;
        SharedPreferences p = prefs(c);
        if (kind == null || !kind.equals(p.getString(KIND, "")) || start != p.getLong("start", 0)) return "error";
        if (end == p.getLong("end", 0)) return current;
        return post(c, kind, start, end, p.getString(TOKEN, ""));
    }

    private static String post(Context c, String kind, long start, long end, String token) {
        long now = System.currentTimeMillis();
        if (!("in".equals(kind) || "out".equals(kind)) || start <= 0 || end <= start || start > now) return "error";
        if (end <= now) { stop(c); return "expired"; }
        try {
            NotificationManager nm = manager(c);
            NotificationChannel channel = nm.getNotificationChannel(CHANNEL);
            if (channel == null) {
                channel = new NotificationChannel(CHANNEL, "实时倒计时", NotificationManager.IMPORTANCE_LOW);
                channel.setSound(null, null);
                nm.createNotificationChannel(channel);
                channel = nm.getNotificationChannel(CHANNEL);
            }
            String access = access(c);
            if (!"running".equals(access)) { stop(c); return access; }
            Intent cancel = new Intent(c, LiveCountdown.class).setData(Uri.parse("offwork-live://stop/" + token));
            PendingIntent stop = PendingIntent.getBroadcast(c, ID, cancel, PendingIntent.FLAG_IMMUTABLE);
            Intent open = new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            Notification.Builder b = new Notification.Builder(c, CHANNEL)
                    .setSmallIcon(android.R.drawable.ic_popup_reminder)
                    .setContentTitle("in".equals(kind) ? "距离上班" : "距离下班")
                    .setShowWhen(true).setWhen(end).setUsesChronometer(true).setChronometerCountDown(true)
                    .setTimeoutAfter(end - now).setOnlyAlertOnce(true).setOngoing(true)
                    .setContentIntent(PendingIntent.getActivity(c, ID, open, PendingIntent.FLAG_IMMUTABLE))
                    .setDeleteIntent(stop).addAction(new Notification.Action.Builder(null, "停止倒计时", stop).build());
            b.getExtras().putString(TOKEN, token);
            Notification n = b.build();
            if (end - start <= MAX_FEATURED) {
                if (Build.VERSION.SDK_INT >= 36 && channel.getImportance() > NotificationManager.IMPORTANCE_MIN && nm.canPostPromotedNotifications()) {
                    n.extras.putBoolean("android.requestPromotedOngoing", true);
                    if (!n.hasPromotableCharacteristics()) n.extras.remove("android.requestPromotedOngoing");
                }
                XiaomiIsland.attach(c, n, kind, start, end);
            }
            nm.notify(TAG, ID, n);
            prefs(c).edit().putString(TOKEN, token).putString(KIND, kind).putLong("start", start).putLong("end", end).apply();
            return "running";
        } catch (SecurityException e) { Log.w(TAG, "Countdown permission changed", e); return "permission"; }
          catch (RuntimeException e) { Log.w(TAG, "Post countdown", e); return "error"; }
    }

    @Override public void onReceive(Context c, Intent intent) {
        synchronized (LiveCountdown.class) {
            Uri uri = intent == null ? null : intent.getData();
            if (uri != null && "offwork-live".equals(uri.getScheme()) && "stop".equals(uri.getHost()) &&
                    prefs(c).getString(TOKEN, "").equals(uri.getLastPathSegment())) stop(c);
        }
    }
}
