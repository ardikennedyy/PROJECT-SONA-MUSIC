import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { AudioLines, Check, Copy, Download, X } from 'lucide-react';
import { usePlayer } from '../context/PlayerContext';

type CardThemeId = 'album' | 'pitch' | 'crimson' | 'slate';

export const LyricsCardModal: React.FC = () => {
  const { currentTrack, dominantColor, setIsLyricsCardOpen, showToast } = usePlayer();

  const [selectedIndices, setSelectedIndices] = useState<number[]>(() =>
    currentTrack.lyrics.length >= 2 ? [0, 1] : [0]
  );
  const [theme, setTheme] = useState<CardThemeId>('album');

  const toggleLine = (idx: number) => {
    setSelectedIndices((prev) => {
      if (prev.includes(idx)) {
        if (prev.length === 1) return prev; // Keep at least 1 line
        return prev.filter((i) => i !== idx);
      }
      if (prev.length >= 4) {
        showToast('Maximum 4 lines per lyrics card');
        return prev;
      }
      return [...prev, idx].sort((a, b) => a - b);
    });
  };

  const selectedLines = selectedIndices
    .map((i) => currentTrack.lyrics[i]?.text)
    .filter((t): t is string => Boolean(t));

  const getThemeColors = (): { bgTop: string; bgBottom: string; accent: string } => {
    switch (theme) {
      case 'pitch':
        return { bgTop: '#181818', bgBottom: '#030303', accent: '#ffffff' };
      case 'crimson':
        return { bgTop: '#9a3412', bgBottom: '#1c0c06', accent: '#FF6B35' };
      case 'slate':
        return { bgTop: '#1e293b', bgBottom: '#090d16', accent: '#38bdf8' };
      default:
        return { bgTop: dominantColor, bgBottom: '#0a0a0a', accent: '#ffffff' };
    }
  };

  const colors = getThemeColors();

  const handleCopyQuote = () => {
    const quote = `"${selectedLines.join('\n')}"\n— ${currentTrack.title} • ${currentTrack.artist} (via sona)`;
    navigator.clipboard?.writeText(quote).catch(() => {});
    showToast('Lyrics quote copied to clipboard');
  };

  const handleDownloadPng = async () => {
    const W = 1080;
    const padX = 64;
    const padTop = 60;
    const padBottom = 56;
    const maxWidth = W - padX * 2;

    // Pre-measure wrapped lyrics so canvas height matches the preview card tightly!
    const measureCanvas = document.createElement('canvas');
    const mCtx = measureCanvas.getContext('2d');
    if (!mCtx) return;
    mCtx.font = '800 54px "Outfit", "Roboto", -apple-system, BlinkMacSystemFont, sans-serif';

    const wrappedParagraphs: string[][] = selectedLines.map((line) => {
      const words = line.split(' ');
      const rows: string[] = [];
      let current = '';
      for (const word of words) {
        const test = current ? `${current} ${word}` : word;
        if (mCtx.measureText(test).width > maxWidth && current) {
          rows.push(current);
          current = word;
        } else {
          current = test;
        }
      }
      if (current) rows.push(current);
      return rows;
    });

    const lineHeight = 72;
    const paragraphGap = 24;
    let lyricsHeight = 0;
    wrappedParagraphs.forEach((rows, idx) => {
      lyricsHeight += rows.length * lineHeight;
      if (idx < wrappedParagraphs.length - 1) lyricsHeight += paragraphGap;
    });

    const headerHeight = 112;
    const gapHeaderToLyrics = 64;
    const gapLyricsToDivider = 56;
    const footerHeight = 78;
    const H = Math.max(
      640,
      padTop + headerHeight + gapHeaderToLyrics + lyricsHeight + gapLyricsToDivider + footerHeight + padBottom
    );

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const drawRoundedRect = (x: number, y: number, w: number, h: number, r: number) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    };

    const truncateText = (text: string, maxW: number) => {
      if (ctx.measureText(text).width <= maxW) return text;
      let s = text;
      while (s.length > 0 && ctx.measureText(`${s}...`).width > maxW) {
        s = s.slice(0, -1);
      }
      return `${s}...`;
    };

    // Clip whole card to rounded 48px corners
    ctx.save();
    drawRoundedRect(0, 0, W, H, 48);
    ctx.clip();

    // Exact 160deg background gradient matching preview
    const grad = ctx.createLinearGradient(0, 0, W * 0.36, H);
    grad.addColorStop(0, colors.bgTop);
    grad.addColorStop(1, colors.bgBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Subtle outer border matching preview
    drawRoundedRect(2, 2, W - 4, H - 4, 46);
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Load & draw album cover at top-left (112x112 rounded 18px)
    const coverSize = 112;
    const coverX = padX;
    const coverY = padTop;

    const loadCoverImage = (url: string): Promise<HTMLImageElement | null> =>
      new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = url;
      });

    const coverImg = await loadCoverImage(currentTrack.coverUrl);

    ctx.save();
    drawRoundedRect(coverX, coverY, coverSize, coverSize, 18);
    ctx.clip();
    if (coverImg) {
      const isYt = currentTrack.coverUrl.includes('i.ytimg.com');
      const scale = Math.max(coverSize / coverImg.width, coverSize / coverImg.height) * (isYt ? 1.35 : 1);
      const dw = coverImg.width * scale;
      const dh = coverImg.height * scale;
      ctx.drawImage(
        coverImg,
        coverX + (coverSize - dw) / 2,
        coverY + (coverSize - dh) / 2,
        dw,
        dh
      );
    } else {
      ctx.fillStyle = '#242428';
      ctx.fillRect(coverX, coverY, coverSize, coverSize);
      ctx.fillStyle = '#FF6B35';
      ctx.beginPath();
      ctx.arc(coverX + coverSize / 2, coverY + coverSize / 2, 26, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Header: Title & Artist next to cover
    const textX = coverX + coverSize + 30;
    const textMaxW = W - textX - padX;
    ctx.textBaseline = 'alphabetic';

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 38px "Outfit", "Roboto", -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillText(truncateText(currentTrack.title, textMaxW), textX, coverY + 48);

    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '500 30px "Roboto", -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillText(truncateText(currentTrack.artist, textMaxW), textX, coverY + 94);

    // Selected Lyrics (exact bold white lines)
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 54px "Outfit", "Roboto", -apple-system, BlinkMacSystemFont, sans-serif';
    let y = padTop + headerHeight + gapHeaderToLyrics + 48;

    wrappedParagraphs.forEach((rows, pIdx) => {
      rows.forEach((row) => {
        ctx.fillText(row, padX, y);
        y += lineHeight;
      });
      if (pIdx < wrappedParagraphs.length - 1) {
        y += paragraphGap;
      }
    });

    // Horizontal divider line above footer
    const dividerY = H - padBottom - footerHeight;
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(padX, dividerY);
    ctx.lineTo(W - padX, dividerY);
    ctx.stroke();

    // Bottom Left: Orange sona icon with waveform bars + "sona"
    const footerCenterY = dividerY + footerHeight / 2 + 12;
    const iconRadius = 26;
    const iconCx = padX + iconRadius;
    const iconCy = footerCenterY;

    ctx.fillStyle = '#FF6B35';
    ctx.beginPath();
    ctx.arc(iconCx, iconCy, iconRadius, 0, Math.PI * 2);
    ctx.fill();

    // Draw 5 crisp white audio waveform bars inside the orange circle
    const barHeights = [10, 22, 14, 26, 12];
    ctx.fillStyle = '#ffffff';
    barHeights.forEach((bh, i) => {
      const bx = iconCx - 14 + i * 6.5;
      const by = iconCy - bh / 2;
      drawRoundedRect(bx, by, 3.2, bh, 1.6);
      ctx.fill();
    });

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 34px "Outfit", "Roboto", -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillText('sona', iconCx + iconRadius + 16, footerCenterY + 12);

    // Bottom Right: "LYRICS QUOTE"
    ctx.fillStyle = 'rgba(255,255,255,0.62)';
    ctx.font = '600 24px "Roboto", -apple-system, BlinkMacSystemFont, sans-serif';
    const label = 'LYRICS QUOTE';
    const labelW = ctx.measureText(label).width;
    ctx.fillText(label, W - padX - labelW, footerCenterY + 9);

    ctx.restore();

    const link = document.createElement('a');
    const safeName = currentTrack.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    link.download = `sona-lyrics-${safeName}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    showToast('Kartu Lirik PNG berhasil diunduh!');
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={() => setIsLyricsCardOpen(false)}
      className="fixed inset-0 z-[70] bg-black/70 backdrop-blur-md flex items-end justify-center p-2.5"
    >
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 340, damping: 34 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[90vh] overflow-y-auto no-scrollbar rounded-[32px] bg-[#121218]/85 backdrop-blur-2xl border border-white/[0.16] p-4 pb-[calc(18px+env(safe-area-inset-bottom,0px))] text-white shadow-[0_24px_64px_rgba(0,0,0,0.82),inset_0_1px_0_rgba(255,255,255,0.18)] space-y-3.5"
      >
        <div className="w-10 h-1 rounded-full bg-white/25 mx-auto" />

        {/* Floating iOS Dock Header Pill */}
        <div className="h-[54px] px-2 pl-4 rounded-full bg-[#1a1a22]/80 backdrop-blur-2xl border border-white/[0.16] shadow-[0_8px_24px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.16)] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="font-display text-[16px] font-bold text-white leading-tight truncate">
              Share Lyrics Card
            </h2>
            <p className="text-[11px] text-white/55 truncate">Pilih hingga 4 baris lirik</p>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={() => setIsLyricsCardOpen(false)}
            className="w-9 h-9 rounded-full bg-white/[0.08] hover:bg-white/[0.15] border border-white/[0.14] text-white/80 hover:text-white flex items-center justify-center active:scale-90 transition-all shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live Card Preview */}
        <div
          style={{
            background: `linear-gradient(160deg, ${colors.bgTop} 0%, ${colors.bgBottom} 100%)`,
          }}
          className="rounded-[24px] p-5 border border-white/20 shadow-[0_14px_34px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.18)] space-y-5"
        >
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl overflow-hidden shrink-0 shadow ring-1 ring-white/15 bg-[#1C1C1E]">
              <img
                src={currentTrack.coverUrl}
                alt={currentTrack.title}
                className={`w-full h-full object-cover ${
                  currentTrack.coverUrl.includes('i.ytimg.com') ? 'scale-[1.35]' : ''
                }`}
              />
            </div>
            <div className="min-w-0">
              <p className="font-display text-[14px] font-bold text-white truncate">
                {currentTrack.title}
              </p>
              <p className="text-[12px] text-white/75 truncate">{currentTrack.artist}</p>
            </div>
          </div>

          <div className="space-y-2 py-2">
            {selectedLines.map((line, i) => (
              <p key={i} className="font-display text-[20px] font-extrabold text-white leading-snug">
                {line}
              </p>
            ))}
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-white/10">
            <div className="flex items-center gap-1.5">
              <span className="w-5 h-5 rounded-full bg-[#FF6B35] flex items-center justify-center">
                <AudioLines className="w-3 h-3 text-white" />
              </span>
              <span className="font-display text-[13px] font-extrabold text-white tracking-tight">
                sona
              </span>
            </div>
            <span className="text-[10px] uppercase tracking-widest text-white/60 font-semibold">
              Lyrics Quote
            </span>
          </div>
        </div>

        {/* Theme Swatches inside iOS Dock Capsule */}
        <div className="p-1.5 pl-3 rounded-full bg-[#1a1a22]/75 backdrop-blur-2xl border border-white/[0.14] shadow-[0_8px_20px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.12)] flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-white/60 shrink-0">Style</span>
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            {(
              [
                { id: 'album', label: 'Album', color: dominantColor },
                { id: 'pitch', label: 'Dark', color: '#181818' },
                { id: 'crimson', label: 'Sunset', color: '#9a3412' },
                { id: 'slate', label: 'Slate', color: '#1e293b' },
              ] as { id: CardThemeId; label: string; color: string }[]
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTheme(t.id)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] font-semibold border transition-all shrink-0 active:scale-95 ${
                  theme === t.id
                    ? 'border-white/30 bg-white/[0.18] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'
                    : 'border-transparent bg-transparent text-white/60 hover:text-white'
                }`}
              >
                <span
                  style={{ backgroundColor: t.color }}
                  className="w-3 h-3 rounded-full border border-white/35"
                />
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Line Picker inside Translucent iOS Glass Card */}
        <div className="space-y-1.5 max-h-40 overflow-y-auto no-scrollbar rounded-[24px] bg-[#1a1a22]/70 backdrop-blur-2xl p-2.5 border border-white/[0.14] shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]">
          {currentTrack.lyrics.map((line, idx) => {
            const isSelected = selectedIndices.includes(idx);
            return (
              <button
                key={`${line.time}-${idx}`}
                type="button"
                onClick={() => toggleLine(idx)}
                className={`w-full flex items-center justify-between gap-2 px-3.5 py-2 rounded-full text-left text-[13px] transition-all ${
                  isSelected
                    ? 'bg-white text-[#08080b] font-bold shadow-[0_4px_12px_rgba(255,255,255,0.2)]'
                    : 'text-white/75 hover:bg-white/[0.08] hover:text-white'
                }`}
              >
                <span className="truncate">{line.text}</span>
                {isSelected && <Check className="w-4 h-4 shrink-0 text-[#FF6B35]" />}
              </button>
            );
          })}
        </div>

        {/* Unified Floating iOS Dock Action Bar */}
        <div className="p-1.5 rounded-full bg-[#1a1a22]/80 backdrop-blur-2xl border border-white/[0.16] shadow-[0_10px_28px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.14)] grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={handleCopyQuote}
            className="flex items-center justify-center gap-2 py-2.5 rounded-full bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.12] text-[13px] font-semibold text-white active:scale-95 transition-all"
          >
            <Copy className="w-4 h-4" />
            Copy quote
          </button>
          <button
            type="button"
            onClick={handleDownloadPng}
            className="flex items-center justify-center gap-2 py-2.5 rounded-full bg-gradient-to-r from-[#FF6B35] to-[#e5521d] border border-white/25 text-white text-[13px] font-bold shadow-[0_6px_18px_rgba(255,107,53,0.45),inset_0_1px_0_rgba(255,255,255,0.28)] active:scale-95 transition-all"
          >
            <Download className="w-4 h-4" />
            Download PNG
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};
