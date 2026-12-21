import { useCallback, useEffect, useRef, useState } from 'react';
import type { TimerMode } from '../types/club';
import { formatTimerClock } from '../utils/clubLogic';
import { renderTimerCanvas } from '../utils/floatingTimerLogic';

interface DocumentPictureInPictureAPI {
  requestWindow: (options?: { width?: number; height?: number }) => Promise<Window>;
  window?: Window | null;
}

interface UsePiPTimerArgs {
  secondsLeft: number;
  progressPct: number;
  mode: TimerMode;
  isRunning: boolean;
  onToggleRun: () => void;
  onReset: () => void;
}

export function usePictureInPictureTimer({
  secondsLeft,
  progressPct,
  mode,
  isRunning,
  onToggleRun,
  onReset,
}: UsePiPTimerArgs) {
  const [isPiPOpen, setIsPiPOpen] = useState(false);
  const [pipError, setPipError] = useState<string | null>(null);

  const pipWindowRef = useRef<Window | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const onToggleRunRef = useRef(onToggleRun);
  onToggleRunRef.current = onToggleRun;
  const onResetRef = useRef(onReset);
  onResetRef.current = onReset;

  const paintCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    renderTimerCanvas(ctx, canvas.width, canvas.height, {
      secondsLeft,
      progressPct,
      mode,
      isRunning,
    });
  }, [isRunning, mode, progressPct, secondsLeft]);

  const updateDocumentPiPDom = useCallback(() => {
    const win = pipWindowRef.current;
    if (!win || win.closed) return;
    const doc = win.document;
    const clockEl = doc.getElementById('pip-clock');
    const modeEl = doc.getElementById('pip-mode');
    const pctEl = doc.getElementById('pip-pct');
    const arcEl = doc.getElementById('pip-arc');
    const toggleBtn = doc.getElementById('pip-toggle');

    const accent = mode === 'focus' ? '#c81e2c' : '#7cb992';
    const accentText = mode === 'focus' ? '#e54856' : '#8fd0a6';

    if (clockEl) clockEl.textContent = formatTimerClock(secondsLeft);
    if (modeEl) {
      modeEl.textContent = isRunning ? (mode === 'focus' ? 'Focus' : 'Break') : 'Paused';
      modeEl.style.color = accentText;
    }
    if (pctEl) pctEl.textContent = `${Math.round(progressPct)}%`;
    if (arcEl) {
      const r = 34;
      const c = 2 * Math.PI * r;
      arcEl.setAttribute('stroke', accent);
      arcEl.setAttribute('stroke-dashoffset', String(c * (1 - Math.max(0, Math.min(100, progressPct)) / 100)));
    }
    if (toggleBtn) {
      toggleBtn.textContent = isRunning ? 'Pause' : 'Resume';
    }
  }, [isRunning, mode, progressPct, secondsLeft]);

  useEffect(() => {
    updateDocumentPiPDom();
    if (isPiPOpen && canvasRef.current) {
      paintCanvas();
    }
  }, [isPiPOpen, paintCanvas, updateDocumentPiPDom]);

  const closePiP = useCallback(async () => {
    try {
      if (pipWindowRef.current && !pipWindowRef.current.closed) {
        pipWindowRef.current.close();
      }
    } catch {
      // Ignore close errors
    }
    pipWindowRef.current = null;

    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      }
    } catch {
      // Ignore
    }

    try {
      const video = videoRef.current as (HTMLVideoElement & {
        webkitSetPresentationMode?: (mode: string) => void;
        webkitPresentationMode?: string;
      }) | null;
      if (video && video.webkitPresentationMode === 'picture-in-picture' && video.webkitSetPresentationMode) {
        video.webkitSetPresentationMode('inline');
      }
    } catch {
      // Ignore
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setIsPiPOpen(false);
  }, []);

  const openDocumentPiP = useCallback(async (): Promise<boolean> => {
    const docPiP = (window as unknown as { documentPictureInPicture?: DocumentPictureInPictureAPI })
      .documentPictureInPicture;
    if (!docPiP || typeof docPiP.requestWindow !== 'function') return false;

    const win = await docPiP.requestWindow({ width: 296, height: 148 });
    pipWindowRef.current = win;

    const doc = win.document;
    doc.title = 'Shubh’s World · Timer';
    const style = doc.createElement('style');
    style.textContent = `
      * { box-sizing: border-box; margin: 0; padding: 0; }
      body {
        font-family: -apple-system, BlinkMacSystemFont, "DM Sans", "Segoe UI", sans-serif;
        background: #0b0c0f;
        color: #f2f3f5;
        height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 12px 16px;
        user-select: none;
        overflow: hidden;
      }
      .wrap {
        width: 100%;
        display: flex;
        align-items: center;
        gap: 14px;
      }
      .ring {
        position: relative;
        width: 82px;
        height: 82px;
        flex-shrink: 0;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .ring-pct {
        position: absolute;
        font-size: 13px;
        font-weight: 600;
        color: #c9ced6;
        font-variant-numeric: tabular-nums;
      }
      .meta { flex: 1; min-width: 0; }
      #pip-mode {
        font-size: 11px;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        color: #e54856;
        margin-bottom: 2px;
      }
      #pip-clock {
        font-family: ui-monospace, "JetBrains Mono", Menlo, monospace;
        font-size: 32px;
        font-weight: 700;
        line-height: 1.05;
        letter-spacing: -0.02em;
        font-variant-numeric: tabular-nums;
        color: #f2f3f5;
      }
      .actions {
        display: flex;
        gap: 8px;
        margin-top: 10px;
      }
      button {
        border: 1px solid #323844;
        border-radius: 6px;
        padding: 6px 12px;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        transition: opacity 150ms ease, background 150ms ease;
      }
      #pip-toggle {
        background: #f2f3f5;
        color: #0b0c0f;
        border-color: #f2f3f5;
      }
      #pip-toggle:hover { opacity: 0.92; }
      #pip-reset {
        background: #14161a;
        color: #c9ced6;
      }
      #pip-reset:hover { background: #1e222a; color: #f2f3f5; }
    `;
    doc.head.appendChild(style);

    const wrap = doc.createElement('div');
    wrap.className = 'wrap';

    const ring = doc.createElement('div');
    ring.className = 'ring';
    const r = 34;
    const c = 2 * Math.PI * r;
    ring.innerHTML = `
      <svg width="82" height="82" viewBox="0 0 82 82" aria-hidden="true">
        <circle cx="41" cy="41" r="${r}" fill="none" stroke="#252a34" stroke-width="5"></circle>
        <circle id="pip-arc" cx="41" cy="41" r="${r}" fill="none" stroke="#c81e2c" stroke-width="5" stroke-linecap="round"
          stroke-dasharray="${c}" stroke-dashoffset="${c}" transform="rotate(-90 41 41)"></circle>
      </svg>
      <span id="pip-pct" class="ring-pct">0%</span>
    `;

    const meta = doc.createElement('div');
    meta.className = 'meta';

    const modeEl = doc.createElement('div');
    modeEl.id = 'pip-mode';
    const clockEl = doc.createElement('div');
    clockEl.id = 'pip-clock';
    const actions = doc.createElement('div');
    actions.className = 'actions';

    const toggleBtn = doc.createElement('button');
    toggleBtn.id = 'pip-toggle';
    toggleBtn.type = 'button';
    toggleBtn.addEventListener('click', () => onToggleRunRef.current());

    const resetBtn = doc.createElement('button');
    resetBtn.id = 'pip-reset';
    resetBtn.type = 'button';
    resetBtn.textContent = 'Reset';
    resetBtn.addEventListener('click', () => onResetRef.current());

    actions.appendChild(toggleBtn);
    actions.appendChild(resetBtn);
    meta.appendChild(modeEl);
    meta.appendChild(clockEl);
    meta.appendChild(actions);

    wrap.appendChild(ring);
    wrap.appendChild(meta);
    doc.body.appendChild(wrap);

    win.addEventListener('pagehide', () => {
      pipWindowRef.current = null;
      setIsPiPOpen(false);
    });

    setIsPiPOpen(true);
    setTimeout(() => updateDocumentPiPDom(), 0);
    return true;
  }, [updateDocumentPiPDom]);

  const openVideoPiP = useCallback(async (): Promise<boolean> => {
    if (!canvasRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = 480;
      canvas.height = 270;
      canvasRef.current = canvas;
    }
    paintCanvas();

    const canvas = canvasRef.current;
    if (typeof canvas.captureStream !== 'function') return false;

    if (!videoRef.current) {
      const video = document.createElement('video');
      video.muted = true;
      video.playsInline = true;
      video.setAttribute('playsinline', '');
      video.setAttribute('webkit-playsinline', '');
      video.style.position = 'fixed';
      video.style.width = '1px';
      video.style.height = '1px';
      video.style.opacity = '0';
      video.style.pointerEvents = 'none';
      video.style.bottom = '0';
      video.style.right = '0';
      document.body.appendChild(video);
      videoRef.current = video;

      video.addEventListener('leavepictureinpicture', () => {
        setIsPiPOpen(false);
      });
      video.addEventListener('webkitpresentationmodechanged', () => {
        const v = video as HTMLVideoElement & { webkitPresentationMode?: string };
        if (v.webkitPresentationMode !== 'picture-in-picture') {
          setIsPiPOpen(false);
        }
      });
    }

    const video = videoRef.current as HTMLVideoElement & {
      webkitSupportsPresentationMode?: (mode: string) => boolean;
      webkitSetPresentationMode?: (mode: string) => void;
    };

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
    }
    const stream = canvas.captureStream(5);
    streamRef.current = stream;
    video.srcObject = stream;

    await video.play();

    if (typeof video.requestPictureInPicture === 'function' && document.pictureInPictureEnabled) {
      await video.requestPictureInPicture();
      setIsPiPOpen(true);
      return true;
    }
    if (
      typeof video.webkitSupportsPresentationMode === 'function' &&
      video.webkitSupportsPresentationMode('picture-in-picture') &&
      typeof video.webkitSetPresentationMode === 'function'
    ) {
      video.webkitSetPresentationMode('picture-in-picture');
      setIsPiPOpen(true);
      return true;
    }
    return false;
  }, [paintCanvas]);

  const togglePiP = useCallback(async () => {
    setPipError(null);
    if (isPiPOpen) {
      await closePiP();
      return;
    }
    try {
      const openedDoc = await openDocumentPiP();
      if (openedDoc) return;
      const openedVideo = await openVideoPiP();
      if (!openedVideo) {
        setPipError('Picture-in-Picture is not supported in this browser. Use the draggable floating timer instead.');
      }
    } catch {
      // Fall back quietly to video PiP if Document PiP was blocked
      try {
        const openedVideo = await openVideoPiP();
        if (!openedVideo) {
          setPipError('Float-over-apps was blocked by this browser. Try clicking again or use the on-screen mini timer.');
        }
      } catch {
        setPipError('Float-over-apps was blocked by this browser. You can still drag the mini timer anywhere inside the page.');
      }
    }
  }, [closePiP, isPiPOpen, openDocumentPiP, openVideoPiP]);

  useEffect(() => {
    return () => {
      try {
        pipWindowRef.current?.close();
      } catch {
        // Ignore
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (videoRef.current && videoRef.current.parentNode) {
        videoRef.current.parentNode.removeChild(videoRef.current);
      }
    };
  }, []);

  return {
    isPiPOpen,
    pipError,
    togglePiP,
    closePiP,
    clearPipError: () => setPipError(null),
  };
}
