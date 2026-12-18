package com.ardi.sonamusic;

import android.Manifest;
import android.annotation.SuppressLint;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import java.lang.ref.WeakReference;

public class MainActivity extends BridgeActivity {
    private static final int REQ_POST_NOTIFICATIONS = 2001;
    private static WeakReference<MainActivity> activeInstance = new WeakReference<>(null);
    private boolean bridgeAttached = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        activeInstance = new WeakReference<>(this);
        EdgeToEdge.enable(this);
        enableImmersiveFullscreen();

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
                    != PackageManager.PERMISSION_GRANTED) {
                ActivityCompat.requestPermissions(
                        this,
                        new String[]{Manifest.permission.POST_NOTIFICATIONS},
                        REQ_POST_NOTIFICATIONS
                );
            }
        }

        configureWebViewForBackgroundAudio();
        startBackgroundService();
    }

    @SuppressLint("JavascriptInterface")
    private void configureWebViewForBackgroundAudio() {
        if (getBridge() != null && getBridge().getWebView() != null) {
            WebView webView = getBridge().getWebView();
            WebSettings settings = webView.getSettings();
            settings.setMediaPlaybackRequiresUserGesture(false);
            settings.setDomStorageEnabled(true);
            settings.setDatabaseEnabled(true);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                webView.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false);
            }
            if (!bridgeAttached) {
                webView.addJavascriptInterface(new SonaNativeMediaBridge(), "SonaNativeMedia");
                bridgeAttached = true;
            }
        }
    }

    private void startBackgroundService() {
        try {
            Intent serviceIntent = new Intent(this, SonaBackgroundAudioService.class);
            ContextCompat.startForegroundService(this, serviceIntent);
        } catch (Exception ignored) {
            // Non-fatal if OS restricts background start before user interaction
        }
    }

    public static void dispatchMediaAction(final String action, final long seekMs) {
        final MainActivity activity = activeInstance.get();
        if (activity == null) return;
        activity.runOnUiThread(() -> {
            if (activity.getBridge() != null && activity.getBridge().getWebView() != null) {
                String js = "window.__sonaNativeAction && window.__sonaNativeAction('" + action + "', " + seekMs + ");";
                activity.getBridge().getWebView().evaluateJavascript(js, null);
            }
        });
    }

    public class SonaNativeMediaBridge {
        @JavascriptInterface
        public void updateTrack(
                final String title,
                final String artist,
                final String coverUrl,
                final long durationMs,
                final long positionMs,
                final boolean isPlaying
        ) {
            try {
                Intent serviceIntent = new Intent(MainActivity.this, SonaBackgroundAudioService.class);
                serviceIntent.setAction(SonaBackgroundAudioService.ACTION_UPDATE);
                serviceIntent.putExtra("title", title);
                serviceIntent.putExtra("artist", artist);
                serviceIntent.putExtra("coverUrl", coverUrl);
                serviceIntent.putExtra("durationMs", durationMs);
                serviceIntent.putExtra("positionMs", positionMs);
                serviceIntent.putExtra("isPlaying", isPlaying);
                ContextCompat.startForegroundService(MainActivity.this, serviceIntent);
            } catch (Exception ignored) {
                // Ignore transient background start restrictions
            }
        }
    }

    private void enableImmersiveFullscreen() {
        try {
            WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
            WindowInsetsControllerCompat controller =
                    WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
            if (controller != null) {
                controller.hide(WindowInsetsCompat.Type.statusBars());
                controller.setSystemBarsBehavior(
                        WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
                );
            }
        } catch (Exception ignored) {
            // Ignore on unsupported devices
        }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            enableImmersiveFullscreen();
        }
    }

    @Override
    public void onResume() {
        super.onResume();
        activeInstance = new WeakReference<>(this);
        enableImmersiveFullscreen();
        configureWebViewForBackgroundAudio();
    }

    @Override
    public void onPause() {
        super.onPause();
        if (getBridge() != null && getBridge().getWebView() != null) {
            WebView webView = getBridge().getWebView();
            webView.onResume();
            webView.resumeTimers();
        }
    }

    @Override
    public void onStop() {
        super.onStop();
        startBackgroundService();
        if (getBridge() != null && getBridge().getWebView() != null) {
            WebView webView = getBridge().getWebView();
            webView.onResume();
            webView.resumeTimers();
        }
    }

    @Override
    public void onDestroy() {
        try {
            stopService(new Intent(this, SonaBackgroundAudioService.class));
        } catch (Exception ignored) {
            // Ignore
        }
        super.onDestroy();
    }
}
