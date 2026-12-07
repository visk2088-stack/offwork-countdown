package com.offwork.countdown;

/** JNI ABI shared with the offwork_core cdylib. Keep the class and method names. */
public final class NativeCore {
    static { System.loadLibrary("offwork_core"); }
    private NativeCore() {}
    public static native String call(String op, String args);
}
