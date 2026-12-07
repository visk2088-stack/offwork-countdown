package com.offwork.countdown;

import android.app.Activity;
import android.graphics.Canvas;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Shader;
import android.view.View;
import android.view.Window;
import android.widget.FrameLayout;

/**
 * Lightweight overlay for the mobile dock. Add it to the same FrameLayout as the WebView.
 * Position updates use View properties, which are recorded by the hardware RenderNode and
 * do not invalidate layout. The view is deliberately non-clickable so WebView controls below
 * retain their hit targets.
 */
public final class DockPill extends View {
    private final Activity activity;
    private final Paint fill = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.DITHER_FLAG);
    private final Paint stroke = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.DITHER_FLAG);
    private float geometryWidth;
    private float geometryHeight;
    private float left;
    private float top;
    private float radius = 22f;
    private int fillStart = 0x121A2433;
    private int fillEnd = 0x081A2433;
    private int strokeColor = 0x8899A8B8;
    private float strokeWidth = 1f;
    private LinearGradient fillShader;
    private boolean motionActive;
    private boolean saved;
    private float previousViewRate;
    private float previousWindowRate;
    private boolean resumed = true;

    public DockPill(Activity activity) {
        super(activity);
        if (activity == null) throw new NullPointerException("activity");
        this.activity = activity;
        setWillNotDraw(false);
        setClickable(false);
        setFocusable(false);
        setImportantForAccessibility(IMPORTANT_FOR_ACCESSIBILITY_NO);
        setLayerType(LAYER_TYPE_HARDWARE, null);
        setPivotX(0f);
        setPivotY(0f);
        fill.setStyle(Paint.Style.FILL);
        stroke.setStyle(Paint.Style.STROKE);
        setAlpha(0.94f);
    }

    /** Sets the backing RenderNode size. This is the only method that may request layout. */
    public void setGeometry(float widthPx, float heightPx) {
        if (!(widthPx > 0f) || !(heightPx > 0f) || !Float.isFinite(widthPx) || !Float.isFinite(heightPx)) {
            throw new IllegalArgumentException("Dock geometry must be finite and positive");
        }
        geometryWidth = widthPx;
        geometryHeight = heightPx;
        FrameLayout.LayoutParams params = (FrameLayout.LayoutParams) getLayoutParams();
        int width = Math.max(1, Math.round(widthPx));
        int height = Math.max(1, Math.round(heightPx));
        if (params == null) {
            params = new FrameLayout.LayoutParams(width, height);
            setLayoutParams(params);
        } else if (params.width != width || params.height != height) {
            params.width = width;
            params.height = height;
            setLayoutParams(params);
        }
        rebuildShader();
        invalidate();
    }

    /** Hot path. Translation and horizontal scale are RenderNode properties and do not request layout. */
    public void position(float left, float top, float widthPx) {
        if (!(widthPx > 0f) || !Float.isFinite(widthPx) || !Float.isFinite(left) || !Float.isFinite(top) || geometryWidth <= 0f) {
            throw new IllegalArgumentException("Dock position must be finite");
        }
        this.left = left;
        this.top = top;
        setScaleX(widthPx / geometryWidth);
        setTranslationX(left);
        setTranslationY(top);
    }

    /** Requests a 120 Hz vote while dragging, then restores the previous view/window vote. */
    public void setMotionActive(boolean active) {
        if (motionActive == active) return;
        motionActive = active;
        if (active && resumed) {
            saveRateSettings();
            setRequestedFrameRate(120f);
            setWindowFrameRate(120f);
        } else {
            restoreRateSettings();
        }
    }

    public void resume() {
        if (resumed) return;
        resumed = true;
        if (motionActive) {
            saveRateSettings();
            setRequestedFrameRate(120f);
            setWindowFrameRate(120f);
        }
        setLayerType(LAYER_TYPE_HARDWARE, null);
    }

    public void pause() {
        resumed = false;
        restoreRateSettings();
    }

    /** Optional material tuning. Colors are ARGB and the stroke is in physical pixels. */
    public void setMaterial(int fillStart, int fillEnd, int strokeColor, float strokeWidth, float radius) {
        if (!(strokeWidth >= 0f) || !Float.isFinite(strokeWidth) || !(radius >= 0f) || !Float.isFinite(radius)) {
            throw new IllegalArgumentException("Invalid material values");
        }
        this.fillStart = fillStart;
        this.fillEnd = fillEnd;
        this.strokeColor = strokeColor;
        this.strokeWidth = strokeWidth;
        this.radius = radius;
        rebuildShader();
        invalidate();
    }

    private void rebuildShader() {
        float height = geometryHeight > 0f ? geometryHeight : 1f;
        fillShader = new LinearGradient(0f, 0f, 0f, height, fillStart, fillEnd, Shader.TileMode.CLAMP);
    }

    public float getDockLeft() { return left; }
    public float getDockTop() { return top; }
    public boolean isMotionActive() { return motionActive; }

    @Override protected void onDraw(Canvas canvas) {
        super.onDraw(canvas);
        float w = getWidth();
        float h = getHeight();
        if (w <= 0f || h <= 0f) return;
        float half = strokeWidth * .5f;
        float r = Math.min(radius, Math.min(w, h) * .5f);
        fill.setShader(fillShader);
        canvas.drawRoundRect(half, half, w - half, h - half, r, r, fill);
        fill.setShader(null);
        stroke.setColor(strokeColor);
        stroke.setStrokeWidth(strokeWidth);
        canvas.drawRoundRect(half, half, w - half, h - half, r, r, stroke);
    }

    private void saveRateSettings() {
        if (saved) return;
        previousViewRate = getRequestedFrameRate();
        previousWindowRate = activity.getWindow().getAttributes().preferredRefreshRate;
        saved = true;
    }

    private void restoreRateSettings() {
        if (!saved) return;
        setRequestedFrameRate(previousViewRate);
        Window window = activity.getWindow();
        android.view.WindowManager.LayoutParams attributes = window.getAttributes();
        attributes.preferredRefreshRate = previousWindowRate;
        window.setAttributes(attributes);
        saved = false;
    }

    private void setWindowFrameRate(float rate) {
        Window window = activity.getWindow();
        android.view.WindowManager.LayoutParams attributes = window.getAttributes();
        attributes.preferredRefreshRate = rate;
        window.setAttributes(attributes);
    }
}
