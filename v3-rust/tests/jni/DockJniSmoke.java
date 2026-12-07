package com.offwork.countdown;

import java.nio.ByteBuffer;
import java.nio.ByteOrder;

/** Desktop JNI integration check. Compile alongside the production NativeDock.java. */
public final class DockJniSmoke {
    private static float position(long state) {
        return Float.intBitsToFloat((int) (state >>> 32));
    }
    private static void check(boolean condition, String detail) {
        if (!condition) throw new AssertionError(detail);
    }
    public static void main(String[] args) {
        System.loadLibrary("offwork_core");
        ByteBuffer history = ByteBuffer.allocateDirect(3 * 16).order(ByteOrder.nativeOrder());
        long t = 100_000_000_000L;
        NativeDock.layout(40f, 120f, 200f, 280f, 0);
        NativeDock.down(15f, t);
        for (int i = 1; i <= 3; i++) {
            history.putLong(t + i * 2_000_000L).putFloat(15f + i * 11.25f).putFloat(2f);
        }
        check(position(NativeDock.batch(history, 3)) == 73.75f, "fractional history position");
        check(position(NativeDock.frame(t + 8_333_333L)) == 73.75f, "held position");
        long state = NativeDock.up(48.75f, t + 9_000_000L);
        check((state & 256L) != 0L, "release should settle");
        long elapsed = 9_000_000L;
        for (int i = 0; i < 240 && (state & 256L) != 0L; i++) {
            elapsed += i % 7 == 0 ? 16_666_667L : 8_333_333L;
            state = NativeDock.frame(t + elapsed);
        }
        check((state & 256L) == 0L, "settled despite mixed refresh intervals");
        check(position(state) == 40f + 80f * (state & 3L), "packed settled anchor/index");
        System.out.println("PASS desktop JNI direct-buffer history, packed state, variable-dt release");
    }
}
