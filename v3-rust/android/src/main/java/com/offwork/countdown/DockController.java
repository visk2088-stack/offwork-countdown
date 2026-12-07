package com.offwork.countdown;

import android.os.Trace;
import android.view.Choreographer;
import android.view.MotionEvent;
import android.view.View;
import android.view.accessibility.AccessibilityManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.widget.FrameLayout;
import android.app.Activity;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import org.json.JSONArray;
import org.json.JSONObject;
import org.json.JSONException;

/** One UI-thread owner for gesture samples, the Rust solver and the compositor property updates. */
public final class DockController implements View.OnTouchListener, Choreographer.FrameCallback {
    private final WebView web;
    private final DockPill pill;
    private final AccessibilityManager accessibility;
    private final Choreographer clock = Choreographer.getInstance();
    private final ByteBuffer samples = ByteBuffer.allocateDirect(256 * 16).order(ByteOrder.nativeOrder());
    private final float[] anchors = new float[4], widths = new float[4];
    private float left, top, width, height, pillTop, scale, startX, startY;
    private int revision = -1, selected, pointer = -1, cookie;
    private long state;
    private boolean configured, resumed, destroyed, sequence, active, moved, scheduled;

    DockController(Activity activity, FrameLayout root, WebView web) {
        this.web = web;
        accessibility = activity.getSystemService(AccessibilityManager.class);
        pill = new DockPill(activity);
        root.addView(pill);
        pill.setVisibility(View.INVISIBLE);
        web.setOnTouchListener(this);
        web.addOnLayoutChangeListener((v,l,t,r,b,ol,ot,or,ob) -> {
            if (r-l != or-ol || b-t != ob-ot) refresh();
        });
    }

    @JavascriptInterface public void configure(String payload) {
        if (payload == null || payload.length() > 4096) return;
        web.post(() -> apply(payload));
    }
    private void apply(String payload) {
        if (destroyed) return;
        try {
            JSONObject j = new JSONObject(payload);
            int rev = j.getInt("revision");
            if (rev < revision) return;
            abort(); configured = false; revision = rev;
            if (j.optBoolean("blocked", true)) return;
            width = (float)j.getDouble("width"); height = (float)j.getDouble("height");
            left = (float)j.getDouble("left"); top = (float)j.getDouble("top");
            pillTop = (float)j.getDouble("pillTop");
            float pillHeight = (float)j.getDouble("pillHeight");
            scale = web.getWidth() / (float)j.getDouble("viewportWidth");
            selected = j.getInt("index");
            if (!(scale > 0 && scale < 16 && width > 0 && height > 0 && pillHeight > 0) || selected < 0 || selected > 3) return;
            JSONArray a = j.getJSONArray("anchors"), w = j.getJSONArray("widths");
            if (a.length() != 4 || w.length() != 4) return;
            for (int i=0; i<4; i++) {
                anchors[i] = (float)a.getDouble(i); widths[i] = (float)w.getDouble(i);
                if (!(widths[i] > 0 && anchors[i] >= 0 && anchors[i] <= width) || (i > 0 && anchors[i] <= anchors[i-1])) return;
            }
            String material = j.optString("material", "clear");
            boolean dark = "dark".equals(j.optString("theme"));
            int tint = dark ? 0x009edaff : 0x003a79bc;
            int alpha = "opaque".equals(material) ? 0x40000000 : "frosted".equals(material) ? 0x38000000 : 0x30000000;
            int outline = dark ? 0xf0bdeaff : 0xe62b6296;
            pill.setMaterial(alpha | tint, 0x24000000 | tint, outline, Math.max(1, 2f * scale), pillHeight * scale * 0.5f);
            pill.setGeometry(widths[selected]*scale, pillHeight*scale);
            state = layout(selected); configured = true;
        } catch (JSONException malformed) { configured = false; }
    }
    private long layout(int index) { return NativeDock.layout(anchors[0], anchors[1], anchors[2], anchors[3], index); }
    void refresh() {
        if (destroyed) return;
        abort(); configured = false;
        web.evaluateJavascript("window.offworkDockRefresh && window.offworkDockRefresh()", null);
    }
    void resume() { resumed = true; refresh(); }
    void pause() { resumed = false; abort(); }
    void destroy() { pause(); destroyed = true; web.setOnTouchListener(null); }
    boolean abort() {
        if (!active) return false;
        NativeDock.cancel(System.nanoTime()); state = layout(selected);
        finish(-1);
        return true;
    }
    private void finish(int index) {
        clock.removeFrameCallback(this); scheduled = false; pointer = -1; active = false;
        pill.setVisibility(View.INVISIBLE); pill.setMotionActive(false);
        Trace.endAsyncSection("Offwork.DockGesture", cookie);
        String js = "window.offworkDockActive && window.offworkDockActive(false," + revision + ");";
        if (index >= 0) {
            selected = index; state = layout(selected);
            js += "window.offworkDockCommit && window.offworkDockCommit(" + index + "," + revision + ")";
        }
        web.evaluateJavascript(js, null);
    }
    private void schedule() {
        if (!scheduled) { scheduled = true; clock.postFrameCallback(this); }
    }
    @Override public void doFrame(long nanos) {
        scheduled = false;
        if (!active) return;
        Trace.beginSection("Offwork.DockFrame");
        try {
            state = NativeDock.frame(nanos);
            float x = Float.intBitsToFloat((int)(state >>> 32));
            int i = x <= anchors[1] ? 0 : x <= anchors[2] ? 1 : 2;
            float mix = Math.max(0, Math.min(1, (x - anchors[i])/(anchors[i+1]-anchors[i])));
            float w = widths[i] + mix*(widths[i+1]-widths[i]);
            pill.position((left + x - w/2)*scale, pillTop*scale, w*scale);
            pill.setVisibility(View.VISIBLE);
            if (pointer >= 0 || (state & 0x100) != 0) schedule();
            else finish((int)(state & 3));
        } finally { Trace.endSection(); }
    }
    private int nearest(float x) {
        int best = 0;
        for (int i=1; i<4; i++) if (Math.abs(anchors[i]-x) < Math.abs(anchors[best]-x)) best=i;
        return best;
    }
    private boolean begin(MotionEvent e) {
        if (!configured || !resumed || !web.hasWindowFocus() || accessibility.isTouchExplorationEnabled() || e.getPointerCount()!=1) return false;
        float x=e.getX()/scale-left, y=e.getY()/scale-top;
        if (x < 0 || x > width || y < 0 || y > height) { abort(); return false; }
        boolean takeover = active;
        if (!active) {
            active = true; Trace.beginAsyncSection("Offwork.DockGesture", ++cookie);
            pill.setMotionActive(true);
            web.evaluateJavascript("window.offworkDockActive && window.offworkDockActive(true," + revision + ")", null);
        }
        sequence = true; pointer=e.getPointerId(0); startX=x; startY=y; moved=takeover;
        state=NativeDock.down(x,e.getEventTimeNanos()); schedule(); return true;
    }
    private void feed(MotionEvent e, int idx) {
        // Never discard historical input: flush bounded chunks directly to JNI without heap allocation.
        int history=e.getHistorySize(), count=0;
        samples.clear();
        for (int h=0; h<=history; h++) {
            boolean last=h==history;
            long ns=last?e.getEventTimeNanos():e.getHistoricalEventTimeNanos(h);
            float x=(last?e.getX(idx):e.getHistoricalX(idx,h))/scale-left;
            float y=(last?e.getY(idx):e.getHistoricalY(idx,h))/scale-top;
            if (!moved && Math.abs(y-startY)>5 && Math.abs(y-startY)>Math.abs(x-startX)) { abort(); return; }
            moved |= Math.abs(x-startX)>4;
            samples.putLong(ns).putFloat(x).putFloat(y); count++;
            if (count==256 || last) { state=NativeDock.batch(samples,count); count=0; samples.clear(); }
        }
    }
    @Override public boolean onTouch(View ignored, MotionEvent event) {
        int action=event.getActionMasked();
        if (action==MotionEvent.ACTION_DOWN) { sequence=false; return begin(event); }
        if (!sequence) return false;
        if (active && pointer >= 0) {
            int idx=event.findPointerIndex(pointer);
            if (action==MotionEvent.ACTION_CANCEL || action==MotionEvent.ACTION_POINTER_DOWN || idx<0 || event.getPointerCount()!=1) abort();
            else if (action==MotionEvent.ACTION_MOVE) { feed(event,idx); if (active) schedule(); }
            else if (action==MotionEvent.ACTION_UP) {
                feed(event,idx);
                if (active) {
                    float x=event.getX(idx)/scale-left; pointer=-1;
                    if (!moved) finish(nearest(x));
                    else { state=NativeDock.up(x,event.getEventTimeNanos()); schedule(); }
                }
            }
        }
        if (action==MotionEvent.ACTION_UP || action==MotionEvent.ACTION_CANCEL) sequence=false;
        return true;
    }
}
