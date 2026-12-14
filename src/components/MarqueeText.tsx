import React, { useEffect, useRef, useState } from 'react';

interface MarqueeTextProps {
  text: string;
  className?: string;
}

export const MarqueeText: React.FC<MarqueeTextProps> = ({ text, className = '' }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const [overflowPx, setOverflowPx] = useState(0);

  useEffect(() => {
    const measure = () => {
      if (!containerRef.current || !textRef.current) return;
      const diff = textRef.current.scrollWidth - containerRef.current.clientWidth;
      setOverflowPx(diff > 4 ? diff + 16 : 0);
    };

    measure();
    const observer = new ResizeObserver(measure);
    if (containerRef.current) observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [text]);

  const isOverflowing = overflowPx > 0;
  const duration = Math.max(6, Math.min(16, overflowPx / 18 + 5));

  return (
    <div
      ref={containerRef}
      className="relative overflow-hidden whitespace-nowrap w-full"
      style={
        isOverflowing
          ? {
              WebkitMaskImage:
                'linear-gradient(to right, transparent 0%, black 6%, black 92%, transparent 100%)',
              maskImage:
                'linear-gradient(to right, transparent 0%, black 6%, black 92%, transparent 100%)',
            }
          : undefined
      }
    >
      <span
        ref={textRef}
        className={`inline-block ${isOverflowing ? 'animate-marquee pl-1' : ''} ${className}`}
        style={
          isOverflowing
            ? ({
                '--marquee-offset': `-${overflowPx}px`,
                '--marquee-duration': `${duration}s`,
              } as React.CSSProperties)
            : undefined
        }
      >
        {text}
      </span>
    </div>
  );
};
