import { useCallback, useEffect, useRef } from 'react';
import { EQ_FREQUENCIES } from '../data/mockData';
import { AmbientMixerState, AudioEffectsState, Track } from '../types/music';
import {
  getYouTubeTimeAndDuration,
  pauseYouTubeVideo,
  playYouTubeVideo,
  seekYouTubeVideo,
  setYouTubeEndedHandler,
  setYouTubeKeepPlaying,
  setYouTubeVolume,
  stopYouTubeVideo,
} from '../utils/youtubePlayer';

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

interface UseAudioEngineOptions {
  track: Track;
  isPlaying: boolean;
  effects: AudioEffectsState;
  ambient: AmbientMixerState;
  sleepFadeMultiplier: number; // 1.0 normally, ramps down to 0 during sleep timer fade-out
  onTimeUpdate: (time: number) => void;
  onDurationChange?: (duration: number) => void;
  onTrackEnded: () => void;
}

export function useAudioEngine({
  track,
  isPlaying,
  effects,
  ambient,
  sleepFadeMultiplier,
  onTimeUpdate,
  onDurationChange,
  onTrackEnded,
}: UseAudioEngineOptions) {
  const ctxRef = useRef<AudioContext | null>(null);
  const filtersRef = useRef<BiquadFilterNode[]>([]);
  const compressorRef = useRef<DynamicsCompressorNode | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const synthBusRef = useRef<GainNode | null>(null);

  // Real HTMLAudioElement for uploaded local MP3/WAV/FLAC files (routed through Web Audio EQ)
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const mediaSourceRef = useRef<MediaElementAudioSourceNode | null>(null);
  // Dedicated HTMLAudioElement for external HTTPS previews (avoids third-party CDN CORS blocks)
  const onlineAudioRef = useRef<HTMLAudioElement | null>(null);

  // Ambient Soundscapes nodes
  const rainGainRef = useRef<GainNode | null>(null);
  const vinylGainRef = useRef<GainNode | null>(null);
  const windGainRef = useRef<GainNode | null>(null);
  const ambientInitializedRef = useRef(false);

  const isPlayingRef = useRef(isPlaying);
  const trackRef = useRef(track);
  const effectsRef = useRef(effects);
  const ambientRef = useRef(ambient);
  const sleepFadeRef = useRef(sleepFadeMultiplier);

  const currentTimeRef = useRef(0);
  const lastTrackIdRef = useRef<string>(track.id);
  const lastFrameRef = useRef<number | null>(null);
  const stepTimerRef = useRef<number | null>(null);
  const stepCountRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const onTimeUpdateRef = useRef(onTimeUpdate);
  const onDurationChangeRef = useRef(onDurationChange);
  const onTrackEndedRef = useRef(onTrackEnded);

  isPlayingRef.current = isPlaying;
  trackRef.current = track;
  effectsRef.current = effects;
  ambientRef.current = ambient;
  sleepFadeRef.current = sleepFadeMultiplier;
  onTimeUpdateRef.current = onTimeUpdate;
  onDurationChangeRef.current = onDurationChange;
  onTrackEndedRef.current = onTrackEnded;

  useEffect(() => {
    setYouTubeEndedHandler(() => onTrackEndedRef.current());
  }, []);

  // Keep background playback alive when user exits/minimizes app or locks screen
  useEffect(() => {
    const resumeActiveAudio = () => {
      if (!isPlayingRef.current) return;
      if (ctxRef.current?.state === 'suspended') {
        ctxRef.current.resume().catch(() => {});
      }
      if (trackRef.current.audioUrl && trackRef.current.isOnline && onlineAudioRef.current) {
        if (onlineAudioRef.current.paused) {
          onlineAudioRef.current.play().catch(() => {});
        }
      } else if (trackRef.current.audioUrl && audioElRef.current) {
        if (audioElRef.current.paused) {
          audioElRef.current.play().catch(() => {});
        }
      } else if (trackRef.current.youtubeVideoId) {
        setYouTubeKeepPlaying(true);
        playYouTubeVideo(
          trackRef.current.youtubeVideoId,
          currentTimeRef.current,
          sleepFadeRef.current * 100
        );
      }
    };

    const handleVisibility = () => {
      if (!isPlayingRef.current) return;
      resumeActiveAudio();
      // Mobile browsers often pause media 150-500ms AFTER visibilitychange fires — retry twice
      window.setTimeout(resumeActiveAudio, 220);
      window.setTimeout(resumeActiveAudio, 650);
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handleVisibility);
    };
  }, []);

  const initAmbientGraph = useCallback((ctx: AudioContext, destination: AudioNode) => {
    if (ambientInitializedRef.current) return;
    ambientInitializedRef.current = true;

    const bufferSize = ctx.sampleRate * 3;

    // 1. Rain (Filtered Pink-ish Noise)
    const rainBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const rainData = rainBuffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      rainData[i] = (b0 + b1 + b2 + white * 0.02) * 1.4;
    }
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = rainBuffer;
    rainSrc.loop = true;

    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 1200;
    rainFilter.Q.value = 0.55;

    const rainGain = ctx.createGain();
    rainGain.gain.value = ambientRef.current.rain * 0.35;
    rainGainRef.current = rainGain;

    rainSrc.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainGain.connect(destination);
    rainSrc.start();

    // 2. Vinyl Crackle (Soft hiss + subtle stochastic crackle pops)
    const vinylBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const vinylData = vinylBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const hiss = (Math.random() * 2 - 1) * 0.035;
      const crackle = Math.random() > 0.9993 ? (Math.random() * 2 - 1) * 0.75 : 0;
      vinylData[i] = hiss + crackle;
    }
    const vinylSrc = ctx.createBufferSource();
    vinylSrc.buffer = vinylBuffer;
    vinylSrc.loop = true;

    const vinylFilter = ctx.createBiquadFilter();
    vinylFilter.type = 'highpass';
    vinylFilter.frequency.value = 1800;

    const vinylGain = ctx.createGain();
    vinylGain.gain.value = ambientRef.current.vinyl * 0.38;
    vinylGainRef.current = vinylGain;

    vinylSrc.connect(vinylFilter);
    vinylFilter.connect(vinylGain);
    vinylGain.connect(destination);
    vinylSrc.start();

    // 3. Soft Night Wind / Warm Ambient Breeze (Deep Brownian Noise)
    const windBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const windData = windBuffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.02 * white) / 1.02;
      windData[i] = lastOut * 3.2;
    }
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = windBuffer;
    windSrc.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.frequency.value = 340;

    const windGain = ctx.createGain();
    windGain.gain.value = ambientRef.current.wind * 0.42;
    windGainRef.current = windGain;

    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(destination);
    windSrc.start();
  }, []);

  const ensureAudioGraph = useCallback(() => {
    if (ctxRef.current) {
      if (ctxRef.current.state === 'suspended') {
        ctxRef.current.resume().catch(() => {});
      }
      return ctxRef.current;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    ctxRef.current = ctx;

    const synthBus = ctx.createGain();
    synthBus.gain.value = 0.55;
    synthBusRef.current = synthBus;

    // 5-band Equalizer chain
    const filters = EQ_FREQUENCIES.map((band, idx) => {
      const filter = ctx.createBiquadFilter();
      if (idx === 0) filter.type = 'lowshelf';
      else if (idx === EQ_FREQUENCIES.length - 1) filter.type = 'highshelf';
      else {
        filter.type = 'peaking';
        filter.Q.value = 1.2;
      }
      filter.frequency.value = band.freq;
      filter.gain.value = effectsRef.current.eqBands[idx];
      return filter;
    });
    filtersRef.current = filters;

    // Dynamics Compressor for Audio Normalization
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = effectsRef.current.audioNormalization ? -18 : -4;
    compressor.knee.value = 18;
    compressor.ratio.value = effectsRef.current.audioNormalization ? 6 : 1.5;
    compressor.attack.value = 0.008;
    compressor.release.value = 0.2;
    compressorRef.current = compressor;

    const masterGain = ctx.createGain();
    masterGain.gain.value =
      (effectsRef.current.audioNormalization ? 0.85 : 0.72) * sleepFadeRef.current;
    masterGainRef.current = masterGain;

    // Connect: synthBus -> EQ[0..4] -> compressor -> masterGain -> destination
    let node: AudioNode = synthBus;
    for (const f of filters) {
      node.connect(f);
      node = f;
    }
    node.connect(compressor);
    compressor.connect(masterGain);
    masterGain.connect(ctx.destination);

    // Connect HTMLAudioElement for local MP3/WAV/FLAC playback through the exact same EQ chain!
    if (!audioElRef.current) {
      const el = new Audio();
      el.crossOrigin = 'anonymous';
      el.preload = 'auto';
      el.onended = () => {
        onTrackEndedRef.current();
      };
      audioElRef.current = el;
    }
    if (!mediaSourceRef.current && audioElRef.current) {
      const mediaSrc = ctx.createMediaElementSource(audioElRef.current);
      mediaSrc.connect(filters[0]);
      mediaSourceRef.current = mediaSrc;
    }

    // Initialize Ambient Soundscapes (connected to masterGain so Sleep Timer fades them too!)
    initAmbientGraph(ctx, masterGain);

    return ctx;
  }, [initAmbientGraph]);

  // Update EQ, Normalization, and Sleep Timer Fade live
  useEffect(() => {
    const ctx = ctxRef.current;
    if (!ctx) return;
    const now = ctx.currentTime;
    filtersRef.current.forEach((filter, idx) => {
      filter.gain.setTargetAtTime(effects.eqBands[idx], now, 0.04);
    });
    if (compressorRef.current && masterGainRef.current) {
      compressorRef.current.threshold.setTargetAtTime(
        effects.audioNormalization ? -18 : -4,
        now,
        0.05
      );
      compressorRef.current.ratio.setTargetAtTime(
        effects.audioNormalization ? 6 : 1.5,
        now,
        0.05
      );
      const baseGain = effects.audioNormalization ? 0.85 : 0.72;
      masterGainRef.current.gain.setTargetAtTime(baseGain * sleepFadeMultiplier, now, 0.08);
    }
    if (onlineAudioRef.current) {
      onlineAudioRef.current.volume = Math.max(0, Math.min(1, sleepFadeMultiplier));
    }
  }, [effects.eqBands, effects.audioNormalization, sleepFadeMultiplier]);

  // Update Ambient Soundscape Volumes live (even if music is paused, turning up an ambient slider starts audio!)
  useEffect(() => {
    const hasAmbient = ambient.rain > 0 || ambient.vinyl > 0 || ambient.wind > 0;
    if (hasAmbient && !ctxRef.current) {
      ensureAudioGraph();
    }
    const ctx = ctxRef.current;
    if (!ctx) return;
    const now = ctx.currentTime;
    if (rainGainRef.current) {
      rainGainRef.current.gain.setTargetAtTime(ambient.rain * 0.35, now, 0.08);
    }
    if (vinylGainRef.current) {
      vinylGainRef.current.gain.setTargetAtTime(ambient.vinyl * 0.38, now, 0.08);
    }
    if (windGainRef.current) {
      windGainRef.current.gain.setTargetAtTime(ambient.wind * 0.42, now, 0.08);
    }
  }, [ambient.rain, ambient.vinyl, ambient.wind, ensureAudioGraph]);

  // Synthesized step trigger for built-in demo tracks
  const triggerStep = useCallback(() => {
    if (!isPlayingRef.current || trackRef.current.audioUrl) return;
    const ctx = ctxRef.current;
    const bus = synthBusRef.current;
    if (!ctx || !bus || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const { synth } = trackRef.current;
    const step = stepCountRef.current;
    stepCountRef.current += 1;

    const stepDur = 60 / synth.bpm / 2;
    const barIndex = Math.floor(step / 8) % synth.chordProgression.length;
    const stepInBar = step % 8;
    const chord = synth.chordProgression[barIndex];

    if (stepInBar === 0) {
      chord.forEach((semi, idx) => {
        const osc = ctx.createOscillator();
        const lp = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = synth.mood === 'ambient' || synth.mood === 'lofi' ? 'sine' : 'triangle';
        osc.frequency.value = midiToFreq(synth.rootMidi + semi);
        osc.detune.value = (idx - 1.5) * 4;

        lp.type = 'lowpass';
        lp.frequency.value = synth.mood === 'lofi' ? 900 : 1800;

        const padLen = stepDur * 7.8;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.065, now + 0.14);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + padLen);

        osc.connect(lp);
        lp.connect(gain);
        gain.connect(bus);
        osc.start(now);
        osc.stop(now + padLen + 0.05);
      });
    }

    const bassSteps = synth.mood === 'ambient' ? [0] : [0, 3, 4, 6];
    if (bassSteps.includes(stepInBar)) {
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = synth.bassWaveform;
      osc.frequency.value = midiToFreq(synth.rootMidi + chord[0] - 12);

      lp.type = 'lowpass';
      lp.frequency.value = 380;

      const bassLen = stepDur * 1.4;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.18, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + bassLen);

      osc.connect(lp);
      lp.connect(gain);
      gain.connect(bus);
      osc.start(now);
      osc.stop(now + bassLen + 0.04);
    }

    const arpActive =
      synth.mood === 'ambient'
        ? stepInBar % 4 === 0
        : synth.mood === 'lofi'
          ? [0, 2, 5, 7].includes(stepInBar)
          : stepInBar % 2 === 0 || stepInBar === 5;

    if (arpActive) {
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      const noteOffset = chord[(step + barIndex) % chord.length];
      const octaveBoost = stepInBar >= 4 ? 12 : 0;
      osc.type = synth.waveform;
      osc.frequency.value = midiToFreq(synth.rootMidi + noteOffset + octaveBoost);

      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(synth.mood === 'lofi' ? 1400 : 2800, now);
      lp.frequency.exponentialRampToValueAtTime(520, now + stepDur * 1.2);

      const pluckLen = stepDur * 1.35;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.075, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + pluckLen);

      osc.connect(lp);
      lp.connect(gain);
      gain.connect(bus);
      osc.start(now);
      osc.stop(now + pluckLen + 0.04);
    }

    if (synth.mood !== 'ambient' && (stepInBar === 0 || stepInBar === 4)) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(125, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.11);
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(now);
      osc.stop(now + 0.2);
    }
  }, []);

  // Playback controller for BOTH real uploaded audio files & synthesized tracks
  useEffect(() => {
    if (stepTimerRef.current !== null) {
      window.clearInterval(stepTimerRef.current);
      stepTimerRef.current = null;
    }
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    const isNewTrack = lastTrackIdRef.current !== track.id;
    if (isNewTrack) {
      lastTrackIdRef.current = track.id;
      currentTimeRef.current = 0;
      stepCountRef.current = 0;
      onTimeUpdateRef.current(0);
    }

    // 0. Handle Official YouTube Music Full-Length Track via YouTube IFrame API
    if (track.youtubeVideoId) {
      audioElRef.current?.pause();
      onlineAudioRef.current?.pause();
      setYouTubeVolume(sleepFadeRef.current * 100);

      const expectedVideoId = track.youtubeVideoId;
      if (isPlaying) {
        playYouTubeVideo(
          expectedVideoId,
          isNewTrack ? 0 : currentTimeRef.current,
          sleepFadeRef.current * 100
        );
        const pollId = window.setInterval(() => {
          if (!isPlayingRef.current || trackRef.current.youtubeVideoId !== expectedVideoId) return;
          const info = getYouTubeTimeAndDuration(expectedVideoId);
          if (info) {
            currentTimeRef.current = info.time;
            onTimeUpdateRef.current(info.time);
            if (info.duration > 0) {
              onDurationChangeRef.current?.(info.duration);
            }
          }
        }, 200);

        return () => {
          window.clearInterval(pollId);
        };
      } else {
        if (isNewTrack) {
          stopYouTubeVideo();
        } else {
          pauseYouTubeVideo();
        }
        return;
      }
    }

    // Fully stop YouTube player when switching to Audius / local track
    stopYouTubeVideo();

    // 1. Handle online catalog HTTPS full-length stream (Audius)
    if (track.audioUrl && track.isOnline) {
      audioElRef.current?.pause();
      if (!onlineAudioRef.current) {
        const el = new Audio();
        el.preload = 'auto';
        el.onended = () => onTrackEndedRef.current();
        onlineAudioRef.current = el;
      }
      const el = onlineAudioRef.current;
      el.volume = Math.max(0, Math.min(1, sleepFadeRef.current));

      if (isPlaying) {
        if (el.src !== track.audioUrl) {
          el.src = track.audioUrl;
          el.currentTime = currentTimeRef.current;
        }
        el.play().catch(() => {});

        const tickOnline = () => {
          if (!isPlayingRef.current || !onlineAudioRef.current) return;
          currentTimeRef.current = onlineAudioRef.current.currentTime;
          onTimeUpdateRef.current(onlineAudioRef.current.currentTime);
          rafRef.current = requestAnimationFrame(tickOnline);
        };
        rafRef.current = requestAnimationFrame(tickOnline);
      } else {
        el.pause();
      }

      return () => {
        if (rafRef.current !== null) {
          cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }
      };
    }

    // Pause online audio if switching away
    onlineAudioRef.current?.pause();

    // 2. Handle real local audio file (routed through 5-Band EQ!)
    if (track.audioUrl) {
      if (isPlaying) {
        ensureAudioGraph();
        const el = audioElRef.current;
        if (el) {
          if (el.src !== track.audioUrl) {
            el.src = track.audioUrl;
            el.currentTime = currentTimeRef.current;
          }
          el.play().catch(() => {});
        }

        const tickLocal = () => {
          if (!isPlayingRef.current || !audioElRef.current) return;
          currentTimeRef.current = audioElRef.current.currentTime;
          onTimeUpdateRef.current(audioElRef.current.currentTime);
          rafRef.current = requestAnimationFrame(tickLocal);
        };
        rafRef.current = requestAnimationFrame(tickLocal);
      } else {
        audioElRef.current?.pause();
      }

      return () => {
        if (rafRef.current !== null) {
          cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }
      };
    }

    // Switching away from a local audio file -> pause HTMLAudioElement
    audioElRef.current?.pause();

    if (!isPlaying) {
      lastFrameRef.current = null;
      return;
    }

    const ctx = ensureAudioGraph();

    if (synthBusRef.current && effectsRef.current.crossfadeEnabled && currentTimeRef.current < 1) {
      const fadeIn = Math.min(effectsRef.current.crossfadeDuration * 0.4, 2.5);
      synthBusRef.current.gain.cancelScheduledValues(ctx.currentTime);
      synthBusRef.current.gain.setValueAtTime(0.05, ctx.currentTime);
      synthBusRef.current.gain.linearRampToValueAtTime(
        0.55,
        ctx.currentTime + Math.max(0.2, fadeIn)
      );
    } else if (synthBusRef.current) {
      synthBusRef.current.gain.setTargetAtTime(0.55, ctx.currentTime, 0.05);
    }

    const stepMs = (60 / track.synth.bpm / 2) * 1000;
    triggerStep();
    stepTimerRef.current = window.setInterval(triggerStep, stepMs);

    lastFrameRef.current = performance.now();
    const tick = (nowMs: number) => {
      if (!isPlayingRef.current) return;
      const dt = lastFrameRef.current ? (nowMs - lastFrameRef.current) / 1000 : 0;
      lastFrameRef.current = nowMs;

      const nextTime = currentTimeRef.current + dt;
      const dur = trackRef.current.duration;

      if (
        effectsRef.current.crossfadeEnabled &&
        effectsRef.current.crossfadeDuration > 0 &&
        synthBusRef.current &&
        ctxRef.current
      ) {
        const remaining = dur - nextTime;
        if (remaining <= effectsRef.current.crossfadeDuration && remaining > 0) {
          const ratio = Math.max(0.05, remaining / effectsRef.current.crossfadeDuration);
          synthBusRef.current.gain.setTargetAtTime(0.55 * ratio, ctxRef.current.currentTime, 0.08);
        }
      }

      if (nextTime >= dur) {
        currentTimeRef.current = 0;
        onTimeUpdateRef.current(0);
        onTrackEndedRef.current();
        return;
      }

      currentTimeRef.current = nextTime;
      onTimeUpdateRef.current(nextTime);
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (stepTimerRef.current !== null) {
        window.clearInterval(stepTimerRef.current);
        stepTimerRef.current = null;
      }
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [isPlaying, track.id, track.audioUrl, track.youtubeVideoId, track.synth.bpm, ensureAudioGraph, triggerStep]);

  const seekTo = useCallback((seconds: number) => {
    const clamped = Math.max(0, Math.min(trackRef.current.duration, seconds));
    currentTimeRef.current = clamped;
    if (trackRef.current.youtubeVideoId) {
      seekYouTubeVideo(clamped);
    } else if (trackRef.current.audioUrl && trackRef.current.isOnline && onlineAudioRef.current) {
      if (onlineAudioRef.current.readyState >= 1) {
        onlineAudioRef.current.currentTime = clamped;
      }
      if (isPlayingRef.current && onlineAudioRef.current.paused) {
        onlineAudioRef.current.play().catch(() => {});
      }
    } else if (trackRef.current.audioUrl && audioElRef.current) {
      if (audioElRef.current.readyState >= 1) {
        audioElRef.current.currentTime = clamped;
      }
      if (isPlayingRef.current && audioElRef.current.paused) {
        audioElRef.current.play().catch(() => {});
      }
    } else {
      stepCountRef.current = Math.floor(clamped / (60 / trackRef.current.synth.bpm / 2));
    }
    onTimeUpdateRef.current(clamped);
  }, []);

  const resetForTrack = useCallback(() => {
    currentTimeRef.current = 0;
    stepCountRef.current = 0;
    if (audioElRef.current && audioElRef.current.readyState >= 1) {
      audioElRef.current.currentTime = 0;
    }
    if (onlineAudioRef.current && onlineAudioRef.current.readyState >= 1) {
      onlineAudioRef.current.currentTime = 0;
    }
    if (trackRef.current.youtubeVideoId) {
      seekYouTubeVideo(0);
    }
    onTimeUpdateRef.current(0);
  }, []);

  return {
    seekTo,
    resetForTrack,
    resumeContext: ensureAudioGraph,
  };
}
