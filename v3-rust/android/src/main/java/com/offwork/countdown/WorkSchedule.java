package com.offwork.countdown;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;

/** Wall-clock daily events and elapsed-time events for the recorded shift. */
final class WorkSchedule {
    enum Kind {
        clockin("上班打卡", "弹性上班时间到了，记得打卡。"),
        clockout("快下班了", "别忘了下班打卡。"),
        lunch("午休开始", "到午休时间了，好好吃饭。"),
        afternoon("午休结束", "下午上班时间到了。"),
        done("到下班时间了", "今天辛苦了。");
        final String title, message;
        Kind(String title, String message) { this.title = title; this.message = message; }
    }

    final int flexStart, duration, lunchStart, lunchEnd;
    final boolean piece;
    final long punchedIn, punchedOut, recordedAt;

    WorkSchedule(int start, int duration, int lunch, int afternoon, boolean piece,
                 long in, long out, long recorded) {
        this.flexStart = start;
        this.duration = duration;
        this.lunchStart = lunch;
        this.lunchEnd = afternoon;
        this.piece = piece;
        this.punchedIn = in;
        this.punchedOut = out;
        this.recordedAt = recorded;
    }

    long actualEnd() { return punchedIn + duration * 60000L; }

    private static long at(LocalDate date, int minute, ZoneId zone) {
        return date.atTime(minute / 60, minute % 60).atZone(zone).toInstant().toEpochMilli();
    }

    long next(Kind kind, long after, ZoneId zone) {
        if (kind == Kind.clockout || (kind == Kind.done && !piece)) {
            if (piece || punchedIn <= 0 || punchedOut > 0 || duration == 0) return 0;
            long end = actualEnd();
            if (kind == Kind.done) return end > after ? end : 0;
            long warning = Math.max(end - Math.min(300000L, duration * 30000L), recordedAt + 1000);
            return warning > after && warning < end ? warning : 0;
        }
        LocalDate today = Instant.ofEpochMilli(after).atZone(zone).toLocalDate();
        LocalDate punchDate = Instant.ofEpochMilli(punchedIn).atZone(zone).toLocalDate();
        long earliest = Long.MAX_VALUE;
        // Yesterday can own lunch, afternoon or completion after midnight.
        for (int delta = -1; delta <= 2; delta++) {
            LocalDate date = today.plusDays(delta);
            boolean recorded = !piece && punchedIn > 0 && punchDate.equals(date);
            long flex = at(date, flexStart, zone);
            long start = recorded ? punchedIn : flex;
            long end = start + duration * 60000L;
            long event;
            if (kind == Kind.clockin) {
                if (piece || recorded || (punchedIn > 0 && punchedOut == 0 && punchedIn <= flex && flex < actualEnd())) continue;
                event = flex;
            } else if (kind == Kind.done) {
                if (duration == 0) continue;
                event = end;
            } else {
                if (lunchStart == lunchEnd || (recorded && punchedOut > 0)) continue;
                int minute = kind == Kind.lunch ? lunchStart : lunchEnd;
                event = at(date, minute, zone);
                if (event < start) event = at(date.plusDays(1), minute, zone);
                if (event < start || event >= end) continue;
            }
            if (event > after) earliest = Math.min(earliest, event);
        }
        return earliest == Long.MAX_VALUE ? 0 : earliest;
    }
}
