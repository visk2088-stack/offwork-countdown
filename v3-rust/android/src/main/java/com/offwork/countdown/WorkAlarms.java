package com.offwork.countdown;

import android.app.AlarmManager;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.util.Log;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import org.json.JSONException;
import org.json.JSONObject;

final class WorkAlarms {
    static final String ACTION = "com.cute.offwork.widget.WORK.";
    private static final Handler HANDLER = new Handler(Looper.getMainLooper());
    private static final DateTimeFormatter CLOCK = DateTimeFormatter.ofPattern("HH:mm", Locale.ROOT);
    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences("offwork_shift", 0); }
    private static String id(WorkSchedule.Kind kind) { return "work-" + kind.name(); }

    private static int minute(JSONObject o, String key) throws JSONException {
        int value = o.getInt(key);
        if (value < 0 || value >= 1440) throw new JSONException("Invalid minute: " + key);
        return value;
    }

    private static WorkSchedule parse(JSONObject o) throws JSONException {
        return new WorkSchedule(minute(o, "start"), minute(o, "duration"), minute(o, "lunch"), minute(o, "afternoon"),
                o.getBoolean("piece"), o.optLong("in"), o.optLong("out"), o.optLong("recorded"));
    }

    static synchronized void restore(Context c) {
        String rule = prefs(c).getString("rule", null);
        if (rule != null) sync(c, rule);
    }

    static synchronized void sync(Context c, String rule) {
        if (rule == null) return;
        try {
            WorkSchedule s = parse(new JSONObject(rule));
            long now = System.currentTimeMillis();
            ZoneId zone = ZoneId.systemDefault();
            prefs(c).edit().putString("rule", rule).apply();
            for (WorkSchedule.Kind kind : WorkSchedule.Kind.values()) schedule(c, kind, s.next(kind, now, zone));
            NotificationManager nm = c.getSystemService(NotificationManager.class);
            if (s.piece || (s.punchedIn > 0 && Instant.ofEpochMilli(s.punchedIn).atZone(zone).toLocalDate()
                    .equals(Instant.ofEpochMilli(now).atZone(zone).toLocalDate()))) nm.cancel(id(WorkSchedule.Kind.clockin).hashCode());
            if (s.piece || s.punchedIn <= 0 || s.punchedOut > 0) nm.cancel(id(WorkSchedule.Kind.clockout).hashCode());
        } catch (JSONException e) { Log.w("WorkAlarms", "Invalid shift rule", e); }
    }

    private static void schedule(Context c, WorkSchedule.Kind kind, long at) {
        AlarmManager alarms = c.getSystemService(AlarmManager.class);
        Context app = c.getApplicationContext();
        Intent intent = new Intent(app, Reminders.class).setAction(ACTION + kind.name()).putExtra("at", at);
        HANDLER.removeCallbacksAndMessages(kind);
        PendingIntent pi = PendingIntent.getBroadcast(app, kind.ordinal(), intent, PendingIntent.FLAG_IMMUTABLE |
                (at > 0 ? PendingIntent.FLAG_UPDATE_CURRENT : PendingIntent.FLAG_NO_CREATE));
        if (at <= 0) { if (pi != null) alarms.cancel(pi); return; }
        Reminders.setAlarm(alarms, at, pi);
        if (MainActivity.isForeground) HANDLER.postAtTime(() -> {
            if (MainActivity.isForeground) receive(app, intent);
        }, kind, SystemClock.uptimeMillis() + Math.max(0L, at - System.currentTimeMillis()));
    }

    static synchronized void receive(Context c, Intent intent) {
        try {
            WorkSchedule.Kind kind = WorkSchedule.Kind.valueOf(intent.getAction().substring(ACTION.length()));
            SharedPreferences prefs = prefs(c);
            String rule = prefs.getString("rule", null);
            if (rule == null) return;
            JSONObject obj = new JSONObject(rule);
            WorkSchedule s = parse(obj);
            long at = intent.getLongExtra("at", 0), now = System.currentTimeMillis();
            ZoneId zone = ZoneId.systemDefault();
            schedule(c, kind, s.next(kind, now, zone));
            if (at <= 0 || at > now || s.next(kind, at - 1, zone) != at) return;
            String fired = "fired_" + kind.name();
            if (prefs.getLong(fired, 0) == at) return;
            prefs.edit().putLong(fired, at).apply();
            if (now - at > 86400000L || (kind == WorkSchedule.Kind.clockout && now >= s.actualEnd())) return;
            boolean clockin = kind == WorkSchedule.Kind.clockin;
            long start = clockin ? at : s.punchedIn;
            long end = clockin ? at + (Math.floorMod(obj.optInt("lastStart", s.flexStart) - s.flexStart, 1440) + 1) * 60000L : s.actualEnd();
            if (clockin && now >= end) return;
            Intent open = new Intent(c, MainActivity.class);
            if (clockin || kind == WorkSchedule.Kind.clockout) open.putExtra("kind", kind.name()).putExtra("start", start).putExtra("end", end);
            String body = kind == WorkSchedule.Kind.clockout ? "预计 " + CLOCK.format(Instant.ofEpochMilli(end).atZone(zone)) + " 下班，记得打下班卡。" : kind.message;
            Runnable fallback = () -> {
                long remaining = end - System.currentTimeMillis();
                if ((clockin || kind == WorkSchedule.Kind.clockout) && remaining <= 0) return;
                Reminders.notify(c, id(kind), kind.title, body, WorkSound.channel(c), open, clockin ? remaining : 0);
            };
            if (MainActivity.isForeground) MainActivity.deliverWork(kind.name(), body, start, end, fallback);
            else fallback.run(); // Complete background work within the receiver's lifetime.
        } catch (IllegalArgumentException | JSONException e) { Log.w("WorkAlarms", "Invalid shift alarm", e); }
    }
}
