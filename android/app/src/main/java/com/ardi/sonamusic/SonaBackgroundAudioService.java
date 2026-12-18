package com.ardi.sonamusic;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.support.v4.media.MediaMetadataCompat;
import android.support.v4.media.session.MediaSessionCompat;
import android.support.v4.media.session.PlaybackStateCompat;
import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;
import androidx.media.app.NotificationCompat.MediaStyle;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class SonaBackgroundAudioService extends Service {
    public static final String CHANNEL_ID = "sona_media_playback_channel";
    private static final int NOTIFICATION_ID = 1001;

    public static final String ACTION_UPDATE = "com.ardi.sonamusic.ACTION_UPDATE";
    public static final String ACTION_PLAY_PAUSE = "com.ardi.sonamusic.ACTION_PLAY_PAUSE";
    public static final String ACTION_NEXT = "com.ardi.sonamusic.ACTION_NEXT";
    public static final String ACTION_PREV = "com.ardi.sonamusic.ACTION_PREV";

    private PowerManager.WakeLock wakeLock;
    private MediaSessionCompat mediaSession;
    private final ExecutorService artExecutor = Executors.newSingleThreadExecutor();
    private final Handler mainHandler = new Handler(Looper.getMainLooper());

    private String currentTitle = "sona Music";
    private String currentArtist = "Siap memutar musik";
    private String currentCoverUrl = "";
    private Bitmap currentArtwork = null;
    private long currentDurationMs = 0L;
    private long currentPositionMs = 0L;
    private boolean currentIsPlaying = false;

    @Override
    public void onCreate() {
        super.onCreate();
        createNotificationChannel();

        PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
        if (pm != null) {
            wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "sona::AudioPlaybackLock");
            wakeLock.setReferenceCounted(false);
            wakeLock.acquire(4 * 60 * 60 * 1000L);
        }

        mediaSession = new MediaSessionCompat(this, "SonaMediaSession");
        mediaSession.setCallback(new MediaSessionCompat.Callback() {
            @Override
            public void onPlay() {
                MainActivity.dispatchMediaAction("play", -1);
            }

            @Override
            public void onPause() {
                MainActivity.dispatchMediaAction("pause", -1);
            }

            @Override
            public void onSkipToNext() {
                MainActivity.dispatchMediaAction("next", -1);
            }

            @Override
            public void onSkipToPrevious() {
                MainActivity.dispatchMediaAction("prev", -1);
            }

            @Override
            public void onSeekTo(long pos) {
                MainActivity.dispatchMediaAction("seek", pos);
            }
        });
        mediaSession.setActive(true);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && intent.getAction() != null) {
            String action = intent.getAction();
            if (ACTION_PLAY_PAUSE.equals(action)) {
                MainActivity.dispatchMediaAction(currentIsPlaying ? "pause" : "play", -1);
                return START_STICKY;
            } else if (ACTION_NEXT.equals(action)) {
                MainActivity.dispatchMediaAction("next", -1);
                return START_STICKY;
            } else if (ACTION_PREV.equals(action)) {
                MainActivity.dispatchMediaAction("prev", -1);
                return START_STICKY;
            } else if (ACTION_UPDATE.equals(action)) {
                String title = intent.getStringExtra("title");
                String artist = intent.getStringExtra("artist");
                String coverUrl = intent.getStringExtra("coverUrl");
                long durationMs = intent.getLongExtra("durationMs", 0L);
                long positionMs = intent.getLongExtra("positionMs", 0L);
                boolean isPlaying = intent.getBooleanExtra("isPlaying", false);

                if (title != null && !title.isEmpty()) currentTitle = title;
                if (artist != null && !artist.isEmpty()) currentArtist = artist;
                currentDurationMs = Math.max(0L, durationMs);
                currentPositionMs = Math.max(0L, positionMs);
                currentIsPlaying = isPlaying;

                if (coverUrl != null && !coverUrl.equals(currentCoverUrl)) {
                    currentCoverUrl = coverUrl;
                    loadArtworkAsync(coverUrl);
                }
            }
        }

        updateMediaSessionState();
        Notification notification = buildMediaNotification();

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
        } else {
            startForeground(NOTIFICATION_ID, notification);
        }

        return START_STICKY;
    }

    private void loadArtworkAsync(final String urlStr) {
        if (urlStr == null || urlStr.isEmpty() || !urlStr.startsWith("http")) return;
        artExecutor.execute(() -> {
            HttpURLConnection conn = null;
            try {
                URL url = new URL(urlStr);
                conn = (HttpURLConnection) url.openConnection();
                conn.setConnectTimeout(6000);
                conn.setReadTimeout(6000);
                conn.setDoInput(true);
                conn.connect();
                try (InputStream input = conn.getInputStream()) {
                    Bitmap raw = BitmapFactory.decodeStream(input);
                    if (raw != null) {
                        Bitmap cropped = cropSquareCenter(raw, urlStr.contains("i.ytimg.com"));
                        mainHandler.post(() -> {
                            if (urlStr.equals(currentCoverUrl)) {
                                currentArtwork = cropped;
                                updateMediaSessionState();
                                NotificationManager nm = getSystemService(NotificationManager.class);
                                if (nm != null) {
                                    nm.notify(NOTIFICATION_ID, buildMediaNotification());
                                }
                            }
                        });
                    }
                }
            } catch (Exception ignored) {
                // Ignore transient image load issues
            } finally {
                if (conn != null) conn.disconnect();
            }
        });
    }

    private Bitmap cropSquareCenter(Bitmap src, boolean isYouTube) {
        int w = src.getWidth();
        int h = src.getHeight();
        int side = Math.min(w, h);
        // For YouTube 4:3 thumbnails with black top/bottom bars, zoom in slightly
        if (isYouTube && side > 100) {
            side = (int) (side * 0.74f);
        }
        int x = Math.max(0, (w - side) / 2);
        int y = Math.max(0, (h - side) / 2);
        side = Math.min(side, Math.min(w - x, h - y));
        if (side <= 0) return src;
        return Bitmap.createBitmap(src, x, y, side, side);
    }

    private void updateMediaSessionState() {
        if (mediaSession == null) return;

        MediaMetadataCompat.Builder metaBuilder = new MediaMetadataCompat.Builder()
                .putString(MediaMetadataCompat.METADATA_KEY_TITLE, currentTitle)
                .putString(MediaMetadataCompat.METADATA_KEY_ARTIST, currentArtist)
                .putString(MediaMetadataCompat.METADATA_KEY_ALBUM, "sona Music")
                .putLong(MediaMetadataCompat.METADATA_KEY_DURATION, currentDurationMs);

        if (currentArtwork != null) {
            metaBuilder.putBitmap(MediaMetadataCompat.METADATA_KEY_ALBUM_ART, currentArtwork);
            metaBuilder.putBitmap(MediaMetadataCompat.METADATA_KEY_ART, currentArtwork);
        }
        mediaSession.setMetadata(metaBuilder.build());

        long actions = PlaybackStateCompat.ACTION_PLAY
                | PlaybackStateCompat.ACTION_PAUSE
                | PlaybackStateCompat.ACTION_PLAY_PAUSE
                | PlaybackStateCompat.ACTION_SKIP_TO_NEXT
                | PlaybackStateCompat.ACTION_SKIP_TO_PREVIOUS
                | PlaybackStateCompat.ACTION_SEEK_TO;

        int state = currentIsPlaying
                ? PlaybackStateCompat.STATE_PLAYING
                : PlaybackStateCompat.STATE_PAUSED;

        PlaybackStateCompat playbackState = new PlaybackStateCompat.Builder()
                .setActions(actions)
                .setState(state, currentPositionMs, currentIsPlaying ? 1.0f : 0.0f)
                .build();

        mediaSession.setPlaybackState(playbackState);
    }

    private PendingIntent makeActionPendingIntent(String action, int reqCode) {
        Intent i = new Intent(this, SonaBackgroundAudioService.class);
        i.setAction(action);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            flags |= PendingIntent.FLAG_IMMUTABLE;
        }
        return PendingIntent.getService(this, reqCode, i, flags);
    }

    private Notification buildMediaNotification() {
        Intent openIntent = new Intent(this, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        int pendingFlags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            pendingFlags |= PendingIntent.FLAG_IMMUTABLE;
        }
        PendingIntent contentIntent = PendingIntent.getActivity(this, 0, openIntent, pendingFlags);

        PendingIntent prevIntent = makeActionPendingIntent(ACTION_PREV, 101);
        PendingIntent playPauseIntent = makeActionPendingIntent(ACTION_PLAY_PAUSE, 102);
        PendingIntent nextIntent = makeActionPendingIntent(ACTION_NEXT, 103);

        NotificationCompat.Builder builder = new NotificationCompat.Builder(this, CHANNEL_ID)
                .setContentTitle(currentTitle)
                .setContentText(currentArtist)
                .setSubText("sona")
                .setSmallIcon(R.drawable.ic_sona_notif)
                .setColor(0xFFFF6B35)
                .setContentIntent(contentIntent)
                .setOngoing(currentIsPlaying)
                .setOnlyAlertOnce(true)
                .setSilent(true)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setPriority(NotificationCompat.PRIORITY_LOW)
                .setCategory(NotificationCompat.CATEGORY_TRANSPORT)
                .addAction(R.drawable.ic_media_prev, "Previous", prevIntent)
                .addAction(
                        currentIsPlaying ? R.drawable.ic_media_pause : R.drawable.ic_media_play,
                        currentIsPlaying ? "Pause" : "Play",
                        playPauseIntent
                )
                .addAction(R.drawable.ic_media_next, "Next", nextIntent)
                .setStyle(
                        new MediaStyle()
                                .setMediaSession(mediaSession.getSessionToken())
                                .setShowActionsInCompactView(0, 1, 2)
                );

        if (currentArtwork != null) {
            builder.setLargeIcon(currentArtwork);
        }

        return builder.build();
    }

    @Override
    public void onDestroy() {
        if (mediaSession != null) {
            mediaSession.setActive(false);
            mediaSession.release();
        }
        artExecutor.shutdownNow();
        if (wakeLock != null && wakeLock.isHeld()) {
            wakeLock.release();
        }
        stopForeground(true);
        super.onDestroy();
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                    CHANNEL_ID,
                    "sona Media Player",
                    NotificationManager.IMPORTANCE_LOW
            );
            channel.setDescription("Kapsul pemutar musik & kontrol layar kunci sona");
            channel.setShowBadge(false);
            channel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null) {
                manager.createNotificationChannel(channel);
            }
        }
    }
}
