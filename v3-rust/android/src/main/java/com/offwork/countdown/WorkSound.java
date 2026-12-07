package com.offwork.countdown;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.media.Ringtone;
import android.media.RingtoneManager;
import android.net.Uri;
import android.provider.Settings;
import android.util.Base64;
import android.util.Log;
import androidx.core.content.FileProvider;
import java.io.File;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.Arrays;

final class WorkSound {
    private static final AudioAttributes AUDIO = new AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_NOTIFICATION).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build();
    private static Ringtone tone;

    private static File file(Context c) { return new File(c.getFilesDir(), "work-sound/chime.wav"); }

    static synchronized boolean set(Context c, boolean enabled, String clip) {
        try {
            if (enabled) {
                if (clip == null || clip.length() > 213392) return false;
                byte[] bytes = Base64.decode(clip, Base64.NO_WRAP);
                if (!validWav(bytes)) return false;
                Path target = file(c).toPath();
                if (!Files.exists(target) || !Arrays.equals(bytes, Files.readAllBytes(target))) {
                    Files.createDirectories(target.getParent());
                    Path temp = target.resolveSibling("chime.tmp");
                    try {
                        Files.write(temp, bytes);
                        Files.move(temp, target, StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING);
                    } finally { Files.deleteIfExists(temp); }
                }
            }
            return c.getSharedPreferences("work_sound", 0).edit().putBoolean("enabled", enabled).commit();
        } catch (Exception e) { Log.w("WorkSound", "保存工作提示音失败", e); return false; }
    }

    private static boolean validWav(byte[] bytes) {
        if (bytes.length < 46 || bytes.length > 160044 || bytes.length % 2 != 0) return false;
        ByteBuffer b = ByteBuffer.wrap(bytes).order(ByteOrder.LITTLE_ENDIAN);
        return b.getInt(0) == 0x46464952 && b.getInt(4) == bytes.length - 8 && b.getInt(8) == 0x45564157 &&
                b.getInt(12) == 0x20746d66 && b.getInt(16) == 16 && b.getShort(20) == 1 && b.getShort(22) == 1 &&
                b.getInt(24) == 16000 && b.getInt(28) == 32000 && b.getShort(32) == 2 && b.getShort(34) == 16 &&
                b.getInt(36) == 0x61746164 && b.getInt(40) == bytes.length - 44;
    }

    static synchronized String channel(Context c) {
        boolean enabled = c.getSharedPreferences("work_sound", 0).getBoolean("enabled", true);
        String id = enabled ? "work_default" : "work_silent";
        Uri sound = enabled ? Settings.System.DEFAULT_NOTIFICATION_URI : null;
        if (enabled && file(c).isFile()) {
            id = "work_chime";
            sound = FileProvider.getUriForFile(c, c.getPackageName() + ".work-sounds", file(c));
            c.grantUriPermission("android", sound, Intent.FLAG_GRANT_READ_URI_PERMISSION);
            int componentId = c.getResources().getIdentifier("config_systemUIServiceComponent", "string", "android");
            ComponentName component = componentId == 0 ? null : ComponentName.unflattenFromString(c.getString(componentId));
            c.grantUriPermission(component == null ? "com.android.systemui" : component.getPackageName(), sound, Intent.FLAG_GRANT_READ_URI_PERMISSION);
        }
        NotificationManager manager = c.getSystemService(NotificationManager.class);
        if (manager.getNotificationChannel(id) == null) {
            NotificationChannel channel = new NotificationChannel(id, enabled ? "工作提醒" : "工作提醒（静音）", NotificationManager.IMPORTANCE_HIGH);
            channel.setSound(sound, AUDIO);
            channel.enableVibration(true);
            manager.createNotificationChannel(channel);
        }
        return id;
    }

    static synchronized void play(Context c) {
        try {
            if (c.getSystemService(AudioManager.class).getRingerMode() != AudioManager.RINGER_MODE_NORMAL) return;
            NotificationChannel ch = c.getSystemService(NotificationManager.class).getNotificationChannel(channel(c));
            if (ch == null || ch.getImportance() < NotificationManager.IMPORTANCE_DEFAULT || ch.getSound() == null) return;
            if (tone != null) tone.stop();
            tone = RingtoneManager.getRingtone(c.getApplicationContext(), ch.getSound());
            if (tone != null) { tone.setAudioAttributes(AUDIO); tone.play(); }
        } catch (RuntimeException e) { Log.w("WorkSound", "播放工作提示音失败", e); }
    }
}
