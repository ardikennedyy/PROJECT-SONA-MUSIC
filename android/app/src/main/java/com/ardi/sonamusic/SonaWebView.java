package com.ardi.sonamusic;

import android.content.Context;
import android.util.AttributeSet;
import android.view.View;
import com.getcapacitor.CapacitorWebView;

/**
 * Custom CapacitorWebView that prevents Android Chromium WebView from receiving
 * WINDOW_GONE / hidden visibility when the user minimizes the APK or locks the screen,
 * keeping YouTube Music, Audius, and offline audio playing seamlessly in the background.
 */
public class SonaWebView extends CapacitorWebView {
    public SonaWebView(Context context, AttributeSet attrs) {
        super(context, attrs);
    }

    @Override
    protected void onWindowVisibilityChanged(int visibility) {
        if (visibility != View.VISIBLE) {
            super.onWindowVisibilityChanged(View.VISIBLE);
            return;
        }
        super.onWindowVisibilityChanged(visibility);
    }
}
