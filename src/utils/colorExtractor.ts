const colorCache = new Map<string, string>();

/**
 * Attempts real-time dominant color extraction from an image URL using an offscreen Canvas.
 * Gracefully falls back to the curated fallbackHex if CORS blocks pixel reads.
 */
export function extractDominantColor(imageUrl: string, fallbackHex: string): Promise<string> {
  if (!imageUrl) return Promise.resolve(fallbackHex);
  const cached = colorCache.get(imageUrl);
  if (cached) return Promise.resolve(cached);

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(fallbackHex);
          return;
        }
        canvas.width = 24;
        canvas.height = 24;
        ctx.drawImage(img, 0, 0, 24, 24);
        const data = ctx.getImageData(0, 0, 24, 24).data;

        let r = 0;
        let g = 0;
        let b = 0;
        let count = 0;

        for (let i = 0; i < data.length; i += 4) {
          const pr = data[i];
          const pg = data[i + 1];
          const pb = data[i + 2];
          // Skip near-black or near-white pixels for richer chromatic extraction
          const brightness = (pr + pg + pb) / 3;
          if (brightness > 22 && brightness < 235) {
            r += pr;
            g += pg;
            b += pb;
            count++;
          }
        }

        if (count === 0) {
          colorCache.set(imageUrl, fallbackHex);
          resolve(fallbackHex);
          return;
        }

        // Slightly deepen for dark-mode Sonic Charcoal harmony
        const avgR = Math.round((r / count) * 0.72);
        const avgG = Math.round((g / count) * 0.72);
        const avgB = Math.round((b / count) * 0.72);

        const hex = `#${[avgR, avgG, avgB]
          .map((c) => Math.max(0, Math.min(255, c)).toString(16).padStart(2, '0'))
          .join('')}`;
        colorCache.set(imageUrl, hex);
        resolve(hex);
      } catch {
        colorCache.set(imageUrl, fallbackHex);
        resolve(fallbackHex);
      }
    };
    img.onerror = () => {
      colorCache.set(imageUrl, fallbackHex);
      resolve(fallbackHex);
    };
    img.src = imageUrl;
  });
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
