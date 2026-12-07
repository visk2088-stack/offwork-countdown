package com.offwork.countdown;

import java.nio.ByteBuffer;

/** Dock JNI works in CSS px and monotonic nanoseconds. Called only on the UI thread. */
final class NativeDock {
    private NativeDock() {}
    static native long layout(float a, float b, float c, float d, int index);
    static native long down(float x, long tNanos);
    static native long batch(ByteBuffer buffer, int count);
    static native long up(float x, long tNanos);
    static native long cancel(long tNanos);
    static native long frame(long tNanos);
}
