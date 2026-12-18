// Official YouTube IFrame Player API singleton wrapper for full-length playback

export interface YTPlayerInstance {
  loadVideoById: (videoId: string, startSeconds?: number) => void;
  cueVideoById: (videoId: string, startSeconds?: number) => void;
  playVideo: () => void;
  pauseVideo: () => void;
  stopVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  setVolume: (volume: number) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  getVideoData?: () => { video_id?: string; title?: string };
}

declare global {
  interface Window {
    YT?: {
      Player: new (
        elementId: string,
        config: {
          height?: string | number;
          width?: string | number;
          videoId?: string;
          playerVars?: Record<string, string | number>;
          events?: {
            onReady?: (e: { target: YTPlayerInstance }) => void;
            onStateChange?: (e: { data: number; target: YTPlayerInstance }) => void;
            onError?: (e: { data: number }) => void;
          };
        }
      ) => YTPlayerInstance;
      PlayerState: {
        UNSTARTED: -1;
        ENDED: 0;
        PLAYING: 1;
        PAUSED: 2;
        BUFFERING: 3;
        CUED: 5;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiPromise: Promise<void> | null = null;
let playerInstance: YTPlayerInstance | null = null;
let playerReadyPromise: Promise<YTPlayerInstance> | null = null;
let currentLoadedVideoId: string | null = null;
let endedCallback: (() => void) | null = null;
let shouldKeepPlaying = false;

export function setYouTubeEndedHandler(cb: () => void) {
  endedCallback = cb;
}

export function setYouTubeKeepPlaying(playing: boolean) {
  shouldKeepPlaying = playing;
}

function loadYouTubeIframeAPI(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.YT?.Player) return Promise.resolve();
  if (apiPromise) return apiPromise;

  apiPromise = new Promise<void>((resolve) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prev?.();
      resolve();
    };
    const existing = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
    if (!existing) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      document.head.appendChild(tag);
    }
  });

  return apiPromise;
}

export async function ensureYouTubePlayer(): Promise<YTPlayerInstance | null> {
  if (playerInstance) return playerInstance;
  if (playerReadyPromise) return playerReadyPromise;

  await loadYouTubeIframeAPI();
  const host = document.getElementById('sona-yt-player-host');
  if (!host || !window.YT?.Player) return null;

  playerReadyPromise = new Promise<YTPlayerInstance>((resolve) => {
    new window.YT!.Player('sona-yt-player-host', {
      height: '100%',
      width: '100%',
      playerVars: {
        autoplay: 0,
        controls: 1,
        modestbranding: 1,
        rel: 0,
        playsinline: 1,
        origin: window.location.origin,
      },
      events: {
        onReady: (event) => {
          playerInstance = event.target;
          resolve(event.target);
        },
        onStateChange: (event) => {
          if (event.data === 0) {
            endedCallback?.();
          } else if (event.data === 2 && shouldKeepPlaying && document.hidden) {
            // Browser attempted to auto-pause iframe when app was backgrounded: immediately resume
            try {
              event.target.playVideo();
            } catch {
              // Ignore
            }
          }
        },
      },
    });
  });

  return playerReadyPromise;
}

export async function playYouTubeVideo(videoId: string, startSec = 0, volume = 100) {
  shouldKeepPlaying = true;
  const player = await ensureYouTubePlayer();
  if (!player) return;
  try {
    player.setVolume(Math.max(0, Math.min(100, Math.round(volume))));
    if (currentLoadedVideoId !== videoId) {
      currentLoadedVideoId = videoId;
      // Stop previous video immediately so no stale audio or timestamp bleeds over
      player.stopVideo();
      player.loadVideoById(videoId, Math.max(0, startSec));
    } else {
      player.playVideo();
    }
  } catch {
    // Ignore transient iframe state errors
  }
}

export function pauseYouTubeVideo() {
  shouldKeepPlaying = false;
  try {
    playerInstance?.pauseVideo();
  } catch {
    // Ignore
  }
}

export function stopYouTubeVideo() {
  shouldKeepPlaying = false;
  currentLoadedVideoId = null;
  try {
    playerInstance?.stopVideo();
  } catch {
    // Ignore
  }
}

export function seekYouTubeVideo(seconds: number) {
  try {
    playerInstance?.seekTo(seconds, true);
  } catch {
    // Ignore
  }
}

export function setYouTubeVolume(volume0to100: number) {
  try {
    playerInstance?.setVolume(Math.max(0, Math.min(100, Math.round(volume0to100))));
  } catch {
    // Ignore
  }
}

export function getYouTubeTimeAndDuration(
  expectedVideoId?: string
): { time: number; duration: number } | null {
  if (!playerInstance) return null;
  try {
    if (expectedVideoId) {
      const loadedId = playerInstance.getVideoData?.()?.video_id;
      // Ignore stale timestamps/duration while iframe is still transitioning from previous video
      if (loadedId && loadedId !== expectedVideoId) {
        return null;
      }
      const state = playerInstance.getPlayerState?.();
      // Only report live time when actually playing, paused, or buffering the target video
      if (state === -1 || state === 5) {
        return null;
      }
    }
    const time = playerInstance.getCurrentTime();
    const duration = playerInstance.getDuration();
    if (Number.isFinite(time)) {
      return {
        time: Math.max(0, time),
        duration: Number.isFinite(duration) && duration > 0 ? Math.round(duration) : 0,
      };
    }
  } catch {
    // Ignore
  }
  return null;
}

export function resetYouTubeLoadedVideo() {
  currentLoadedVideoId = null;
}
