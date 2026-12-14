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

export function setYouTubeEndedHandler(cb: () => void) {
  endedCallback = cb;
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
          }
        },
      },
    });
  });

  return playerReadyPromise;
}

export async function playYouTubeVideo(videoId: string, startSec = 0, volume = 100) {
  const player = await ensureYouTubePlayer();
  if (!player) return;
  try {
    player.setVolume(Math.max(0, Math.min(100, Math.round(volume))));
    if (currentLoadedVideoId !== videoId) {
      currentLoadedVideoId = videoId;
      player.loadVideoById(videoId, startSec);
    } else {
      player.playVideo();
    }
  } catch {
    // Ignore transient iframe state errors
  }
}

export function pauseYouTubeVideo() {
  try {
    playerInstance?.pauseVideo();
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

export function getYouTubeTimeAndDuration(): { time: number; duration: number } | null {
  if (!playerInstance) return null;
  try {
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
