package com.offwork.countdown;

import android.content.res.AssetManager;
import android.net.Uri;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Map;

/** Local HTTPS origin from the original DEX. Never fall through to network. */
final class LocalAssets {
    static final String HOST = "appassets.androidplatform.net";
    static final String ENTRY = "https://" + HOST + "/assets/index.html";
    private static final Map<String,String> HEADERS = Map.of(
        "X-Content-Type-Options", "nosniff",
        "Content-Security-Policy", "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; " +
            "img-src 'self' data: blob:; media-src data: blob:; frame-src 'none'; object-src 'none'; " +
            "connect-src 'none'; base-uri 'none'; form-action 'none'"
    );

    static WebResourceResponse serve(AssetManager assets, WebResourceRequest request) {
        Uri uri = request.getUrl();
        String path = uri.getEncodedPath();
        if ("GET".equals(request.getMethod()) && "https".equals(uri.getScheme()) &&
                HOST.equals(uri.getEncodedAuthority()) && path != null && uri.getQuery() == null &&
                (request.isForMainFrame() ? ENTRY.equals(uri.toString()) : !path.endsWith(".html"))) {
            String mime = null;
            if (path.equals("/assets/index.html")) mime = "text/html";
            else if (path.matches("/assets/js/[A-Za-z0-9_-]+\\.js")) mime = "application/javascript";
            else if (path.matches("/assets/css/[A-Za-z0-9_-]+\\.css")) mime = "text/css";
            else if (path.matches("/assets/assets/[A-Za-z0-9_-]+\\.png")) mime = "image/png";
            if (mime != null) {
                try {
                    return new WebResourceResponse(mime, mime.startsWith("image/") ? null : "UTF-8",
                            200, "OK", HEADERS, assets.open(path.substring("/assets/".length())));
                } catch (IOException missing) { /* Return a local error response below. */ }
            }
        }
        return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", HEADERS,
                new ByteArrayInputStream(new byte[0]));
    }
    private LocalAssets() {}
}
