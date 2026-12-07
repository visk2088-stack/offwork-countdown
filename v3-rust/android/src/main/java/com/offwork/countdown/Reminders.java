package com.offwork.countdown;

import android.Manifest;
import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.util.Log;
import java.util.Collections;
import java.util.HashSet;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

public final class Reminders extends BroadcastReceiver {
    private static final String MEMO = "com.cute.offwork.widget.REMINDER.";
    private static final String CHANNEL = "offwork_reminders";
    private static final String TITLE = "下班倒计时 · 备忘提醒";
    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences("offwork_reminder_alarms", 0); }

    private static PendingIntent memoIntent(Context c, String id, String title, String body, int flags) {
        Intent intent = new Intent(c, Reminders.class).setAction(MEMO + id)
                .putExtra("id", id).putExtra("title", title).putExtra("body", body);
        return PendingIntent.getBroadcast(c, id.hashCode(), intent, flags | PendingIntent.FLAG_IMMUTABLE);
    }

    public static synchronized void syncMemos(Context c, String payload) {
        if (payload == null) payload = "[]";
        JSONArray entries;
        try { entries = new JSONArray(payload); }
        catch (JSONException e) { Log.w("Reminders", "Invalid memo list", e); return; }
        AlarmManager alarms = c.getSystemService(AlarmManager.class);
        SharedPreferences prefs = prefs(c);
        Set<String> old = prefs.getStringSet("scheduled_ids", Collections.emptySet());
        Set<String> scheduled = new HashSet<>();
        long now = System.currentTimeMillis();
        for (int i = 0; i < entries.length(); i++) {
            JSONObject entry = entries.optJSONObject(i);
            if (entry == null) continue;
            String id = entry.optString("id"), body = entry.optString("body");
            long at = entry.optLong("at");
            if (id.isEmpty() || body.isEmpty() || at <= now) continue;
            setAlarm(alarms, at, memoIntent(c, id, entry.optString("title", TITLE), body, PendingIntent.FLAG_UPDATE_CURRENT));
            scheduled.add(id);
        }
        for (String id : old) {
            if (scheduled.contains(id)) continue;
            PendingIntent pi = memoIntent(c, id, "", "", PendingIntent.FLAG_NO_CREATE);
            if (pi != null) alarms.cancel(pi);
        }
        prefs.edit().putString("reminder_payload", payload).putStringSet("scheduled_ids", scheduled).apply();
    }

    static void setAlarm(AlarmManager manager, long at, PendingIntent pi) {
        if (manager.canScheduleExactAlarms()) {
            try { manager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi); return; }
            catch (SecurityException revoked) { /* Permission changed after the check. */ }
        }
        manager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
    }

    public static void syncWork(Context c, String rule) { WorkAlarms.sync(c, rule); }
    public static boolean setSound(Context c, boolean enabled, String clip) { return WorkSound.set(c, enabled, clip); }
    public static void playSound(Context c) { WorkSound.play(c); }
    public static void test(Context c) {
        notify(c, "offwork-test-" + System.currentTimeMillis(), "下班倒计时 · 测试通知", "打卡与作息提醒会通过这个通知类别送达。",
                WorkSound.channel(c), new Intent(c, MainActivity.class), 0);
    }

    public static synchronized void restore(Context c) {
        ensureChannel(c);
        syncMemos(c, prefs(c).getString("reminder_payload", "[]"));
        WorkAlarms.restore(c);
    }

    private static void ensureChannel(Context c) {
        NotificationManager manager = c.getSystemService(NotificationManager.class);
        if (manager.getNotificationChannel(CHANNEL) != null) return;
        NotificationChannel channel = new NotificationChannel(CHANNEL, "备忘提醒", NotificationManager.IMPORTANCE_HIGH);
        channel.setDescription("下班倒计时里的备忘与提醒");
        channel.enableVibration(true);
        manager.createNotificationChannel(channel);
    }

    static void notify(Context c, String id, String title, String body, String channel, Intent open, long expiresIn) {
        if (c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return;
        open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent tap = PendingIntent.getActivity(c, id.hashCode() + 7, open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification notification = new Notification.Builder(c, channel).setSmallIcon(android.R.drawable.ic_popup_reminder)
                .setContentTitle(title).setContentText(body).setStyle(new Notification.BigTextStyle().bigText(body))
                .setCategory(Notification.CATEGORY_REMINDER).setVisibility(Notification.VISIBILITY_PRIVATE)
                .setAutoCancel(true).setTimeoutAfter(expiresIn).setContentIntent(tap).build();
        c.getSystemService(NotificationManager.class).notify(id.hashCode(), notification);
    }

    @Override public void onReceive(Context c, Intent intent) {
        if (intent == null || intent.getAction() == null) return;
        String action = intent.getAction();
        if (action.startsWith(WorkAlarms.ACTION)) { WorkAlarms.receive(c.getApplicationContext(), intent); return; }
        if (action.startsWith(MEMO)) {
            if (MainActivity.isForeground) return;
            String id = intent.getStringExtra("id"), title = intent.getStringExtra("title"), body = intent.getStringExtra("body");
            if (id != null && body != null) {
                ensureChannel(c);
                notify(c, id, title == null || title.isEmpty() ? TITLE : title, body, CHANNEL, new Intent(c, MainActivity.class), 0);
            }
        } else if (Intent.ACTION_BOOT_COMPLETED.equals(action) || Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)
                || Intent.ACTION_TIME_CHANGED.equals(action) || Intent.ACTION_TIMEZONE_CHANGED.equals(action)
                || AlarmManager.ACTION_SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED.equals(action)) restore(c);
    }
}
