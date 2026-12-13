import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Sparkles,
  Sliders,
  Download,
  Code2,
  Copy,
  Check,
  Volume2,
  VolumeX,
  Play,
  Pause,
  RotateCcw,
  Palette,
  Eye,
  Layers,
  Layout,
  Wand2,
  ArrowRight,
  ShieldCheck,
  Zap,
  BarChart3,
} from 'lucide-react';

// ============================================================================
// BRAND PRESETS, CONSTANTS & DEFAULT CONFIGURATION
// ============================================================================

const STORAGE_KEY = 'auroramesh_studio_redesign_v2';

const BRAND_THEMES = [
  {
    id: 'stripe-indigo',
    name: 'Stripe Indigo & Magenta',
    isLight: false,
    bg: '#070812',
    bgSecondary: '#0E1024',
    colors: ['#6366F1', '#EC4899', '#38BDF8'],
    badge: 'Fintech & API',
  },
  {
    id: 'linear-cyan',
    name: 'Linear Midnight Cyan',
    isLight: false,
    bg: '#080A0F',
    bgSecondary: '#0E1420',
    colors: ['#06B6D4', '#3B82F6', '#A855F7'],
    badge: 'DevTools & OS',
  },
  {
    id: 'openai-coral',
    name: 'OpenAI Velvet Coral',
    isLight: false,
    bg: '#0C090E',
    bgSecondary: '#18101C',
    colors: ['#F43F5E', '#FB923C', '#E879F9'],
    badge: 'AI Research',
  },
  {
    id: 'vercel-emerald',
    name: 'Vercel Cosmic Emerald',
    isLight: false,
    bg: '#050A09',
    bgSecondary: '#091714',
    colors: ['#10B981', '#14B8A6', '#38BDF8'],
    badge: 'Edge Cloud',
  },
  {
    id: 'solar-amber',
    name: 'Solar Amber & Obsidian',
    isLight: false,
    bg: '#0B0907',
    bgSecondary: '#19130D',
    colors: ['#F59E0B', '#EF4444', '#FBBF24'],
    badge: 'Compute Core',
  },
  {
    id: 'daylight-frost',
    name: 'Clean Daylight Frost',
    isLight: true,
    bg: '#F8FAFC',
    bgSecondary: '#EEF2FF',
    colors: ['#4F46E5', '#0EA5E9', '#EC4899'],
    badge: 'Light SaaS',
  },
];

const WORKSPACE_TABS = [
  { id: 'builder', label: 'SaaS Hero & Glass Builder', icon: Layout },
  { id: 'pure', label: 'Pure Kinetic Aurora Stage', icon: Eye },
  { id: 'tokens', label: 'Brand Glass & CSS Token Kit', icon: Layers },
];

const PREVIEW_LAYOUTS = [
  { id: 'hero', label: 'Full SaaS Hero' },
  { id: 'bento', label: 'Bento Glass Feature Card' },
  { id: 'mobile', label: 'Mobile App Splash' },
];

const CTA_STYLES = [
  { id: 'gradient', label: 'Luminous Gradient Pill' },
  { id: 'glass', label: 'Frosted Glass Outline' },
  { id: 'monochrome', label: 'High-Contrast Monochrome' },
];

const RIBBON_STYLES = [
  { id: 'silk', label: 'Silk Aurora Waves' },
  { id: 'beams', label: 'Volumetric Light Beams' },
  { id: 'orbital', label: 'Orbital Prism Rings' },
];

const DEFAULT_STATE = {
  workspaceMode: 'builder',
  previewLayout: 'hero',
  themeId: 'stripe-indigo',
  isLight: false,
  bg: '#070812',
  bgSecondary: '#0E1024',
  colors: ['#6366F1', '#EC4899', '#38BDF8'],
  headline: 'Design Interfaces That Radiate Intelligence',
  subheadline:
    'Orchestrate real-time neural pipelines, frosted glass surfaces, and kinetic brand experiences with sub-millisecond precision.',
  ctaStyle: 'gradient',
  glassBlur: 20,
  glassOpacity: 12,
  borderGlow: 42,
  ribbonStyle: 'silk',
  flowSpeed: 1.0,
  soundEnabled: true,
};

// ============================================================================
// COLOR UTILITY HELPERS
// ============================================================================

function hexToRgba(hex, alpha = 1) {
  const clean = (hex || '#6366F1').replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0');
  const num = parseInt(full, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// ============================================================================
// HIGH-DPI VECTOR KINETIC AURORA CANVAS RENDERER (ZERO BLURRY UPSCALING)
// ============================================================================

function drawKineticAuroraScene(ctx, width, height, params) {
  const { isLight, bg, bgSecondary, colors, ribbonStyle, time, pointer } = params;
  const [c1, c2, c3] = colors;

  ctx.save();

  // 1. Crisp Architectural Base Backdrop Gradient
  const baseGrad = ctx.createLinearGradient(0, 0, width, height);
  baseGrad.addColorStop(0, bg);
  baseGrad.addColorStop(0.55, bgSecondary);
  baseGrad.addColorStop(1, bg);
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, width, height);

  // 2. Subtle Precision Architectural Dot & Line Grid Backdrop
  const gridSpacing = 36;
  ctx.lineWidth = 1;
  ctx.strokeStyle = isLight ? 'rgba(15, 23, 42, 0.045)' : 'rgba(255, 255, 255, 0.04)';
  ctx.beginPath();
  for (let x = (width % gridSpacing) * 0.5; x < width; x += gridSpacing) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
  }
  for (let y = (height % gridSpacing) * 0.5; y < height; y += gridSpacing) {
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
  }
  ctx.stroke();

  // Intersection micro-dots illuminated near cursor
  const px = pointer.x * width;
  const py = pointer.y * height;
  for (let x = (width % gridSpacing) * 0.5; x < width; x += gridSpacing) {
    for (let y = (height % gridSpacing) * 0.5; y < height; y += gridSpacing) {
      const dist = Math.hypot(x - px, y - py);
      const boost = pointer.active && dist < 220 ? (1 - dist / 220) * 0.45 : 0;
      ctx.fillStyle = isLight
        ? `rgba(79, 70, 229, ${0.12 + boost})`
        : `rgba(255, 255, 255, ${0.09 + boost})`;
      ctx.fillRect(x - 1, y - 1, 2, 2);
    }
  }

  // Blend mode tailored for dark vs. light frosted surface
  ctx.globalCompositeOperation = isLight ? 'multiply' : 'lighter';

  const mouseOffsetX = pointer.active ? (pointer.x - 0.5) * 90 : 0;
  const mouseOffsetY = pointer.active ? (pointer.y - 0.5) * 65 : 0;

  if (ribbonStyle === 'silk') {
    // 3A. SILK AURORA WAVES: Multi-layered cubic-Bezier curtains + crisp luminous filaments
    const ribbonConfigs = [
      { colorA: c1, colorB: c2, yBase: 0.34, amp: 0.14, freq: 1.0, phase: 0.0, alpha: isLight ? 0.18 : 0.34 },
      { colorA: c2, colorB: c3, yBase: 0.52, amp: 0.16, freq: 1.25, phase: 2.1, alpha: isLight ? 0.16 : 0.32 },
      { colorA: c3, colorB: c1, yBase: 0.68, amp: 0.13, freq: 0.9, phase: 4.0, alpha: isLight ? 0.15 : 0.28 },
    ];

    ribbonConfigs.forEach((rb, idx) => {
      const t = time * (0.75 + idx * 0.18) + rb.phase;
      const y0 = height * rb.yBase + Math.sin(t) * height * 0.06 + mouseOffsetY * (0.3 + idx * 0.15);
      const cp1x = width * 0.28 + Math.cos(t * 0.8) * 60 + mouseOffsetX * 0.5;
      const cp1y = height * (rb.yBase - rb.amp) + Math.sin(t * 1.1) * 75 - mouseOffsetY * 0.4;
      const cp2x = width * 0.72 + Math.sin(t * 0.7) * 60 - mouseOffsetX * 0.4;
      const cp2y = height * (rb.yBase + rb.amp) + Math.cos(t * 0.95) * 75 + mouseOffsetY * 0.5;
      const yEnd = height * (rb.yBase - 0.04) + Math.cos(t * 0.85) * height * 0.07;

      const ribbonThickness = height * (0.22 + idx * 0.03);

      // Luminous Silk Body
      const grad = ctx.createLinearGradient(0, y0 - ribbonThickness * 0.6, width, yEnd + ribbonThickness * 0.6);
      grad.addColorStop(0, hexToRgba(rb.colorA, 0.02));
      grad.addColorStop(0.28, hexToRgba(rb.colorA, rb.alpha));
      grad.addColorStop(0.72, hexToRgba(rb.colorB, rb.alpha));
      grad.addColorStop(1, hexToRgba(rb.colorB, 0.02));

      ctx.beginPath();
      ctx.moveTo(-40, y0);
      ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, width + 40, yEnd);
      ctx.lineTo(width + 40, yEnd + ribbonThickness);
      ctx.bezierCurveTo(
        cp2x,
        cp2y + ribbonThickness * 0.85,
        cp1x,
        cp1y + ribbonThickness * 1.15,
        -40,
        y0 + ribbonThickness
      );
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      // Razor-Sharp Specular Crest Filament along top edge of each silk ribbon
      const strokeGrad = ctx.createLinearGradient(0, 0, width, 0);
      strokeGrad.addColorStop(0, hexToRgba(rb.colorA, 0));
      strokeGrad.addColorStop(0.35, hexToRgba(rb.colorA, isLight ? 0.55 : 0.85));
      strokeGrad.addColorStop(0.65, hexToRgba(rb.colorB, isLight ? 0.55 : 0.85));
      strokeGrad.addColorStop(1, hexToRgba(rb.colorB, 0));

      ctx.beginPath();
      ctx.moveTo(-40, y0);
      ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, width + 40, yEnd);
      ctx.lineWidth = 2.0;
      ctx.strokeStyle = strokeGrad;
      ctx.stroke();

      // Secondary Harmonic Micro-Strand
      ctx.beginPath();
      ctx.moveTo(-40, y0 + 18);
      ctx.bezierCurveTo(cp1x + 25, cp1y + 24, cp2x - 25, cp2y + 14, width + 40, yEnd + 18);
      ctx.lineWidth = 1.0;
      ctx.strokeStyle = strokeGrad;
      ctx.stroke();
    });
  } else if (ribbonStyle === 'beams') {
    // 3B. VOLUMETRIC LIGHT BEAMS: Architectural diagonal spotlight shafts
    const beamCount = 5;
    for (let i = 0; i < beamCount; i++) {
      const col = colors[i % colors.length];
      const phase = time * 0.55 + i * 1.25;
      const topX = width * (0.12 + i * 0.19) + Math.sin(phase) * 75 + mouseOffsetX * 0.45;
      const bottomX = topX - width * 0.22 + Math.cos(phase * 0.8) * 55;
      const topW = 48 + (i % 3) * 24;
      const bottomW = 190 + (i % 2) * 70;

      const beamGrad = ctx.createLinearGradient(topX, 0, bottomX, height);
      beamGrad.addColorStop(0, hexToRgba(col, isLight ? 0.24 : 0.42));
      beamGrad.addColorStop(0.55, hexToRgba(col, isLight ? 0.1 : 0.16));
      beamGrad.addColorStop(1, hexToRgba(col, 0));

      ctx.beginPath();
      ctx.moveTo(topX - topW * 0.5, -20);
      ctx.lineTo(topX + topW * 0.5, -20);
      ctx.lineTo(bottomX + bottomW * 0.5, height + 20);
      ctx.lineTo(bottomX - bottomW * 0.5, height + 20);
      ctx.closePath();
      ctx.fillStyle = beamGrad;
      ctx.fill();

      // Crisp Laser Core Line inside each Volumetric Beam
      ctx.beginPath();
      ctx.moveTo(topX, -20);
      ctx.lineTo(bottomX, height + 20);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = hexToRgba(col, isLight ? 0.32 : 0.55);
      ctx.stroke();
    }
  } else {
    // 3C. ORBITAL PRISM RINGS: Precision 3D-tilted caustic elliptical rings
    const cx = width * 0.5 + mouseOffsetX * 0.5;
    const cy = height * 0.48 + mouseOffsetY * 0.5;
    const baseRadius = Math.min(width, height) * 0.36;

    for (let i = 0; i < 4; i++) {
      const colA = colors[i % colors.length];
      const colB = colors[(i + 1) % colors.length];
      const rot = time * (0.32 + i * 0.11) * (i % 2 === 0 ? 1 : -1) + i * 0.75;
      const rx = baseRadius * (0.72 + i * 0.22);
      const ry = baseRadius * (0.28 + i * 0.08);

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);

      const ringGrad = ctx.createLinearGradient(-rx, -ry, rx, ry);
      ringGrad.addColorStop(0, hexToRgba(colA, isLight ? 0.35 : 0.75));
      ringGrad.addColorStop(0.5, hexToRgba(colB, isLight ? 0.12 : 0.25));
      ringGrad.addColorStop(1, hexToRgba(colA, isLight ? 0.35 : 0.75));

      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.lineWidth = 14 - i * 2;
      ctx.strokeStyle = hexToRgba(colA, isLight ? 0.08 : 0.14);
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.lineWidth = 2;
      ctx.strokeStyle = ringGrad;
      ctx.stroke();

      // Orbiting Luminous Node on Ring
      const nodeAngle = time * (0.9 + i * 0.25) + i * 1.5;
      const nx = Math.cos(nodeAngle) * rx;
      const ny = Math.sin(nodeAngle) * ry;
      const nodeGlow = ctx.createRadialGradient(nx, ny, 0, nx, ny, 28);
      nodeGlow.addColorStop(0, hexToRgba(colB, isLight ? 0.5 : 0.9));
      nodeGlow.addColorStop(1, hexToRgba(colB, 0));
      ctx.fillStyle = nodeGlow;
      ctx.beginPath();
      ctx.arc(nx, ny, 28, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  // 4. Cursor-Reactive Magnetic Light Aura
  if (pointer.active) {
    const auraRadius = Math.min(width, height) * 0.34;
    const auraGrad = ctx.createRadialGradient(px, py, 0, px, py, auraRadius);
    auraGrad.addColorStop(0, hexToRgba(c1, isLight ? 0.16 : 0.26));
    auraGrad.addColorStop(0.5, hexToRgba(c2, isLight ? 0.08 : 0.12));
    auraGrad.addColorStop(1, hexToRgba(c3, 0));
    ctx.fillStyle = auraGrad;
    ctx.beginPath();
    ctx.arc(px, py, auraRadius, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

// ============================================================================
// MAIN APPLICATION COMPONENT
// ============================================================================

export default function App() {
  // Hydrate persistent studio settings from localStorage
  const [state, setState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          ...DEFAULT_STATE,
          ...parsed,
          colors:
            Array.isArray(parsed.colors) && parsed.colors.length === 3
              ? parsed.colors
              : DEFAULT_STATE.colors,
        };
      }
    } catch {
      // Fallback to defaults
    }
    return DEFAULT_STATE;
  });

  // Save state updates to localStorage
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        // Ignore storage quota errors
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [state]);

  // Playback & modal states (always starts playing automatically at 60fps!)
  const [isPlaying, setIsPlaying] = useState(true);
  const [fpsDisplay, setFpsDisplay] = useState(60);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportTab, setExportTab] = useState('jsx'); // 'jsx' | 'css'
  const [copiedKey, setCopiedKey] = useState(null);
  const [toastMsg, setToastMsg] = useState(null);

  const canvasRef = useRef(null);
  const audioCtxRef = useRef(null);
  const simRef = useRef({
    time: 0,
    lastFrameMs: performance.now(),
    pointer: { x: 0.5, y: 0.45, targetX: 0.5, targetY: 0.45, active: false },
    frameCount: 0,
    lastFpsCheck: performance.now(),
  });

  const latestStateRef = useRef(state);
  latestStateRef.current = state;
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2400);
  }, []);

  // ==========================================================================
  // WEB AUDIO API CRISP UI FEEDBACK CHIMES
  // ==========================================================================
  const playFeedbackChime = useCallback((kind = 'select') => {
    if (!latestStateRef.current.soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }

      const now = ctx.currentTime;
      const scales = {
        select: [587.33, 880], // D5 -> A5 crisp fifth
        preset: [523.25, 659.25, 783.99, 1046.5], // C major shimmer
        randomize: [440, 554.37, 659.25, 987.77], // A major 9th
        export: [659.25, 987.77, 1318.51], // E5 crystalline triad
      };
      const notes = scales[kind] || scales.select;

      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.03);

        gain.gain.setValueAtTime(0.0001, now + idx * 0.03);
        gain.gain.linearRampToValueAtTime(0.03 / (idx * 0.35 + 1), now + idx * 0.03 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.03 + 0.42);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.03);
        osc.stop(now + idx * 0.03 + 0.45);
      });
    } catch {
      // Ignore audio autoplay blocks
    }
  }, []);

  // ==========================================================================
  // 60FPS HIGH-DPI AURORA CANVAS ANIMATION LOOP
  // ==========================================================================
  useEffect(() => {
    let rafId;

    const renderLoop = (nowMs) => {
      const canvas = canvasRef.current;
      if (!canvas) {
        rafId = requestAnimationFrame(renderLoop);
        return;
      }

      const sim = simRef.current;
      const dt = Math.min(0.05, (nowMs - sim.lastFrameMs) / 1000);
      sim.lastFrameMs = nowMs;

      const st = latestStateRef.current;

      if (isPlayingRef.current) {
        sim.time += dt * st.flowSpeed;
      }

      // Smooth spring interpolation for cursor magnetic aura
      sim.pointer.x += (sim.pointer.targetX - sim.pointer.x) * Math.min(1, dt * 8);
      sim.pointer.y += (sim.pointer.targetY - sim.pointer.y) * Math.min(1, dt * 8);

      // Resize canvas cleanly to crisp devicePixelRatio resolution
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.max(300, Math.floor(rect.width * dpr));
      const targetH = Math.max(200, Math.floor(rect.height * dpr));

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const ctx = canvas.getContext('2d');
      ctx.save();
      ctx.scale(dpr, dpr);

      drawKineticAuroraScene(ctx, rect.width, rect.height, {
        isLight: st.isLight,
        bg: st.bg,
        bgSecondary: st.bgSecondary,
        colors: st.colors,
        ribbonStyle: st.ribbonStyle,
        time: sim.time,
        pointer: sim.pointer,
      });

      ctx.restore();

      // Update live FPS telemetry once per second
      sim.frameCount += 1;
      if (nowMs - sim.lastFpsCheck >= 1000) {
        setFpsDisplay(Math.min(60, Math.round((sim.frameCount * 1000) / (nowMs - sim.lastFpsCheck))));
        sim.frameCount = 0;
        sim.lastFpsCheck = nowMs;
      }

      rafId = requestAnimationFrame(renderLoop);
    };

    simRef.current.lastFrameMs = performance.now();
    rafId = requestAnimationFrame(renderLoop);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  // ==========================================================================
  // STAGE POINTER HANDLERS FOR CURSOR-REACTIVE MAGNETIC LIGHT AURA
  // ==========================================================================
  const handleStageMouseMove = useCallback((e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    simRef.current.pointer.targetX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    simRef.current.pointer.targetY = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    simRef.current.pointer.active = true;
  }, []);

  const handleStageMouseLeave = useCallback(() => {
    simRef.current.pointer.active = false;
  }, []);

  // ==========================================================================
  // RANDOMIZE HARMONIOUS BRAND PALETTE
  // ==========================================================================
  const handleRandomizePalette = useCallback(() => {
    playFeedbackChime('randomize');
    const baseHue = Math.floor(Math.random() * 360);
    const hslToHex = (h, s, l) => {
      const hue = ((h % 360) + 360) % 360;
      const sat = s / 100;
      const light = l / 100;
      const c = (1 - Math.abs(2 * light - 1)) * sat;
      const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
      const m = light - c / 2;
      let r = 0,
        g = 0,
        b = 0;
      if (hue < 60) [r, g, b] = [c, x, 0];
      else if (hue < 120) [r, g, b] = [x, c, 0];
      else if (hue < 180) [r, g, b] = [0, c, x];
      else if (hue < 240) [r, g, b] = [0, x, c];
      else if (hue < 300) [r, g, b] = [x, 0, c];
      else [r, g, b] = [c, 0, x];
      const toHex = (n) =>
        Math.round((n + m) * 255)
          .toString(16)
          .padStart(2, '0');
      return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
    };

    const nextColors = [
      hslToHex(baseHue, 85, state.isLight ? 52 : 62),
      hslToHex(baseHue + 52, 88, state.isLight ? 50 : 60),
      hslToHex(baseHue + 168, 86, state.isLight ? 48 : 64),
    ];

    setState((prev) => ({
      ...prev,
      themeId: 'custom',
      colors: nextColors,
    }));
    showToast(`Synthesized palette ${nextColors.join(' • ')}`);
  }, [playFeedbackChime, showToast, state.isLight]);

  // ==========================================================================
  // DOWNLOAD HD 1920x1080 PNG SNAPSHOT
  // ==========================================================================
  const handleDownloadHdPng = useCallback(() => {
    playFeedbackChime('export');
    try {
      const exportCanvas = document.createElement('canvas');
      exportCanvas.width = 1920;
      exportCanvas.height = 1080;
      const ctx = exportCanvas.getContext('2d');

      drawKineticAuroraScene(ctx, 1920, 1080, {
        isLight: state.isLight,
        bg: state.bg,
        bgSecondary: state.bgSecondary,
        colors: state.colors,
        ribbonStyle: state.ribbonStyle,
        time: simRef.current.time,
        pointer: { x: 0.5, y: 0.45, active: true },
      });

      const dataUrl = exportCanvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `auroramesh-${state.themeId}-${state.ribbonStyle}-1920x1080.png`;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast('Downloaded crisp 1920×1080 HD Aurora PNG');
    } catch {
      showToast('Unable to export PNG snapshot');
    }
  }, [state, playFeedbackChime, showToast]);

  // ==========================================================================
  // COMPUTED FROSTED GLASS SURFACE STYLES
  // ==========================================================================
  const glassSurfaceStyle = useMemo(() => {
    const alpha = (state.glassOpacity / 100).toFixed(2);
    const borderAlpha = (state.borderGlow / 100).toFixed(2);
    return {
      backdropFilter: `blur(${state.glassBlur}px)`,
      WebkitBackdropFilter: `blur(${state.glassBlur}px)`,
      backgroundColor: state.isLight
        ? `rgba(255, 255, 255, ${Math.min(0.92, Number(alpha) + 0.48)})`
        : `rgba(255, 255, 255, ${alpha})`,
      borderColor: state.isLight
        ? `rgba(15, 23, 42, ${Math.min(0.32, Number(borderAlpha) * 0.45)})`
        : `rgba(255, 255, 255, ${borderAlpha})`,
      boxShadow: state.isLight
        ? `0 20px 50px -12px rgba(15, 23, 42, 0.12), inset 0 1px 0 0 rgba(255, 255, 255, 0.85)`
        : `0 24px 60px -12px rgba(0, 0, 0, 0.55), inset 0 1px 0 0 rgba(255, 255, 255, ${Math.min(
            0.55,
            Number(borderAlpha) * 0.75
          )})`,
    };
  }, [state.glassBlur, state.glassOpacity, state.borderGlow, state.isLight]);

  const primaryCtaClasses = useMemo(() => {
    if (state.ctaStyle === 'glass') {
      return state.isLight
        ? 'bg-white/75 text-slate-900 border border-slate-900/20 backdrop-blur-md hover:bg-white'
        : 'bg-white/12 text-white border border-white/30 backdrop-blur-md hover:bg-white/20';
    }
    if (state.ctaStyle === 'monochrome') {
      return state.isLight
        ? 'bg-slate-950 text-white hover:bg-slate-800 shadow-lg'
        : 'bg-white text-slate-950 hover:bg-zinc-100 shadow-[0_0_25px_rgba(255,255,255,0.28)]';
    }
    return 'text-white shadow-xl hover:opacity-95';
  }, [state.ctaStyle, state.isLight]);

  const primaryCtaInlineStyle = useMemo(() => {
    if (state.ctaStyle !== 'gradient') return undefined;
    return {
      backgroundImage: `linear-gradient(135deg, ${state.colors[0]}, ${state.colors[1]})`,
      boxShadow: `0 10px 30px -6px ${hexToRgba(state.colors[0], 0.55)}`,
    };
  }, [state.ctaStyle, state.colors]);

  // ==========================================================================
  // GENERATED EXPORT CODE SNIPPETS (COMPLETE REACT JSX & CSS TOKENS)
  // ==========================================================================
  const completeReactHeroJsx = useMemo(() => {
    const safeHeadline = state.headline.replace(/"/g, '\\"');
    const safeSub = state.subheadline.replace(/"/g, '\\"');
    return `import React, { useEffect, useRef } from 'react';

// Generated by AuroraMesh Studio — SaaS Hero & Glassmorphism Lab
export function KineticAuroraHero() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const colors = ${JSON.stringify(state.colors)};
    let rafId;
    let time = 0;

    const render = () => {
      time += 0.016 * ${state.flowSpeed.toFixed(2)};
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.save();
      ctx.scale(dpr, dpr);

      // Base Backdrop
      const bgGrad = ctx.createLinearGradient(0, 0, rect.width, rect.height);
      bgGrad.addColorStop(0, '${state.bg}');
      bgGrad.addColorStop(0.55, '${state.bgSecondary}');
      bgGrad.addColorStop(1, '${state.bg}');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, rect.width, rect.height);

      // Flowing Silk Aurora Ribbons
      ctx.globalCompositeOperation = '${state.isLight ? 'multiply' : 'lighter'}';
      [0, 1, 2].forEach((idx) => {
        const t = time * (0.75 + idx * 0.18) + idx * 2.0;
        const y0 = rect.height * (0.34 + idx * 0.17) + Math.sin(t) * 35;
        const cp1x = rect.width * 0.3;
        const cp1y = rect.height * (0.22 + idx * 0.17) + Math.sin(t * 1.1) * 70;
        const cp2x = rect.width * 0.7;
        const cp2y = rect.height * (0.48 + idx * 0.17) + Math.cos(t * 0.95) * 70;
        const yEnd = rect.height * (0.32 + idx * 0.17) + Math.cos(t * 0.85) * 40;

        const grad = ctx.createLinearGradient(0, y0 - 80, rect.width, yEnd + 140);
        grad.addColorStop(0, 'transparent');
        grad.addColorStop(0.35, colors[idx % 3] + '${state.isLight ? '2E' : '55'}');
        grad.addColorStop(0.7, colors[(idx + 1) % 3] + '${state.isLight ? '2E' : '55'}');
        grad.addColorStop(1, 'transparent');

        ctx.beginPath();
        ctx.moveTo(-40, y0);
        ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, rect.width + 40, yEnd);
        ctx.lineTo(rect.width + 40, yEnd + 160);
        ctx.bezierCurveTo(cp2x, cp2y + 140, cp1x, cp1y + 180, -40, y0 + 160);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();
      });

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const glassStyle = {
    backdropFilter: 'blur(${state.glassBlur}px)',
    backgroundColor: '${
      state.isLight
        ? `rgba(255, 255, 255, ${(state.glassOpacity / 100 + 0.48).toFixed(2)})`
        : `rgba(255, 255, 255, ${(state.glassOpacity / 100).toFixed(2)})`
    }',
    borderColor: '${
      state.isLight
        ? `rgba(15, 23, 42, ${((state.borderGlow / 100) * 0.45).toFixed(2)})`
        : `rgba(255, 255, 255, ${(state.borderGlow / 100).toFixed(2)})`
    }',
  };

  return (
    <section className="relative min-h-[640px] w-full overflow-hidden flex flex-col justify-between p-8 ${
      state.isLight ? 'text-slate-950' : 'text-white'
    }">
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />

      <div className="relative z-10 max-w-4xl mx-auto text-center my-auto py-12">
        <span style={glassStyle} className="inline-block px-4 py-1.5 rounded-full border text-xs font-medium mb-6">
          ✨ New • Autonomous AI Workflow Engine v2.4
        </span>
        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight mb-5">
          "${safeHeadline}"
        </h1>
        <p className="text-base sm:text-lg opacity-80 max-w-2xl mx-auto mb-8">
          "${safeSub}"
        </p>
        <div className="flex flex-wrap justify-center gap-4">
          <button
            style={{ backgroundImage: 'linear-gradient(135deg, ${state.colors[0]}, ${state.colors[1]})' }}
            className="px-6 py-3 rounded-full text-white font-semibold shadow-xl"
          >
            Start Building Free →
          </button>
          <button style={glassStyle} className="px-6 py-3 rounded-full border font-semibold">
            Explore Architecture
          </button>
        </div>
      </div>

      <div className="relative z-10 max-w-4xl mx-auto w-full grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: 'Global SLA Uptime', value: '99.98%' },
          { label: 'Edge Inference Latency', value: '14ms' },
          { label: 'Conversion Lift', value: '+312%' },
        ].map((item) => (
          <div key={item.label} style={glassStyle} className="p-4 rounded-2xl border">
            <div className="text-2xl font-bold">{item.value}</div>
            <div className="text-xs opacity-70">{item.label}</div>
          </div>
        ))}
      </div>
    </section>
  );
}`;
  }, [state]);

  const cssTokensSnippet = useMemo(() => {
    const surfaceAlpha = state.isLight
      ? Math.min(0.92, state.glassOpacity / 100 + 0.48).toFixed(2)
      : (state.glassOpacity / 100).toFixed(2);
    const borderAlpha = state.isLight
      ? Math.min(0.35, (state.borderGlow / 100) * 0.45).toFixed(2)
      : (state.borderGlow / 100).toFixed(2);

    return `/* Generated by AuroraMesh Studio — Brand Glass & Gradient Design Tokens */
:root {
  --aurora-bg-primary: ${state.bg};
  --aurora-bg-secondary: ${state.bgSecondary};
  --aurora-ribbon-1: ${state.colors[0]};
  --aurora-ribbon-2: ${state.colors[1]};
  --aurora-ribbon-3: ${state.colors[2]};

  --glass-blur: ${state.glassBlur}px;
  --glass-surface: ${
    state.isLight ? `rgba(255, 255, 255, ${surfaceAlpha})` : `rgba(255, 255, 255, ${surfaceAlpha})`
  };
  --glass-specular-border: ${
    state.isLight ? `rgba(15, 23, 42, ${borderAlpha})` : `rgba(255, 255, 255, ${borderAlpha})`
  };
  --cta-gradient: linear-gradient(135deg, ${state.colors[0]}, ${state.colors[1]});
}

.aurora-glass-card {
  background: var(--glass-surface);
  backdrop-filter: blur(var(--glass-blur));
  -webkit-backdrop-filter: blur(var(--glass-blur));
  border: 1px solid var(--glass-specular-border);
  box-shadow: 0 24px 60px -12px rgba(0, 0, 0, 0.45),
              inset 0 1px 0 0 rgba(255, 255, 255, 0.25);
  border-radius: 1rem;
}`;
  }, [state]);

  const activeExportCode = exportTab === 'jsx' ? completeReactHeroJsx : cssTokensSnippet;

  const handleCopyText = useCallback(
    async (text, key) => {
      playFeedbackChime('select');
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2000);
    },
    [playFeedbackChime]
  );

  // ==========================================================================
  // RENDER STUDIO SHELL
  // ==========================================================================
  return (
    <div className="min-h-screen lg:h-screen w-full bg-[#09090B] text-zinc-100 flex flex-col overflow-x-hidden lg:overflow-hidden select-none">
      {/* ==================================================================== */}
      {/* 1. CLEAN TOP STUDIO HEADER                                           */}
      {/* ==================================================================== */}
      <header className="shrink-0 bg-[#0D0E12] border-b border-white/10 px-4 py-2.5 z-30">
        <div className="max-w-[1800px] mx-auto flex flex-wrap items-center justify-between gap-3">
          {/* Brand SVG Aurora-Ribbon Logo + Title & Badge */}
          <div className="flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-xl border border-white/15 flex items-center justify-center shrink-0 shadow-inner"
              style={{
                background: `linear-gradient(135deg, ${hexToRgba(state.colors[0], 0.25)}, ${hexToRgba(
                  state.colors[1],
                  0.25
                )})`,
              }}
              aria-hidden="true"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                <defs>
                  <linearGradient id="auroraRibbonLogo" x1="2" y1="4" x2="22" y2="20" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor={state.colors[0]} />
                    <stop offset="50%" stopColor={state.colors[1]} />
                    <stop offset="100%" stopColor={state.colors[2]} />
                  </linearGradient>
                </defs>
                <path
                  d="M3 16C6.5 8 10.5 7 14 12C17.5 17 19.5 14 21 8"
                  stroke="url(#auroraRibbonLogo)"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />
                <path
                  d="M3 11C7 17 11 17.5 14.5 12.5C18 7.5 19.5 10 21 15"
                  stroke="url(#auroraRibbonLogo)"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  opacity="0.7"
                />
              </svg>
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-bold tracking-tight text-white">
                  AuroraMesh Studio
                </h1>
                <span className="hidden md:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-indigo-500/15 text-indigo-300 border border-indigo-400/25">
                  <Sparkles className="w-3 h-3" />
                  SaaS Hero &amp; Glassmorphism Lab
                </span>
              </div>
              <p className="text-[11px] font-mono text-zinc-400">
                HIGH-DPI VECTOR SILK RIBBONS • {fpsDisplay} FPS LIVE
              </p>
            </div>
          </div>

          {/* 3 Studio Workspace Tabs */}
          <nav
            aria-label="Studio Workspace Mode"
            className="flex items-center gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/10"
          >
            {WORKSPACE_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = state.workspaceMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    playFeedbackChime('select');
                    setState((prev) => ({ ...prev, workspaceMode: tab.id }));
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
                    active
                      ? 'bg-white text-zinc-950 font-semibold shadow-sm'
                      : 'text-zinc-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{tab.label}</span>
                  <span className="sm:hidden">{tab.label.split(' ')[0]}</span>
                </button>
              );
            })}
          </nav>

          {/* Header Actions: Sound Toggle, Download HD PNG, Export Hero JSX */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const next = !state.soundEnabled;
                setState((prev) => ({ ...prev, soundEnabled: next }));
                if (next) setTimeout(() => playFeedbackChime('select'), 15);
              }}
              aria-label={state.soundEnabled ? 'Mute UI chimes' : 'Enable UI chimes'}
              title={state.soundEnabled ? 'UI Audio Chimes: ON' : 'UI Audio Chimes: OFF'}
              className="p-2 rounded-xl bg-white/[0.06] hover:bg-white/12 border border-white/10 text-zinc-200 transition-colors cursor-pointer"
            >
              {state.soundEnabled ? (
                <Volume2 className="w-4 h-4 text-sky-400" />
              ) : (
                <VolumeX className="w-4 h-4 text-zinc-500" />
              )}
            </button>

            <button
              type="button"
              onClick={handleDownloadHdPng}
              className="px-3 py-2 rounded-xl bg-white/[0.07] hover:bg-white/14 border border-white/12 text-xs font-medium text-white flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden md:inline">Download HD PNG</span>
              <span className="md:hidden">PNG</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playFeedbackChime('select');
                setExportModalOpen(true);
              }}
              className="px-3.5 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-semibold flex items-center gap-1.5 shadow-[0_0_24px_rgba(99,102,241,0.4)] transition-all cursor-pointer"
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>Export Hero JSX</span>
            </button>
          </div>
        </div>
      </header>

      {/* Toast Notification Pill */}
      {toastMsg && (
        <div className="pointer-events-none fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-1.5 rounded-full bg-zinc-900/95 text-white border border-white/15 backdrop-blur-xl text-xs font-mono shadow-2xl whitespace-nowrap">
          {toastMsg}
        </div>
      )}

      {/* ==================================================================== */}
      {/* MAIN STUDIO WORKSPACE (CENTER STAGE + DOCKED RIGHT SIDEBAR)          */}
      {/* ==================================================================== */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        {/* ================================================================== */}
        {/* 2. CENTER STAGE (LIVE AURORA CANVAS + INTERACTIVE UI SHOWCASE)     */}
        {/* ================================================================== */}
        <main
          className="relative flex-1 min-h-[540px] lg:min-h-0 flex flex-col overflow-hidden"
          onMouseMove={handleStageMouseMove}
          onMouseLeave={handleStageMouseLeave}
        >
          {/* 60fps High-DPI Vector Silk Aurora & Volumetric Beam Canvas */}
          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full block pointer-events-none"
          />

          {/* MODE 1: SAAS HERO & GLASS SHOWCASE (DEFAULT VIEW) */}
          {state.workspaceMode === 'builder' && (
            <div className="relative z-10 flex-1 flex flex-col justify-between p-4 sm:p-6 overflow-y-auto">
              {/* Preview Layout Switcher Pill Above Stage */}
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div className="inline-flex items-center gap-1 p-1 rounded-full bg-black/55 backdrop-blur-xl border border-white/15 shadow-lg">
                  {PREVIEW_LAYOUTS.map((layout) => {
                    const active = state.previewLayout === layout.id;
                    return (
                      <button
                        key={layout.id}
                        type="button"
                        onClick={() => {
                          playFeedbackChime('select');
                          setState((prev) => ({ ...prev, previewLayout: layout.id }));
                        }}
                        className={`px-3 py-1 rounded-full text-xs font-medium transition-all cursor-pointer ${
                          active
                            ? 'bg-white text-zinc-950 font-semibold shadow-sm'
                            : 'text-zinc-200 hover:text-white'
                        }`}
                      >
                        {layout.label}
                      </button>
                    );
                  })}
                </div>

                <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-black/45 backdrop-blur-md border border-white/12 text-[11px] font-mono text-zinc-200">
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: state.colors[0] }}
                  />
                  <span>Blur {state.glassBlur}px</span>
                  <span className="opacity-40">•</span>
                  <span>Surface {state.glassOpacity}%</span>
                  <span className="opacity-40">•</span>
                  <span>Border {state.borderGlow}%</span>
                </div>
              </div>

              {/* ------------------------------------------------------------ */}
              {/* LAYOUT A: FULL SAAS HERO                                     */}
              {/* ------------------------------------------------------------ */}
              {state.previewLayout === 'hero' && (
                <div
                  className={`flex-1 max-w-5xl w-full mx-auto flex flex-col justify-between rounded-3xl border p-5 sm:p-8 transition-colors duration-300 ${
                    state.isLight
                      ? 'border-slate-900/12 text-slate-950'
                      : 'border-white/15 text-white'
                  }`}
                  style={{
                    backgroundColor: state.isLight
                      ? 'rgba(255, 255, 255, 0.22)'
                      : 'rgba(6, 7, 15, 0.24)',
                  }}
                >
                  {/* Top Glass Navbar Inside Preview */}
                  <div
                    style={glassSurfaceStyle}
                    className="flex items-center justify-between px-4 py-2.5 rounded-2xl border"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-bold text-white"
                        style={{
                          background: `linear-gradient(135deg, ${state.colors[0]}, ${state.colors[1]})`,
                        }}
                      >
                        A
                      </span>
                      <span className="text-xs sm:text-sm font-bold tracking-tight">
                        AetherOS
                      </span>
                    </div>

                    <div
                      className={`hidden md:flex items-center gap-6 text-xs font-medium ${
                        state.isLight ? 'text-slate-700' : 'text-zinc-300'
                      }`}
                    >
                      <span>Platform</span>
                      <span>Intelligence</span>
                      <span>Enterprise</span>
                    </div>

                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        state.isLight
                          ? 'bg-slate-950 text-white'
                          : 'bg-white text-slate-950'
                      }`}
                    >
                      Get Started
                    </span>
                  </div>

                  {/* Center Hero Copy & Dual Interactive CTA Buttons */}
                  <div className="my-auto py-8 sm:py-10 text-center max-w-3xl mx-auto">
                    {/* Announcement Pill */}
                    <div
                      style={glassSurfaceStyle}
                      className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-medium mb-6"
                    >
                      <span
                        className="w-2 h-2 rounded-full animate-pulse"
                        style={{ backgroundColor: state.colors[1] }}
                      />
                      <span>✨ New • Autonomous AI Workflow Engine v2.4</span>
                    </div>

                    {/* Crisp Editable Hero Headline */}
                    <h2
                      className="text-3xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight leading-[1.07] mb-4"
                      style={{ letterSpacing: '-0.03em' }}
                    >
                      {state.headline || 'Design Interfaces That Radiate Intelligence'}
                    </h2>

                    <p
                      className={`text-sm sm:text-base max-w-2xl mx-auto leading-relaxed mb-8 ${
                        state.isLight ? 'text-slate-700' : 'text-zinc-300'
                      }`}
                    >
                      {state.subheadline}
                    </p>

                    {/* Dual Interactive CTA Buttons */}
                    <div className="flex flex-wrap items-center justify-center gap-3.5">
                      <button
                        type="button"
                        onClick={() => playFeedbackChime('select')}
                        style={primaryCtaInlineStyle}
                        className={`px-6 py-3 rounded-full text-xs sm:text-sm font-semibold flex items-center gap-2 transition-all cursor-pointer ${primaryCtaClasses}`}
                      >
                        <span>Deploy Production Workspace</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => playFeedbackChime('select')}
                        style={glassSurfaceStyle}
                        className="px-6 py-3 rounded-full border text-xs sm:text-sm font-semibold transition-all hover:scale-[1.02] cursor-pointer"
                      >
                        Interactive Live Demo
                      </button>
                    </div>
                  </div>

                  {/* Floating Glassmorphic Product Metric Strip (3 Live Glass Cards) */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    {[
                      {
                        metric: '99.98% Uptime',
                        detail: 'Multi-region active-active mesh SLA',
                        icon: ShieldCheck,
                        accent: state.colors[0],
                      },
                      {
                        metric: '14ms Edge Latency',
                        detail: 'Global Anycast neural routing',
                        icon: Zap,
                        accent: state.colors[1],
                      },
                      {
                        metric: '+312% Conversion Lift',
                        detail: 'Verified across 1,400+ SaaS launches',
                        icon: BarChart3,
                        accent: state.colors[2],
                      },
                    ].map((card) => {
                      const CardIcon = card.icon;
                      return (
                        <div
                          key={card.metric}
                          style={glassSurfaceStyle}
                          className="p-4 rounded-2xl border transition-all duration-200"
                        >
                          <div className="flex items-center justify-between mb-2">
                            <span
                              className="w-7 h-7 rounded-lg flex items-center justify-center"
                              style={{
                                backgroundColor: hexToRgba(card.accent, 0.2),
                                color: card.accent,
                              }}
                            >
                              <CardIcon className="w-4 h-4" />
                            </span>
                            <span className="text-[10px] font-mono uppercase opacity-60">
                              LIVE TELEMETRY
                            </span>
                          </div>
                          <div className="text-lg sm:text-xl font-bold tracking-tight">
                            {card.metric}
                          </div>
                          <div
                            className={`text-xs mt-0.5 ${
                              state.isLight ? 'text-slate-600' : 'text-zinc-300/80'
                            }`}
                          >
                            {card.detail}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ------------------------------------------------------------ */}
              {/* LAYOUT B: BENTO GLASS FEATURE CARD                           */}
              {/* ------------------------------------------------------------ */}
              {state.previewLayout === 'bento' && (
                <div
                  className={`my-auto max-w-5xl w-full mx-auto grid grid-cols-1 md:grid-cols-12 gap-4 ${
                    state.isLight ? 'text-slate-950' : 'text-white'
                  }`}
                >
                  {/* Primary Hero Bento Tile */}
                  <div
                    style={glassSurfaceStyle}
                    className="md:col-span-7 p-6 sm:p-8 rounded-3xl border flex flex-col justify-between"
                  >
                    <div>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono uppercase bg-white/10 border border-white/15 mb-4">
                        <Sparkles className="w-3.5 h-3.5" style={{ color: state.colors[0] }} />
                        Bento Glass Architecture
                      </span>
                      <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight mb-3">
                        {state.headline}
                      </h2>
                      <p
                        className={`text-sm leading-relaxed mb-6 ${
                          state.isLight ? 'text-slate-700' : 'text-zinc-300'
                        }`}
                      >
                        {state.subheadline}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        style={primaryCtaInlineStyle}
                        className={`px-5 py-2.5 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${primaryCtaClasses}`}
                      >
                        <span>Launch Module</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-xs font-mono opacity-70">v2.4.0 READY</span>
                    </div>
                  </div>

                  {/* Secondary Stacked Glass Bento Cards */}
                  <div className="md:col-span-5 flex flex-col gap-4">
                    <div style={glassSurfaceStyle} className="p-5 rounded-3xl border flex-1">
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-xs font-mono uppercase opacity-75">
                          Edge Throughput
                        </span>
                        <Zap className="w-4 h-4" style={{ color: state.colors[1] }} />
                      </div>
                      <div className="text-3xl font-extrabold mb-3">14ms Latency</div>
                      <div className="flex items-end gap-1.5 h-12">
                        {[45, 72, 58, 92, 84, 100, 76, 95].map((bar, i) => (
                          <div
                            key={i}
                            className="flex-1 rounded-t-md"
                            style={{
                              height: `${bar}%`,
                              background: `linear-gradient(180deg, ${state.colors[0]}, ${state.colors[1]})`,
                            }}
                          />
                        ))}
                      </div>
                    </div>

                    <div style={glassSurfaceStyle} className="p-5 rounded-3xl border">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-2xl font-extrabold">+312% Lift</div>
                          <div className="text-xs opacity-75">
                            99.98% Uptime • Zero Cold Starts
                          </div>
                        </div>
                        <ShieldCheck className="w-8 h-8" style={{ color: state.colors[2] }} />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ------------------------------------------------------------ */}
              {/* LAYOUT C: MOBILE APP SPLASH                                  */}
              {/* ------------------------------------------------------------ */}
              {state.previewLayout === 'mobile' && (
                <div className="my-auto flex items-center justify-center py-2">
                  <div
                    style={glassSurfaceStyle}
                    className={`w-[320px] sm:w-[350px] rounded-[42px] border-2 p-6 flex flex-col justify-between min-h-[540px] ${
                      state.isLight ? 'text-slate-950' : 'text-white'
                    }`}
                  >
                    {/* Dynamic Island Notch */}
                    <div className="flex items-center justify-between text-[11px] font-mono opacity-80">
                      <span>9:41</span>
                      <div className="w-20 h-5 rounded-full bg-black/75" />
                      <span>5G • 100%</span>
                    </div>

                    <div className="my-auto py-6 text-center">
                      <div
                        className="w-14 h-14 rounded-2xl mx-auto mb-5 flex items-center justify-center text-white shadow-xl"
                        style={{
                          background: `linear-gradient(135deg, ${state.colors[0]}, ${state.colors[1]})`,
                        }}
                      >
                        <Sparkles className="w-7 h-7" />
                      </div>
                      <h3 className="text-2xl font-extrabold tracking-tight leading-snug mb-3">
                        {state.headline}
                      </h3>
                      <p
                        className={`text-xs leading-relaxed mb-6 ${
                          state.isLight ? 'text-slate-700' : 'text-zinc-300'
                        }`}
                      >
                        Real-time neural workflows and frosted glass UI crafted for iOS &amp; Android.
                      </p>

                      <div className="grid grid-cols-2 gap-2 text-left mb-6">
                        <div className="p-3 rounded-2xl bg-white/10 border border-white/15">
                          <div className="text-sm font-bold">99.98%</div>
                          <div className="text-[10px] opacity-75">Uptime SLA</div>
                        </div>
                        <div className="p-3 rounded-2xl bg-white/10 border border-white/15">
                          <div className="text-sm font-bold">14ms</div>
                          <div className="text-[10px] opacity-75">Edge Ping</div>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      style={primaryCtaInlineStyle}
                      className={`w-full py-3 rounded-2xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${primaryCtaClasses}`}
                    >
                      <span>Continue to Workspace</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* MODE 2: PURE KINETIC AURORA STAGE (DISTRACTION-FREE FULL VIEW) */}
          {state.workspaceMode === 'pure' && (
            <div className="relative z-10 flex-1 flex flex-col justify-between p-6">
              <div className="flex items-center justify-between">
                <div className="px-3.5 py-1.5 rounded-full bg-black/55 backdrop-blur-xl border border-white/15 text-xs font-mono text-white flex items-center gap-2">
                  <span
                    className="w-2 h-2 rounded-full animate-ping"
                    style={{ backgroundColor: state.colors[0] }}
                  />
                  <span>
                    PURE KINETIC AURORA STAGE •{' '}
                    {RIBBON_STYLES.find((r) => r.id === state.ribbonStyle)?.label.toUpperCase()}
                  </span>
                </div>
              </div>

              <div className="self-center flex items-center gap-2 px-4 py-2 rounded-full bg-black/65 backdrop-blur-xl border border-white/15 shadow-2xl">
                <button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  className="px-3 py-1 rounded-full bg-white text-zinc-950 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{isPlaying ? 'Pause' : 'Play'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleRandomizePalette}
                  className="px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                >
                  <Wand2 className="w-3.5 h-3.5 text-pink-400" />
                  <span>Randomize Palette</span>
                </button>
              </div>
            </div>
          )}

          {/* MODE 3: BRAND GLASS & CSS TOKEN KIT */}
          {state.workspaceMode === 'tokens' && (
            <div className="relative z-10 flex-1 overflow-y-auto p-5 sm:p-8">
              <div className="max-w-5xl mx-auto space-y-6">
                <div
                  style={glassSurfaceStyle}
                  className={`p-6 rounded-3xl border ${
                    state.isLight ? 'text-slate-950' : 'text-white'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                    <div>
                      <h2 className="text-xl font-bold tracking-tight">
                        Brand Glass &amp; CSS Design Token System
                      </h2>
                      <p className="text-xs opacity-75 mt-0.5">
                        Click any token card to copy its production CSS custom property
                      </p>
                    </div>
                    <span className="px-3 py-1 rounded-full text-xs font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                      WCAG AA CONTRAST VERIFIED
                    </span>
                  </div>

                  {/* Color Swatch Token Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                    {state.colors.map((hex, i) => {
                      const tokenName = `--aurora-ribbon-${i + 1}: ${hex};`;
                      return (
                        <button
                          key={i}
                          type="button"
                          onClick={() => handleCopyText(tokenName, `color-${i}`)}
                          className="p-4 rounded-2xl border border-white/15 bg-black/25 hover:bg-black/40 text-left transition-all cursor-pointer group"
                        >
                          <div
                            className="h-14 w-full rounded-xl mb-3 shadow-inner border border-white/20"
                            style={{ backgroundColor: hex }}
                          />
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-mono font-semibold text-white">
                              {hex}
                            </span>
                            <span className="text-[11px] font-mono text-indigo-300">
                              {copiedKey === `color-${i}` ? 'Copied!' : 'Copy CSS'}
                            </span>
                          </div>
                          <div className="text-[11px] font-mono text-zinc-400 mt-1">
                            --aurora-ribbon-{i + 1}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Glass Surface, Blur & Specular Elevation Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {[
                      {
                        title: 'Backdrop Blur Token',
                        val: `${state.glassBlur}px`,
                        css: `backdrop-filter: blur(${state.glassBlur}px);`,
                      },
                      {
                        title: 'Surface Tint Opacity',
                        val: `${state.glassOpacity}%`,
                        css: `background: rgba(255, 255, 255, ${(state.glassOpacity / 100).toFixed(2)});`,
                      },
                      {
                        title: 'Specular Border Shine',
                        val: `${state.borderGlow}%`,
                        css: `border: 1px solid rgba(255, 255, 255, ${(state.borderGlow / 100).toFixed(2)});`,
                      },
                    ].map((tok, idx) => (
                      <button
                        key={tok.title}
                        type="button"
                        onClick={() => handleCopyText(tok.css, `glass-${idx}`)}
                        style={glassSurfaceStyle}
                        className="p-4 rounded-2xl border text-left transition-transform hover:scale-[1.01] cursor-pointer"
                      >
                        <div className="text-xs font-mono uppercase opacity-70">{tok.title}</div>
                        <div className="text-2xl font-extrabold my-1">{tok.val}</div>
                        <div className="text-[11px] font-mono opacity-80 truncate">{tok.css}</div>
                        <div className="text-[11px] font-mono text-indigo-400 mt-2">
                          {copiedKey === `glass-${idx}` ? '✓ Copied to clipboard' : 'Click to copy'}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>

        {/* ================================================================== */}
        {/* 3. CLEAN DOCKED RIGHT INSPECTOR SIDEBAR (NO OVERLAPPING FLOATS)     */}
        {/* ================================================================== */}
        <aside className="w-full lg:w-[376px] shrink-0 bg-[#0D0E12] border-t lg:border-t-0 lg:border-l border-white/10 overflow-y-auto p-4 space-y-5">
          {/* SECTION 1: CURATED BRAND THEMES (6 CLICKABLE CARDS WITH COLOR DOTS) */}
          <section>
            <div className="flex items-center justify-between mb-2.5">
              <h2 className="text-xs font-mono uppercase tracking-wider font-semibold text-zinc-300 flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-indigo-400" />
                <span>Curated Brand Themes</span>
              </h2>
              <span className="text-[11px] font-mono text-zinc-500">6 PRESETS</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
              {BRAND_THEMES.map((theme) => {
                const selected = state.themeId === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => {
                      playFeedbackChime('preset');
                      setState((prev) => ({
                        ...prev,
                        themeId: theme.id,
                        isLight: theme.isLight,
                        bg: theme.bg,
                        bgSecondary: theme.bgSecondary,
                        colors: [...theme.colors],
                      }));
                    }}
                    className={`w-full px-3 py-2.5 rounded-xl border flex items-center justify-between text-left transition-all cursor-pointer ${
                      selected
                        ? 'bg-indigo-500/15 border-indigo-400/60 text-white shadow-sm'
                        : 'bg-white/[0.03] border-white/10 text-zinc-300 hover:bg-white/[0.07] hover:border-white/20'
                    }`}
                  >
                    <div className="min-w-0 pr-2">
                      <div className="text-xs font-semibold truncate">{theme.name}</div>
                      <div className="text-[10px] font-mono text-zinc-400">{theme.badge}</div>
                    </div>

                    {/* Color Dots */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      {theme.colors.map((dotColor, idx) => (
                        <span
                          key={idx}
                          className="w-3.5 h-3.5 rounded-full border border-white/25 shadow-sm"
                          style={{ backgroundColor: dotColor }}
                        />
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <hr className="border-white/10" />

          {/* SECTION 2: FROSTED GLASS & HERO CUSTOMIZER */}
          <section className="space-y-3.5">
            <h2 className="text-xs font-mono uppercase tracking-wider font-semibold text-zinc-300 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-pink-400" />
              <span>Frosted Glass &amp; Hero Customizer</span>
            </h2>

            {/* Editable Hero Headline Input */}
            <div>
              <label
                htmlFor="hero-headline-input"
                className="block text-[11px] font-medium text-zinc-400 mb-1"
              >
                Hero Headline Copy
              </label>
              <input
                id="hero-headline-input"
                type="text"
                value={state.headline}
                onChange={(e) =>
                  setState((prev) => ({ ...prev, headline: e.target.value }))
                }
                placeholder="Enter SaaS hero headline..."
                className="w-full px-3 py-2 rounded-xl bg-white/[0.05] border border-white/12 focus:border-indigo-400 focus:outline-none text-xs text-white"
              />
            </div>

            {/* CTA Style Selector */}
            <div>
              <span className="block text-[11px] font-medium text-zinc-400 mb-1.5">
                Primary CTA Button Style
              </span>
              <div className="grid grid-cols-1 gap-1.5">
                {CTA_STYLES.map((cta) => {
                  const active = state.ctaStyle === cta.id;
                  return (
                    <button
                      key={cta.id}
                      type="button"
                      onClick={() => {
                        playFeedbackChime('select');
                        setState((prev) => ({ ...prev, ctaStyle: cta.id }));
                      }}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-medium text-left flex items-center justify-between transition-all cursor-pointer ${
                        active
                          ? 'bg-white text-zinc-950 border-white font-semibold'
                          : 'bg-white/[0.03] border-white/10 text-zinc-300 hover:bg-white/[0.07]'
                      }`}
                    >
                      <span>{cta.label}</span>
                      {active && <Check className="w-3.5 h-3.5" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Glass Backdrop Blur Slider (8px to 40px) */}
            <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10">
              <div className="flex justify-between text-xs mb-1">
                <span className="text-zinc-300">Glass Backdrop Blur</span>
                <span className="font-mono text-indigo-300">{state.glassBlur}px</span>
              </div>
              <input
                type="range"
                min={8}
                max={40}
                step={1}
                value={state.glassBlur}
                onChange={(e) =>
                  setState((prev) => ({ ...prev, glassBlur: Number(e.target.value) }))
                }
                className="w-full accent-indigo-400 cursor-pointer"
              />
            </div>

            {/* Glass Surface Opacity Slider */}
            <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10">
              <div className="flex justify-between text-xs mb-1">
                <span className="text-zinc-300">Glass Surface Opacity</span>
                <span className="font-mono text-pink-300">{state.glassOpacity}%</span>
              </div>
              <input
                type="range"
                min={4}
                max={45}
                step={1}
                value={state.glassOpacity}
                onChange={(e) =>
                  setState((prev) => ({ ...prev, glassOpacity: Number(e.target.value) }))
                }
                className="w-full accent-pink-400 cursor-pointer"
              />
            </div>

            {/* Specular Border Glow Slider */}
            <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10">
              <div className="flex justify-between text-xs mb-1">
                <span className="text-zinc-300">Specular Border Glow</span>
                <span className="font-mono text-sky-300">{state.borderGlow}%</span>
              </div>
              <input
                type="range"
                min={10}
                max={100}
                step={2}
                value={state.borderGlow}
                onChange={(e) =>
                  setState((prev) => ({ ...prev, borderGlow: Number(e.target.value) }))
                }
                className="w-full accent-sky-400 cursor-pointer"
              />
            </div>
          </section>

          <hr className="border-white/10" />

          {/* SECTION 3: KINETIC AURORA RIBBON CONTROLS */}
          <section className="space-y-3.5 pb-2">
            <h2 className="text-xs font-mono uppercase tracking-wider font-semibold text-zinc-300 flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-sky-400" />
              <span>Kinetic Aurora Ribbon Controls</span>
            </h2>

            {/* Ribbon Style Selector */}
            <div className="grid grid-cols-1 gap-1.5">
              {RIBBON_STYLES.map((rs) => {
                const active = state.ribbonStyle === rs.id;
                return (
                  <button
                    key={rs.id}
                    type="button"
                    onClick={() => {
                      playFeedbackChime('select');
                      setState((prev) => ({ ...prev, ribbonStyle: rs.id }));
                    }}
                    className={`px-3 py-2 rounded-xl border text-xs font-medium flex items-center justify-between transition-all cursor-pointer ${
                      active
                        ? 'bg-indigo-500/20 border-indigo-400/60 text-white font-semibold'
                        : 'bg-white/[0.03] border-white/10 text-zinc-300 hover:bg-white/[0.07]'
                    }`}
                  >
                    <span>{rs.label}</span>
                    <span
                      className={`w-2 h-2 rounded-full ${
                        active ? 'bg-indigo-400' : 'bg-zinc-600'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            {/* Flow Speed Slider (0.2x to 2.5x) */}
            <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10">
              <div className="flex justify-between text-xs mb-1">
                <span className="text-zinc-300">Ribbon Flow Speed</span>
                <span className="font-mono text-emerald-300">
                  {state.flowSpeed.toFixed(1)}x
                </span>
              </div>
              <input
                type="range"
                min={0.2}
                max={2.5}
                step={0.1}
                value={state.flowSpeed}
                onChange={(e) =>
                  setState((prev) => ({ ...prev, flowSpeed: Number(e.target.value) }))
                }
                className="w-full accent-emerald-400 cursor-pointer"
              />
            </div>

            {/* Play/Pause + Randomize Palette + Reset Row */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  playFeedbackChime('select');
                  setIsPlaying((p) => !p);
                }}
                className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/12 text-xs font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-3.5 h-3.5 text-amber-400" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Play</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleRandomizePalette}
                className="flex-1 px-3 py-2 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/40 text-xs font-semibold text-indigo-200 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Wand2 className="w-3.5 h-3.5 text-pink-400" />
                <span>Randomize Palette</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playFeedbackChime('select');
                  setState(DEFAULT_STATE);
                  setIsPlaying(true);
                  showToast('Restored default Stripe Indigo & Magenta studio');
                }}
                title="Reset Studio Defaults"
                className="p-2 rounded-xl bg-white/[0.05] hover:bg-white/12 border border-white/10 text-zinc-300 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </section>
        </aside>
      </div>

      {/* ==================================================================== */}
      {/* 4. EXPORT HERO JSX & CSS TOKENS MODAL                                */}
      {/* ==================================================================== */}
      {exportModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setExportModalOpen(false)}
        >
          <div
            className="w-full max-w-3xl rounded-2xl bg-[#111217] border border-white/15 text-white p-5 sm:p-6 shadow-2xl flex flex-col max-h-[88vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center">
                  <Code2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold">Export Production Hero &amp; Glass Code</h3>
                  <p className="text-xs font-mono text-zinc-400">
                    {state.colors.join(' • ')} • Blur {state.glassBlur}px
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopyText(activeExportCode, 'modal')}
                  className="px-4 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  {copiedKey === 'modal' ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Copy Code</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setExportModalOpen(false)}
                  className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-mono cursor-pointer"
                >
                  CLOSE
                </button>
              </div>
            </div>

            {/* 2 Export Tabs */}
            <div className="flex items-center gap-1 p-1 rounded-xl bg-white/5 border border-white/10 my-4 self-start">
              <button
                type="button"
                onClick={() => {
                  setExportTab('jsx');
                  setCopiedKey(null);
                }}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  exportTab === 'jsx'
                    ? 'bg-white text-zinc-950 font-semibold'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                Complete React + Tailwind Hero JSX
              </button>
              <button
                type="button"
                onClick={() => {
                  setExportTab('css');
                  setCopiedKey(null);
                }}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  exportTab === 'css'
                    ? 'bg-white text-zinc-950 font-semibold'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                Glassmorphism &amp; Gradient CSS Tokens
              </button>
            </div>

            <div className="flex-1 overflow-auto rounded-xl border border-white/12 bg-[#08090C] text-emerald-300 p-4">
              <pre className="font-mono text-xs leading-relaxed whitespace-pre overflow-x-auto select-all">
                {activeExportCode}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}