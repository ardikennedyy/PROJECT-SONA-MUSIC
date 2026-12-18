// Android / iOS Lock Screen & Notification Media Player Controller (Media Session API + Native Android MediaStyle Capsule Bridge)
// Ensures clean square cover art (zero YouTube black bars), neat title/artist text,
// live seekable progress bar, and native Android Media Capsule / Dynamic Island support.

declare global {
  interface Window {
    SonaNativeMedia?: {
      updateTrack: (
        title: string,
        artist: string,
        coverUrl: string,
        durationMs: number,
        positionMs: number,
        isPlaying: boolean
      ) => void;
    };
    __sonaNativeAction?: (action: string, seekMs: number) => void;
  }
}

export function pushNativeAndroidMediaCapsule(
  rawTitle: string,
  rawArtist: string,
  coverUrl: string,
  durationSec: number,
  positionSec: number,
  isPlaying: boolean
) {
  if (typeof window === 'undefined' || !window.SonaNativeMedia) return;
  try {
    const { title, artist } = cleanLockScreenMetadata(rawTitle, rawArtist);
    window.SonaNativeMedia.updateTrack(
      title,
      artist,
      coverUrl || '',
      Math.max(0, Math.round((durationSec || 0) * 1000)),
      Math.max(0, Math.round((positionSec || 0) * 1000)),
      Boolean(isPlaying)
    );
  } catch {
    // Ignore bridge errors outside native APK
  }
}

let silentAudioEl: HTMLAudioElement | null = null;
let silentBlobUrl: string | null = null;

/**
 * Generates a tiny 2-second silent 16-bit PCM WAV Blob URL in memory.
 * Keeps Android's top-level MediaSession active so the Lock Screen Media Widget
 * stays pinned to "sona" with our icon, cover art, progress bar & controls.
 */
function getSilentWavUrl(): string {
  if (silentBlobUrl) return silentBlobUrl;

  const sampleRate = 8000;
  const numSamples = sampleRate * 2; // 2 seconds of silence
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, numSamples * 2, true);

  const blob = new Blob([buffer], { type: 'audio/wav' });
  silentBlobUrl = URL.createObjectURL(blob);
  return silentBlobUrl;
}

export function syncLockScreenAudioAnchor(shouldAnchor: boolean) {
  if (typeof window === 'undefined') return;
  try {
    if (!silentAudioEl) {
      silentAudioEl = new Audio(getSilentWavUrl());
      silentAudioEl.loop = true;
      silentAudioEl.volume = 0.001; // Effectively silent, keeps OS MediaSession claimed
      silentAudioEl.setAttribute('playsinline', 'true');
    }
    if (shouldAnchor) {
      if (silentAudioEl.paused) {
        silentAudioEl.play().catch(() => {});
      }
    } else if (!silentAudioEl.paused) {
      silentAudioEl.pause();
    }
  } catch {
    // Ignore autoplay / environment restrictions
  }
}

/**
 * Strips YouTube title noise like "(Official Music Video)", "[HD]", "| Lirik"
 * so the Android Lock Screen Media Card looks ultra-clean and tidy.
 */
export function cleanLockScreenMetadata(
  rawTitle: string,
  rawArtist: string
): { title: string; artist: string } {
  const cleanStr = (s: string) =>
    s
      .replace(/\[[^\]]*\]/g, ' ')
      .replace(
        /\((?:official|music|lyric|lyrics|lirik|audio|video|hd|4k|mv|m\/v|visualizer|live)[^)]*\)/gi,
        ' '
      )
      .replace(/\b(?:official\s+(?:music\s+)?(?:video|audio|lyric\s+video|mv))\b/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  let title = cleanStr(rawTitle) || rawTitle;
  let artist = cleanStr(rawArtist)
    .replace(/\s*-\s*Topic$/i, '')
    .replace(/VEVO$/i, '')
    .trim();

  // If title is "Artist - Song", split cleanly for the lock screen card
  const dashSplit = title.split(/\s+[-–—]\s+/);
  if (dashSplit.length >= 2) {
    const left = dashSplit[0].trim();
    const right = dashSplit.slice(1).join(' - ').trim();
    if (right.length >= 2) {
      if (!artist || /sony music|universal|warner|vevo|official|88rising|topic|youtube/i.test(artist)) {
        artist = left;
      }
      title = right;
    }
  }

  return {
    title: title || 'sona Music',
    artist: artist || 'sona',
  };
}

const croppedArtworkCache = new Map<string, string>();

/**
 * Crops 16:9 YouTube thumbnails into a crisp 512x512 square image (zero black bars)
 * for Android Lock Screen & Notification artwork. Falls back cleanly to original URL.
 */
export async function buildCleanLockScreenArtwork(coverUrl: string): Promise<MediaImage[]> {
  if (!coverUrl) {
    return [{ src: '/icon.svg', sizes: '512x512', type: 'image/svg+xml' }];
  }

  const isYt = coverUrl.includes('i.ytimg.com');
  if (!isYt) {
    return [
      { src: coverUrl, sizes: '192x192', type: 'image/jpeg' },
      { src: coverUrl, sizes: '512x512', type: 'image/jpeg' },
    ];
  }

  const cached = croppedArtworkCache.get(coverUrl);
  if (cached) {
    return [
      { src: cached, sizes: '256x256', type: 'image/jpeg' },
      { src: cached, sizes: '512x512', type: 'image/jpeg' },
    ];
  }

  try {
    const dataUrl = await new Promise<string | null>((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const size = 512;
          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          if (!ctx) return resolve(null);

          // Scale 1.35x center-crop eliminates YouTube 4:3/16:9 black letterbox bars
          const scale = Math.max(size / img.width, size / img.height) * 1.35;
          const dw = img.width * scale;
          const dh = img.height * scale;
          ctx.drawImage(img, (size - dw) / 2, (size - dh) / 2, dw, dh);
          resolve(canvas.toDataURL('image/jpeg', 0.9));
        } catch {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = coverUrl;
    });

    if (dataUrl) {
      croppedArtworkCache.set(coverUrl, dataUrl);
      return [
        { src: dataUrl, sizes: '256x256', type: 'image/jpeg' },
        { src: dataUrl, sizes: '512x512', type: 'image/jpeg' },
      ];
    }
  } catch {
    // Fallback to raw URL
  }

  return [
    { src: coverUrl, sizes: '256x256', type: 'image/jpeg' },
    { src: coverUrl, sizes: '512x512', type: 'image/jpeg' },
  ];
}
