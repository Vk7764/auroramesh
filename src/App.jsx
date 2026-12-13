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
  EyeOff,
  Shuffle,
  Move,
  Layers,
} from 'lucide-react';

// ============================================================================
// CONSTANTS, PALETTES & DEFAULT ORB TOPOLOGY
// ============================================================================

const STORAGE_KEY = 'auroramesh_studio_state_v1';
const BUFFER_W = 128;
const BUFFER_H = 84;

const CURATED_PALETTES = [
  {
    id: 'stripe-sunset',
    name: 'Stripe Sunset & Indigo',
    isLight: false,
    colors: ['#6366F1', '#EC4899', '#F59E0B', '#38BDF8', '#1E1B4B'],
  },
  {
    id: 'linear-aurora',
    name: 'Linear Midnight Aurora',
    isLight: false,
    colors: ['#09090B', '#4F46E5', '#06B6D4', '#10B981', '#312E81'],
  },
  {
    id: 'openai-velvet',
    name: 'OpenAI Velvet Coral',
    isLight: false,
    colors: ['#18181B', '#F43F5E', '#FB923C', '#A855F7', '#3B0764'],
  },
  {
    id: 'vercel-cyan',
    name: 'Vercel Cosmic Cyan',
    isLight: false,
    colors: ['#020617', '#0EA5E9', '#2563EB', '#14B8A6', '#0F172A'],
  },
  {
    id: 'editorial-peach',
    name: 'Warm Editorial Peach',
    isLight: true,
    colors: ['#FFF7ED', '#FB7185', '#FBBF24', '#C084FC', '#FED7AA'],
  },
  {
    id: 'emerald-bio',
    name: 'Emerald Bioluminescence',
    isLight: false,
    colors: ['#042F2E', '#10B981', '#34D399', '#0284C7', '#064E3B'],
  },
];

const INITIAL_ORBS = [
  { id: 0, x: 0.22, y: 0.28, vx: 0.35, vy: 0.25, radius: 0.56, phase: 0.2 },
  { id: 1, x: 0.76, y: 0.26, vx: -0.28, vy: 0.32, radius: 0.54, phase: 1.7 },
  { id: 2, x: 0.52, y: 0.68, vx: 0.24, vy: -0.34, radius: 0.58, phase: 3.1 },
  { id: 3, x: 0.82, y: 0.74, vx: -0.31, vy: -0.22, radius: 0.52, phase: 4.4 },
  { id: 4, x: 0.18, y: 0.76, vx: 0.27, vy: -0.29, radius: 0.62, phase: 5.5 },
];

const SHADER_MODES = [
  { id: 'mesh', label: 'Stripe Liquid Mesh' },
  { id: 'aurora', label: 'Linear Silk Aurora Ribbons' },
  { id: 'metaball', label: 'Organic Metaball Lava' },
];

// ============================================================================
// COLOR PARSING & PIXEL BUFFER RENDERING ENGINE (ZERO-BANDING 60FPS)
// ============================================================================

function hexToRgb(hex) {
  const clean = (hex || '#6366F1').replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0');
  const num = parseInt(full, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

/**
 * Computes relative perceived luminance (0..1) of the 5 palette colors
 * so SaaS Hero text automatically selects crisp contrast.
 */
function isPaletteLight(colors) {
  let sum = 0;
  for (const hex of colors) {
    const { r, g, b } = hexToRgb(hex);
    sum += (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  }
  return sum / colors.length > 0.64;
}

/**
 * Core 60fps shader evaluator writing directly into a Uint8ClampedArray ImageData buffer.
 * Shared by both the live viewport buffer (128x84) and high-res snapshot generator!
 */
function renderShaderToBuffer(imageData, width, height, params) {
  const { mode, colors, orbs, softness, simTime } = params;
  const data = imageData.data;
  const rgbList = colors.map(hexToRgb);

  // Base background anchor color (orb 4 or deepest tone)
  const bgRgb = rgbList[4] || rgbList[0];

  // Softness controls Gaussian/inverse-distance falloff exponent
  const spread = Math.max(0.28, softness);
  const invTwoSigmaSq = 1.0 / (2.0 * spread * spread * 0.26);

  if (mode === 'mesh') {
    // 1. STRIPE LIQUID MESH: Smooth multi-orb Gaussian field + silk domain warp
    const ox = new Float32Array(5);
    const oy = new Float32Array(5);
    const rArr = new Float32Array(5);
    const gArr = new Float32Array(5);
    const bArr = new Float32Array(5);

    for (let i = 0; i < 5; i++) {
      ox[i] = orbs[i].x;
      oy[i] = orbs[i].y;
      rArr[i] = rgbList[i].r;
      gArr[i] = rgbList[i].g;
      bArr[i] = rgbList[i].b;
    }

    let ptr = 0;
    for (let py = 0; py < height; py++) {
      const ny = py / (height - 1);
      const warpXBase = Math.sin(ny * 4.2 + simTime * 0.7) * 0.045;

      for (let px = 0; px < width; px++) {
        const nx = px / (width - 1);

        // Subtle fluid curl distortion so mesh feels like liquid silk
        const u = nx + warpXBase + Math.cos(ny * 3.1 - simTime * 0.5) * 0.025;
        const v = ny + Math.sin(nx * 3.6 + simTime * 0.6) * 0.035;

        let totalW = 0.08;
        let accR = bgRgb.r * 0.08;
        let accG = bgRgb.g * 0.08;
        let accB = bgRgb.b * 0.08;

        for (let i = 0; i < 5; i++) {
          const dx = u - ox[i];
          const dy = v - oy[i];
          const d2 = dx * dx + dy * dy;
          // Fast smooth Gaussian falloff
          const w = Math.exp(-d2 * invTwoSigmaSq);
          totalW += w;
          accR += rArr[i] * w;
          accG += gArr[i] * w;
          accB += bArr[i] * w;
        }

        const invW = 1.0 / totalW;
        data[ptr] = accR * invW;
        data[ptr + 1] = accG * invW;
        data[ptr + 2] = accB * invW;
        data[ptr + 3] = 255;
        ptr += 4;
      }
    }
  } else if (mode === 'aurora') {
    // 2. LINEAR SILK AURORA RIBBONS: Flowing northern-lights harmonic curtains
    const deepBg = rgbList[0];
    let ptr = 0;

    for (let py = 0; py < height; py++) {
      const ny = py / (height - 1);

      for (let px = 0; px < width; px++) {
        const nx = px / (width - 1);

        // Start with deep cosmic backdrop
        let r = deepBg.r * 0.85;
        let g = deepBg.g * 0.85;
        let b = deepBg.b * 0.85;

        // Layer 4 flowing harmonic silk ribbons driven by orb positions & time
        for (let band = 0; band < 4; band++) {
          const orb = orbs[band + 1] || orbs[band];
          const col = rgbList[band + 1] || rgbList[band];

          const freq = 2.4 + band * 0.9;
          const speed = (0.65 + band * 0.22) * (band % 2 === 0 ? 1 : -1);
          const centerY =
            orb.y * 0.65 +
            0.18 +
            Math.sin(nx * freq + simTime * speed + orb.phase) * 0.14 +
            Math.cos(nx * (freq * 1.7) - simTime * 0.5) * 0.06;

          const distY = Math.abs(ny - centerY);
          const ribbonThickness = (0.06 + spread * 0.14) * (1.0 + 0.3 * Math.sin(nx * 5 + band));
          const intensity =
            Math.exp(-(distY * distY) / (ribbonThickness * ribbonThickness)) *
            (0.65 + 0.35 * Math.sin(nx * 3.2 - simTime * 0.8 + band * 1.4));

          // Additive silk screen blend
          r = r + col.r * intensity * 0.72;
          g = g + col.g * intensity * 0.72;
          b = b + col.b * intensity * 0.72;
        }

        data[ptr] = r > 255 ? 255 : r;
        data[ptr + 1] = g > 255 ? 255 : g;
        data[ptr + 2] = b > 255 ? 255 : b;
        data[ptr + 3] = 255;
        ptr += 4;
      }
    }
  } else {
    // 3. ORGANIC METABALL LAVA: Crisp-edged morphing radial color blobs
    const baseCol = rgbList[4] || rgbList[0];
    let ptr = 0;

    for (let py = 0; py < height; py++) {
      const ny = py / (height - 1);

      for (let px = 0; px < width; px++) {
        const nx = px / (width - 1);

        let field = 0;
        let accR = 0;
        let accG = 0;
        let accB = 0;

        for (let i = 0; i < 5; i++) {
          const orb = orbs[i];
          const col = rgbList[i];
          const dx = (nx - orb.x) * 1.35; // Aspect compensation
          const dy = ny - orb.y;
          const d2 = dx * dx + dy * dy + 0.004;
          const radiusSq = (0.045 + spread * 0.075) * (0.9 + 0.15 * Math.sin(simTime + i));
          const contrib = radiusSq / d2;

          field += contrib;
          accR += col.r * contrib;
          accG += col.g * contrib;
          accB += col.b * contrib;
        }

        // Smooth threshold transition between backdrop and merged metaball membrane
        const t = Math.max(0, Math.min(1, (field - 0.85) * 1.65));
        const smoothT = t * t * (3 - 2 * t);
        const invField = field > 0.0001 ? 1.0 / field : 0;

        const blobR = accR * invField;
        const blobG = accG * invField;
        const blobB = accB * invField;

        // Subtle rim specular highlight along metaball boundary
        const rim = Math.exp(-Math.pow((field - 1.15) * 3.2, 2)) * 36;

        data[ptr] = Math.min(255, baseCol.r * (1 - smoothT) + blobR * smoothT + rim);
        data[ptr + 1] = Math.min(255, baseCol.g * (1 - smoothT) + blobG * smoothT + rim);
        data[ptr + 2] = Math.min(255, baseCol.b * (1 - smoothT) + blobB * smoothT + rim);
        data[ptr + 3] = 255;
        ptr += 4;
      }
    }
  }
}

// ============================================================================
// MAIN APPLICATION COMPONENT
// ============================================================================

export default function App() {
  // Load persisted studio state safely
  const [state, setState] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          shaderMode: ['mesh', 'aurora', 'metaball'].includes(parsed.shaderMode)
            ? parsed.shaderMode
            : 'mesh',
          colors:
            Array.isArray(parsed.colors) && parsed.colors.length === 5
              ? parsed.colors
              : CURATED_PALETTES[0].colors,
          orbs:
            Array.isArray(parsed.orbs) && parsed.orbs.length === 5
              ? parsed.orbs
              : INITIAL_ORBS,
          flowSpeed: typeof parsed.flowSpeed === 'number' ? parsed.flowSpeed : 1.0,
          softness: typeof parsed.softness === 'number' ? parsed.softness : 0.95,
          grainIntensity: typeof parsed.grainIntensity === 'number' ? parsed.grainIntensity : 14,
          magneticForce: typeof parsed.magneticForce === 'number' ? parsed.magneticForce : 0.45,
          showHeroOverlay:
            parsed.showHeroOverlay !== undefined ? parsed.showHeroOverlay : true,
          soundEnabled: parsed.soundEnabled !== undefined ? parsed.soundEnabled : true,
        };
      }
    } catch {
      // Fallback to defaults
    }
    return {
      shaderMode: 'mesh',
      colors: [...CURATED_PALETTES[0].colors],
      orbs: INITIAL_ORBS.map((o) => ({ ...o })),
      flowSpeed: 1.0,
      softness: 0.95,
      grainIntensity: 14,
      magneticForce: 0.45,
      showHeroOverlay: true,
      soundEnabled: true,
    };
  });

  // Persist key settings to localStorage (debounced slightly for smooth dragging)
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

  // Transient UI states
  const [isPlaying, setIsPlaying] = useState(true);
  const [showNodes, setShowNodes] = useState(true);
  const [isCanvasHovering, setIsCanvasHovering] = useState(false);
  const [pureArtMode, setPureArtMode] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [draggingOrbIdx, setDraggingOrbIdx] = useState(null);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportTab, setExportTab] = useState('jsx'); // 'jsx' | 'css'
  const [copiedCode, setCopiedCode] = useState(false);
  const [toastMsg, setToastMsg] = useState(null);

  // Refs for 60fps canvas loop, offscreen buffer, film grain pattern, and audio
  const displayCanvasRef = useRef(null);
  const offscreenCanvasRef = useRef(null);
  const offscreenImgRef = useRef(null);
  const grainCanvasRef = useRef(null);
  const audioCtxRef = useRef(null);

  // Mutable simulation refs for zero-re-render 60fps physics
  const simRef = useRef({
    orbs: state.orbs.map((o) => ({ ...o })),
    simTime: 0,
    lastFrameMs: performance.now(),
    pointer: { x: 0.5, y: 0.5, active: false },
    draggingIdx: null,
  });

  const latestStateRef = useRef(state);
  latestStateRef.current = state;
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;

  // Keep mutable orbs synced when user resets or loads state
  useEffect(() => {
    if (simRef.current.draggingIdx === null) {
      simRef.current.orbs = state.orbs.map((o) => ({ ...o }));
    }
  }, [state.orbs]);

  const lightModeActive = useMemo(() => isPaletteLight(state.colors), [state.colors]);

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2400);
  }, []);

  // ==========================================================================
  // WEB AUDIO API ETHEREAL AMBIENT HARMONIC CHIME SYNTHESIZER
  // ==========================================================================
  const playHarmonicChime = useCallback((variant = 'chime') => {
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
      const chords = {
        chime: [523.25, 659.25, 783.99, 1046.5], // C5 major shimmer
        randomize: [440, 554.37, 659.25, 880], // A4 major ethereal swell
        export: [587.33, 739.99, 880, 1174.66], // D5 crystalline bell
        tick: [698.46, 1046.5], // Soft fifth
      };
      const freqs = chords[variant] || chords.chime;

      freqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.035);

        gain.gain.setValueAtTime(0.0001, now + idx * 0.035);
        gain.gain.linearRampToValueAtTime(0.035 / (idx * 0.4 + 1), now + idx * 0.035 + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.035 + 0.65);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.035);
        osc.stop(now + idx * 0.035 + 0.7);
      });
    } catch {
      // Ignore blocked audio contexts
    }
  }, []);

  // ==========================================================================
  // INITIALIZE OFFSCREEN PIXEL BUFFER & TILEABLE PROCEDURAL FILM GRAIN
  // ==========================================================================
  useEffect(() => {
    const off = document.createElement('canvas');
    off.width = BUFFER_W;
    off.height = BUFFER_H;
    offscreenCanvasRef.current = off;
    const offCtx = off.getContext('2d');
    offscreenImgRef.current = offCtx.createImageData(BUFFER_W, BUFFER_H);

    // Pre-bake a tileable 160x160 monochrome noise texture for ultra-fast 60fps grain
    const gCanvas = document.createElement('canvas');
    gCanvas.width = 160;
    gCanvas.height = 160;
    const gCtx = gCanvas.getContext('2d');
    const gImg = gCtx.createImageData(160, 160);
    const gData = gImg.data;
    for (let i = 0; i < gData.length; i += 4) {
      const val = Math.floor(Math.random() * 255);
      gData[i] = val;
      gData[i + 1] = val;
      gData[i + 2] = val;
      gData[i + 3] = 36;
    }
    gCtx.putImageData(gImg, 0, 0);
    grainCanvasRef.current = gCanvas;
  }, []);

  // ==========================================================================
  // 60FPS MAIN FLUID SHADER RENDER & ORB PHYSICS LOOP
  // ==========================================================================
  useEffect(() => {
    let rafId;

    const tick = (nowMs) => {
      const canvas = displayCanvasRef.current;
      const offCanvas = offscreenCanvasRef.current;
      const offImg = offscreenImgRef.current;

      if (!canvas || !offCanvas || !offImg) {
        rafId = requestAnimationFrame(tick);
        return;
      }

      const sim = simRef.current;
      const dt = Math.min(0.05, (nowMs - sim.lastFrameMs) / 1000);
      sim.lastFrameMs = nowMs;

      const st = latestStateRef.current;
      const playing = isPlayingRef.current;

      // 1. Update Fluid Orb Positions (Organic Lissajous drift + Cursor Magnetism)
      if (playing && st.flowSpeed > 0) {
        sim.simTime += dt * st.flowSpeed;
        for (let i = 0; i < sim.orbs.length; i++) {
          if (sim.draggingIdx === i) continue;
          const orb = sim.orbs[i];
          const init = INITIAL_ORBS[i];

          // Smooth organic harmonic drift around home basin
          const targetX =
            init.x +
            Math.sin(sim.simTime * (0.55 + i * 0.08) + orb.phase) * 0.19 +
            Math.cos(sim.simTime * 0.31 - i) * 0.07;
          const targetY =
            init.y +
            Math.cos(sim.simTime * (0.48 + i * 0.09) + orb.phase * 1.3) * 0.19 +
            Math.sin(sim.simTime * 0.27 + i) * 0.07;

          let finalX = targetX;
          let finalY = targetY;

          // Interactive cursor magnetic pull
          if (sim.pointer.active && st.magneticForce > 0) {
            const dx = sim.pointer.x - orb.x;
            const dy = sim.pointer.y - orb.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 0.65) {
              const pull = (1 - dist / 0.65) * st.magneticForce * 0.24;
              finalX += dx * pull;
              finalY += dy * pull;
            }
          }

          orb.x += (Math.max(0.04, Math.min(0.96, finalX)) - orb.x) * Math.min(1, dt * 4.5);
          orb.y += (Math.max(0.04, Math.min(0.96, finalY)) - orb.y) * Math.min(1, dt * 4.5);
        }
      } else if (sim.pointer.active && st.magneticForce > 0 && sim.draggingIdx === null) {
        // Gentle magnetic response even when paused
        for (let i = 0; i < sim.orbs.length; i++) {
          const orb = sim.orbs[i];
          const base = st.orbs[i];
          const dx = sim.pointer.x - base.x;
          const dy = sim.pointer.y - base.y;
          const dist = Math.hypot(dx, dy);
          const pull = dist < 0.6 ? (1 - dist / 0.6) * st.magneticForce * 0.15 : 0;
          orb.x += (base.x + dx * pull - orb.x) * Math.min(1, dt * 6);
          orb.y += (base.y + dy * pull - orb.y) * Math.min(1, dt * 6);
        }
      }

      // 2. Render Shader onto Fast Offscreen Buffer (128x84)
      renderShaderToBuffer(offImg, BUFFER_W, BUFFER_H, {
        mode: st.shaderMode,
        colors: st.colors,
        orbs: sim.orbs,
        softness: st.softness,
        simTime: sim.simTime,
      });

      const offCtx = offCanvas.getContext('2d');
      offCtx.putImageData(offImg, 0, 0);

      // 3. Upscale onto Full-Viewport Canvas with High-Quality Bicubic Smoothing
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      const targetW = Math.max(320, Math.floor(rect.width * dpr));
      const targetH = Math.max(240, Math.floor(rect.height * dpr));

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.clearRect(0, 0, targetW, targetH);
      ctx.drawImage(offCanvas, 0, 0, targetW, targetH);

      // 4. Layer Tactile Film Grain Noise Overlay
      if (st.grainIntensity > 0 && grainCanvasRef.current) {
        ctx.save();
        ctx.globalAlpha = (st.grainIntensity / 40) * 0.55;
        ctx.globalCompositeOperation = 'overlay';
        const pat = ctx.createPattern(grainCanvasRef.current, 'repeat');
        if (pat) {
          // Subtle animated film-grain jitter when playing
          const jx = playing ? Math.floor(Math.random() * 80) : 0;
          const jy = playing ? Math.floor(Math.random() * 80) : 0;
          ctx.translate(jx, jy);
          ctx.fillStyle = pat;
          ctx.fillRect(-jx, -jy, targetW + 80, targetH + 80);
        }
        ctx.restore();
      }

      rafId = requestAnimationFrame(tick);
    };

    simRef.current.lastFrameMs = performance.now();
    rafId = requestAnimationFrame(tick);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  // ==========================================================================
  // DIRECT-MANIPULATION COLOR ORB DRAG & POINTER HANDLERS
  // ==========================================================================
  const updatePointerNormalized = useCallback((clientX, clientY) => {
    const canvas = displayCanvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const nx = Math.max(0.02, Math.min(0.98, (clientX - rect.left) / rect.width));
    const ny = Math.max(0.02, Math.min(0.98, (clientY - rect.top) / rect.height));
    simRef.current.pointer = { x: nx, y: ny, active: true };
    return { nx, ny };
  }, []);

  const handleStagePointerMove = useCallback(
    (e) => {
      const pos = updatePointerNormalized(e.clientX, e.clientY);
      if (!pos) return;
      if (simRef.current.draggingIdx !== null) {
        const idx = simRef.current.draggingIdx;
        simRef.current.orbs[idx].x = pos.nx;
        simRef.current.orbs[idx].y = pos.ny;
      }
    },
    [updatePointerNormalized]
  );

  const handleOrbPointerDown = useCallback((e, idx) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    simRef.current.draggingIdx = idx;
    setDraggingOrbIdx(idx);
    playHarmonicChime('tick');
  }, [playHarmonicChime]);

  const handleStagePointerUp = useCallback(() => {
    if (simRef.current.draggingIdx !== null) {
      const updated = simRef.current.orbs.map((o) => ({ ...o }));
      simRef.current.draggingIdx = null;
      setDraggingOrbIdx(null);
      setState((prev) => ({ ...prev, orbs: updated }));
    }
  }, []);

  // ==========================================================================
  // RANDOMIZE HARMONIOUS PALETTE & ACTIONS
  // ==========================================================================
  const handleRandomizeColors = useCallback(() => {
    playHarmonicChime('randomize');
    const baseHue = Math.floor(Math.random() * 360);
    const isDarkBase = Math.random() > 0.22;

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

    const generated = [
      hslToHex(baseHue, 82, isDarkBase ? 58 : 62),
      hslToHex(baseHue + 42, 88, isDarkBase ? 60 : 66),
      hslToHex(baseHue + 145, 85, isDarkBase ? 56 : 64),
      hslToHex(baseHue + 210, 86, isDarkBase ? 62 : 68),
      hslToHex(baseHue + 260, isDarkBase ? 65 : 70, isDarkBase ? 12 : 95),
    ];

    setState((prev) => ({ ...prev, colors: generated }));
    showToast('Synthesized new 5-node harmonious palette');
  }, [playHarmonicChime, showToast]);

  // ==========================================================================
  // EXPORT HIGH-RES 1920x1080 WALLPAPER PNG
  // ==========================================================================
  const handleDownloadHdPng = useCallback(() => {
    playHarmonicChime('export');
    try {
      // Render crisp 480x270 high-density field then upscale smoothly to 1920x1080
      const hiW = 480;
      const hiH = 270;
      const tempOff = document.createElement('canvas');
      tempOff.width = hiW;
      tempOff.height = hiH;
      const tCtx = tempOff.getContext('2d');
      const tImg = tCtx.createImageData(hiW, hiH);

      renderShaderToBuffer(tImg, hiW, hiH, {
        mode: state.shaderMode,
        colors: state.colors,
        orbs: simRef.current.orbs,
        softness: state.softness,
        simTime: simRef.current.simTime,
      });
      tCtx.putImageData(tImg, 0, 0);

      const exportCanvas = document.createElement('canvas');
      exportCanvas.width = 1920;
      exportCanvas.height = 1080;
      const eCtx = exportCanvas.getContext('2d');
      eCtx.imageSmoothingEnabled = true;
      eCtx.imageSmoothingQuality = 'high';
      eCtx.drawImage(tempOff, 0, 0, 1920, 1080);

      if (state.grainIntensity > 0 && grainCanvasRef.current) {
        eCtx.save();
        eCtx.globalAlpha = (state.grainIntensity / 40) * 0.5;
        eCtx.globalCompositeOperation = 'overlay';
        const pat = eCtx.createPattern(grainCanvasRef.current, 'repeat');
        if (pat) {
          eCtx.fillStyle = pat;
          eCtx.fillRect(0, 0, 1920, 1080);
        }
        eCtx.restore();
      }

      const dataUrl = exportCanvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `auroramesh-${state.shaderMode}-1920x1080.png`;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast('Exported 1920×1080 HD Wallpaper PNG');
    } catch {
      showToast('Unable to generate PNG export');
    }
  }, [state, playHarmonicChime, showToast]);

  // ==========================================================================
  // GENERATED REACT <MeshGradient /> JSX & PURE CSS RADIAL MESH SNIPPETS
  // ==========================================================================
  const reactJsxSnippet = useMemo(() => {
    const colorsStr = JSON.stringify(state.colors);
    return `import React, { useEffect, useRef } from 'react';

// Generated by AuroraMesh Studio
export function MeshGradient({
  colors = ${colorsStr},
  speed = ${state.flowSpeed.toFixed(2)},
  softness = ${state.softness.toFixed(2)},
  grain = ${state.grainIntensity},
  className = 'w-full h-full',
}) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const off = document.createElement('canvas');
    off.width = 96;
    off.height = 64;
    const offCtx = off.getContext('2d');
    const img = offCtx.createImageData(96, 64);

    const parsed = colors.map((hex) => {
      const n = parseInt(hex.replace('#', ''), 16);
      return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
    });

    let rafId;
    let t = 0;
    const render = () => {
      t += 0.016 * speed;
      const orbs = [
        { x: 0.25 + Math.sin(t * 0.6) * 0.2, y: 0.3 + Math.cos(t * 0.5) * 0.2 },
        { x: 0.75 + Math.cos(t * 0.5) * 0.2, y: 0.28 + Math.sin(t * 0.7) * 0.2 },
        { x: 0.52 + Math.sin(t * 0.4 + 1) * 0.22, y: 0.68 + Math.cos(t * 0.6) * 0.18 },
        { x: 0.8 + Math.cos(t * 0.65) * 0.16, y: 0.75 + Math.sin(t * 0.45) * 0.18 },
        { x: 0.2 + Math.sin(t * 0.5 + 2) * 0.18, y: 0.74 + Math.cos(t * 0.55) * 0.18 },
      ];

      const invSig = 1 / (2 * softness * softness * 0.26);
      const data = img.data;
      let p = 0;
      for (let y = 0; y < 64; y++) {
        const ny = y / 63;
        for (let x = 0; x < 96; x++) {
          const nx = x / 95;
          let tw = 0.08, r = parsed[4].r * 0.08, g = parsed[4].g * 0.08, b = parsed[4].b * 0.08;
          for (let i = 0; i < 5; i++) {
            const dx = nx - orbs[i].x;
            const dy = ny - orbs[i].y;
            const w = Math.exp(-(dx * dx + dy * dy) * invSig);
            tw += w;
            r += parsed[i].r * w;
            g += parsed[i].g * w;
            b += parsed[i].b * w;
          }
          data[p++] = r / tw;
          data[p++] = g / tw;
          data[p++] = b / tw;
          data[p++] = 255;
        }
      }
      offCtx.putImageData(img, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(off, 0, 0, canvas.width, canvas.height);
      rafId = requestAnimationFrame(render);
    };
    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [colors, speed, softness, grain]);

  return <canvas ref={canvasRef} width={640} height={420} className={className} />;
}`;
  }, [state.colors, state.flowSpeed, state.softness, state.grainIntensity]);

  const cssMeshSnippet = useMemo(() => {
    const orbs = simRef.current.orbs;
    const pct = (n) => `${Math.round(n * 100)}%`;
    return `/* Generated by AuroraMesh Studio — Pure CSS Multi-Orb Mesh Gradient */
.aurora-mesh-bg {
  background-color: ${state.colors[4]};
  background-image:
    radial-gradient(at ${pct(orbs[0].x)} ${pct(orbs[0].y)}, ${state.colors[0]} 0px, transparent 58%),
    radial-gradient(at ${pct(orbs[1].x)} ${pct(orbs[1].y)}, ${state.colors[1]} 0px, transparent 58%),
    radial-gradient(at ${pct(orbs[2].x)} ${pct(orbs[2].y)}, ${state.colors[2]} 0px, transparent 60%),
    radial-gradient(at ${pct(orbs[3].x)} ${pct(orbs[3].y)}, ${state.colors[3]} 0px, transparent 56%),
    radial-gradient(at ${pct(orbs[4].x)} ${pct(orbs[4].y)}, ${state.colors[4]} 0px, transparent 65%);
  background-size: cover;
}`;
  }, [state.colors, state.orbs]);

  const activeCodeText = exportTab === 'jsx' ? reactJsxSnippet : cssMeshSnippet;

  const handleCopyCode = useCallback(async () => {
    playHarmonicChime('chime');
    try {
      await navigator.clipboard.writeText(activeCodeText);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = activeCodeText;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    }
  }, [activeCodeText, playHarmonicChime]);

  const nodesVisible = !pureArtMode && (showNodes || !isPlaying || isCanvasHovering);

  // ==========================================================================
  // RENDER FULL-BLEED STUDIO INTERFACE
  // ==========================================================================
  return (
    <div
      className="relative w-screen h-screen overflow-hidden bg-[#09090B] text-white select-none"
      onPointerMove={handleStagePointerMove}
      onPointerUp={handleStagePointerUp}
      onPointerCancel={handleStagePointerUp}
    >
      {/* ==================================================================== */}
      {/* 2. FULL-BLEED 60FPS INTERACTIVE FLUID CANVAS STAGE                   */}
      {/* ==================================================================== */}
      <div
        className="absolute inset-0"
        onMouseEnter={() => setIsCanvasHovering(true)}
        onMouseLeave={() => {
          setIsCanvasHovering(false);
          simRef.current.pointer.active = false;
        }}
      >
        <canvas
          ref={displayCanvasRef}
          className="block w-full h-full"
        />

        {/* Interactive Direct-Manipulation Draggable Color Orbs */}
        {nodesVisible &&
          state.orbs.map((orb, idx) => {
            const hex = state.colors[idx];
            const isDragging = draggingOrbIdx === idx;
            return (
              <button
                key={orb.id}
                type="button"
                onPointerDown={(e) => handleOrbPointerDown(e, idx)}
                aria-label={`Drag color node ${idx + 1} (${hex})`}
                style={{
                  left: `${(simRef.current.orbs[idx]?.x ?? orb.x) * 100}%`,
                  top: `${(simRef.current.orbs[idx]?.y ?? orb.y) * 100}%`,
                }}
                className={`group absolute -translate-x-1/2 -translate-y-1/2 z-20 flex items-center gap-1.5 px-2.5 py-1.5 rounded-full backdrop-blur-md border transition-shadow cursor-grab active:cursor-grabbing ${
                  isDragging
                    ? 'scale-110 border-white bg-black/70 shadow-[0_0_24px_rgba(255,255,255,0.55)]'
                    : 'border-white/40 bg-black/45 hover:bg-black/65 hover:border-white/80 shadow-lg'
                }`}
              >
                <span
                  className="w-4 h-4 rounded-full border border-white/80 shadow-inner shrink-0"
                  style={{ backgroundColor: hex }}
                />
                <span className="text-[10px] font-mono font-semibold text-white/95 tracking-tight">
                  0{idx + 1}
                </span>
                <Move className="w-3 h-3 text-white/60 group-hover:text-white" />
              </button>
            );
          })}

        {/* Live SaaS Hero Typography & Glass Card Contrast Preview Overlay */}
        {state.showHeroOverlay && (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center px-6 pb-20 sm:pb-12">
            <div
              className={`max-w-2xl text-center transition-colors duration-300 ${
                lightModeActive ? 'text-slate-950' : 'text-white'
              }`}
            >
              {/* Floating Glass Metric Pill */}
              <div
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full backdrop-blur-md border text-xs font-medium mb-5 shadow-lg ${
                  lightModeActive
                    ? 'bg-white/65 border-slate-900/15 text-slate-900'
                    : 'bg-white/10 border-white/20 text-white/95'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>v4.2 Fluid Inference Engine • 99.99% Global Uptime</span>
              </div>

              <h2
                className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-[1.06] mb-4 drop-shadow-sm"
                style={{ letterSpacing: '-0.03em' }}
              >
                Ship Intelligence At Fluid Speed
              </h2>

              <p
                className={`text-sm sm:text-lg max-w-xl mx-auto leading-relaxed mb-7 ${
                  lightModeActive ? 'text-slate-800/85' : 'text-white/80'
                }`}
              >
                Orchestrate real-time neural pipelines, edge vector memory, and adaptive
                generative interfaces with zero-jitter infrastructure.
              </p>

              {/* Glassmorphic CTA Row */}
              <div className="flex flex-wrap items-center justify-center gap-3">
                <div
                  className={`px-5 py-2.5 rounded-xl font-semibold text-xs sm:text-sm shadow-xl ${
                    lightModeActive
                      ? 'bg-slate-950 text-white'
                      : 'bg-white text-slate-950'
                  }`}
                >
                  Start Building Free →
                </div>
                <div
                  className={`px-5 py-2.5 rounded-xl font-semibold text-xs sm:text-sm backdrop-blur-md border ${
                    lightModeActive
                      ? 'bg-white/55 border-slate-900/15 text-slate-900'
                      : 'bg-white/10 border-white/25 text-white'
                  }`}
                >
                  Read Architecture Docs
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ==================================================================== */}
      {/* FLOATING "SHOW CONTROLS" PILL WHEN IN PURE ART MODE                  */}
      {/* ==================================================================== */}
      {pureArtMode && (
        <div className="fixed top-4 right-4 z-40 flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              playHarmonicChime('tick');
              setPureArtMode(false);
            }}
            className="px-4 py-2 rounded-full bg-black/65 hover:bg-black/85 text-white border border-white/20 backdrop-blur-xl text-xs font-medium flex items-center gap-2 shadow-2xl cursor-pointer transition-all"
          >
            <Eye className="w-3.5 h-3.5 text-indigo-400" />
            <span>Show Studio Controls</span>
          </button>
        </div>
      )}

      {/* ==================================================================== */}
      {/* 1. TOP FLOATING GLASS STUDIO HEADER                                  */}
      {/* ==================================================================== */}
      {!pureArtMode && (
        <header className="fixed top-3 left-3 right-3 z-30 rounded-2xl bg-[#09090B]/75 backdrop-blur-xl border border-white/12 shadow-[0_12px_40px_rgba(0,0,0,0.45)]">
          <div className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
            {/* Brand Logo & Title */}
            <div className="flex items-center gap-2.5">
              {/* Custom SVG Multi-Orb Logo */}
              <div
                className="w-9 h-9 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0"
                aria-hidden="true"
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                  <defs>
                    <radialGradient id="orbGrad1" cx="35%" cy="35%" r="65%">
                      <stop offset="0%" stopColor="#38BDF8" />
                      <stop offset="100%" stopColor="#6366F1" />
                    </radialGradient>
                    <radialGradient id="orbGrad2" cx="40%" cy="40%" r="60%">
                      <stop offset="0%" stopColor="#F59E0B" />
                      <stop offset="100%" stopColor="#EC4899" />
                    </radialGradient>
                  </defs>
                  <circle cx="9.5" cy="10" r="6.5" fill="url(#orbGrad1)" opacity="0.92" />
                  <circle cx="15" cy="14" r="6" fill="url(#orbGrad2)" opacity="0.88" />
                  <circle
                    cx="12"
                    cy="12"
                    r="9.5"
                    stroke="rgba(255,255,255,0.45)"
                    strokeWidth="1"
                  />
                </svg>
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-sm font-bold tracking-tight text-white">
                    AuroraMesh Studio
                  </h1>
                  <span className="hidden lg:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider bg-indigo-500/20 text-indigo-300 border border-indigo-400/25">
                    <Sparkles className="w-2.5 h-2.5" />
                    Liquid Gradient &amp; Fluid Shader Lab
                  </span>
                </div>
                <p className="text-[10px] font-mono text-zinc-400">
                  60FPS GAUSSIAN FIELD BUFFER • ZERO-BANDING UPSCALE
                </p>
              </div>
            </div>

            {/* 3 Real-Time 60fps Fluid Shader Engine Tabs */}
            <nav
              aria-label="Fluid shader mode"
              className="flex items-center gap-1 p-1 rounded-xl bg-white/5 border border-white/10"
            >
              {SHADER_MODES.map((m) => {
                const active = state.shaderMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      playHarmonicChime('chime');
                      setState((prev) => ({ ...prev, shaderMode: m.id }));
                    }}
                    className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                      active
                        ? 'bg-white text-zinc-950 font-semibold shadow-sm'
                        : 'text-zinc-300 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </nav>

            {/* Quick Actions: Randomize, Pure Art, Sound, Download HD PNG, Export JSX */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={handleRandomizeColors}
                title="Randomize Harmonious 5-Color Palette"
                className="px-2.5 py-2 rounded-xl bg-white/8 hover:bg-white/15 border border-white/12 text-xs font-medium text-white flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <Shuffle className="w-3.5 h-3.5 text-pink-400" />
                <span className="hidden sm:inline">Randomize</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playHarmonicChime('tick');
                  setPureArtMode(true);
                }}
                title="Hide Controls / Pure Art Mode"
                className="p-2 rounded-xl bg-white/8 hover:bg-white/15 border border-white/12 text-zinc-200 transition-all cursor-pointer"
              >
                <EyeOff className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  const next = !state.soundEnabled;
                  setState((prev) => ({ ...prev, soundEnabled: next }));
                  if (next) setTimeout(() => playHarmonicChime('tick'), 10);
                }}
                aria-label={state.soundEnabled ? 'Mute ambient chimes' : 'Unmute ambient chimes'}
                title={state.soundEnabled ? 'Harmonic Chimes: ON' : 'Harmonic Chimes: OFF'}
                className="p-2 rounded-xl bg-white/8 hover:bg-white/15 border border-white/12 text-zinc-200 transition-all cursor-pointer"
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
                className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/18 border border-white/15 text-xs font-medium text-white flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-emerald-400" />
                <span className="hidden md:inline">Download HD PNG</span>
                <span className="md:hidden">PNG</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playHarmonicChime('tick');
                  setExportModalOpen(true);
                }}
                className="px-3.5 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-semibold flex items-center gap-1.5 shadow-[0_0_24px_rgba(99,102,241,0.45)] transition-all cursor-pointer"
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>Export MeshGradient JSX</span>
              </button>
            </div>
          </div>
        </header>
      )}

      {/* Toast Feedback Banner */}
      {toastMsg && (
        <div className="pointer-events-none fixed top-20 left-1/2 -translate-x-1/2 z-50 px-4 py-1.5 rounded-full bg-black/80 text-white border border-white/20 backdrop-blur-xl text-xs font-mono shadow-2xl whitespace-nowrap">
          {toastMsg}
        </div>
      )}

      {/* ==================================================================== */}
      {/* 3. FLOATING / COLLAPSIBLE SHADER & COLOR TUNER DOCK                  */}
      {/* ==================================================================== */}
      {!pureArtMode && (
        <aside className="fixed bottom-3 left-3 right-3 xl:left-auto xl:right-4 xl:bottom-4 xl:w-[430px] z-30 rounded-2xl bg-[#09090B]/80 backdrop-blur-2xl border border-white/14 shadow-[0_20px_60px_rgba(0,0,0,0.65)] transition-all">
          {/* Dock Header Bar */}
          <div className="px-4 py-2.5 border-b border-white/10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sliders className="w-3.5 h-3.5 text-indigo-400" />
              <span className="text-xs font-mono uppercase tracking-wider font-semibold text-zinc-200">
                Shader &amp; Color Tuner
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              {/* Play / Pause Motion */}
              <button
                type="button"
                onClick={() => {
                  playHarmonicChime('tick');
                  setIsPlaying((p) => !p);
                }}
                className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 border border-white/12 text-[11px] font-mono flex items-center gap-1 text-white cursor-pointer"
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-3 h-3 text-amber-400" />
                    <span>PAUSE</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3 h-3 text-emerald-400" />
                    <span>PLAY</span>
                  </>
                )}
              </button>

              {/* Reset Defaults */}
              <button
                type="button"
                onClick={() => {
                  playHarmonicChime('tick');
                  const resetOrbs = INITIAL_ORBS.map((o) => ({ ...o }));
                  simRef.current.orbs = resetOrbs;
                  setState((prev) => ({
                    ...prev,
                    colors: [...CURATED_PALETTES[0].colors],
                    orbs: resetOrbs,
                    flowSpeed: 1.0,
                    softness: 0.95,
                    grainIntensity: 14,
                    magneticForce: 0.45,
                  }));
                  showToast('Restored Stripe Sunset & Indigo defaults');
                }}
                title="Reset Defaults"
                className="p-1.5 rounded-lg bg-white/8 hover:bg-white/15 border border-white/12 text-zinc-300 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>

              {/* Collapse / Expand Dock */}
              <button
                type="button"
                onClick={() => setDockCollapsed((c) => !c)}
                className="px-2 py-1 rounded-lg bg-white/8 hover:bg-white/15 border border-white/12 text-[11px] font-mono text-zinc-300 cursor-pointer"
              >
                {dockCollapsed ? 'EXPAND' : 'MINIMIZE'}
              </button>
            </div>
          </div>

          {!dockCollapsed && (
            <div className="p-4 space-y-4 max-h-[64vh] overflow-y-auto">
              {/* 6 Curated Flagship Palettes */}
              <div>
                <div className="flex items-center justify-between text-[11px] font-mono uppercase text-zinc-400 mb-2">
                  <span className="flex items-center gap-1.5">
                    <Palette className="w-3.5 h-3.5 text-pink-400" />
                    Curated Flagship Palettes
                  </span>
                  <span>6 PRESETS</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-2 gap-1.5">
                  {CURATED_PALETTES.map((pal) => {
                    const isSelected =
                      pal.colors.join(',').toUpperCase() ===
                      state.colors.join(',').toUpperCase();
                    return (
                      <button
                        key={pal.id}
                        type="button"
                        onClick={() => {
                          playHarmonicChime('chime');
                          setState((prev) => ({ ...prev, colors: [...pal.colors] }));
                        }}
                        className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-white/15 border-white/50 shadow-sm'
                            : 'bg-white/5 border-white/10 hover:bg-white/10'
                        }`}
                      >
                        <div className="flex items-center gap-1 mb-1">
                          {pal.colors.map((c, i) => (
                            <span
                              key={i}
                              className="h-3 flex-1 rounded-sm border border-black/25"
                              style={{ backgroundColor: c }}
                            />
                          ))}
                        </div>
                        <div className="text-[11px] font-medium text-zinc-200 truncate">
                          {pal.name}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Individual <input type="color"> Pickers for Each of the 5 Gradient Nodes */}
              <div>
                <div className="text-[11px] font-mono uppercase text-zinc-400 mb-2">
                  5-Node Custom Hex Colors
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {state.colors.map((hex, idx) => (
                    <label
                      key={idx}
                      className="flex flex-col items-center gap-1 p-1.5 rounded-xl bg-white/5 border border-white/10 hover:border-white/30 cursor-pointer"
                    >
                      <input
                        type="color"
                        value={hex}
                        onChange={(e) => {
                          const nextHex = e.target.value.toUpperCase();
                          setState((prev) => {
                            const nextColors = [...prev.colors];
                            nextColors[idx] = nextHex;
                            return { ...prev, colors: nextColors };
                          });
                        }}
                        className="w-full h-6 rounded cursor-pointer bg-transparent border-0"
                      />
                      <span className="text-[10px] font-mono text-zinc-300">{hex}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Tactile Physics & Texture Sliders */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Fluid Flow Speed */}
                <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-zinc-300 font-medium">Fluid Flow Speed</span>
                    <span className="font-mono text-indigo-300">
                      {state.flowSpeed.toFixed(1)}x
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={2.5}
                    step={0.1}
                    value={state.flowSpeed}
                    onChange={(e) =>
                      setState((prev) => ({ ...prev, flowSpeed: Number(e.target.value) }))
                    }
                    className="w-full accent-indigo-400 cursor-pointer"
                  />
                </div>

                {/* Color Blend Softness */}
                <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-zinc-300 font-medium">Color Blend Spread</span>
                    <span className="font-mono text-pink-300">
                      {Math.round(state.softness * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.45}
                    max={1.55}
                    step={0.05}
                    value={state.softness}
                    onChange={(e) =>
                      setState((prev) => ({ ...prev, softness: Number(e.target.value) }))
                    }
                    className="w-full accent-pink-400 cursor-pointer"
                  />
                </div>

                {/* Film Grain Texture Intensity */}
                <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-zinc-300 font-medium">Film Grain Texture</span>
                    <span className="font-mono text-amber-300">{state.grainIntensity}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={40}
                    step={1}
                    value={state.grainIntensity}
                    onChange={(e) =>
                      setState((prev) => ({
                        ...prev,
                        grainIntensity: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                </div>

                {/* Cursor Magnetic Force */}
                <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-zinc-300 font-medium">Cursor Magnetic Force</span>
                    <span className="font-mono text-sky-300">
                      {Math.round(state.magneticForce * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={state.magneticForce}
                    onChange={(e) =>
                      setState((prev) => ({
                        ...prev,
                        magneticForce: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-sky-400 cursor-pointer"
                  />
                </div>
              </div>

              {/* Interactive Overlay & Draggable Nodes Toggles */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playHarmonicChime('tick');
                    setState((prev) => ({
                      ...prev,
                      showHeroOverlay: !prev.showHeroOverlay,
                    }));
                  }}
                  className={`px-3 py-2 rounded-xl border text-xs font-medium flex items-center justify-between transition-all cursor-pointer ${
                    state.showHeroOverlay
                      ? 'bg-indigo-500/20 border-indigo-400/50 text-white'
                      : 'bg-white/5 border-white/10 text-zinc-400'
                  }`}
                >
                  <span className="flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Preview SaaS Hero</span>
                  </span>
                  <span className="font-mono text-[10px]">
                    {state.showHeroOverlay ? 'ON' : 'OFF'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    playHarmonicChime('tick');
                    setShowNodes((s) => !s);
                  }}
                  className={`px-3 py-2 rounded-xl border text-xs font-medium flex items-center justify-between transition-all cursor-pointer ${
                    showNodes
                      ? 'bg-sky-500/20 border-sky-400/50 text-white'
                      : 'bg-white/5 border-white/10 text-zinc-400'
                  }`}
                >
                  <span className="flex items-center gap-1.5">
                    <Move className="w-3.5 h-3.5 text-sky-400" />
                    <span>Draggable Orbs</span>
                  </span>
                  <span className="font-mono text-[10px]">{showNodes ? 'ON' : 'OFF'}</span>
                </button>
              </div>
            </div>
          )}
        </aside>
      )}

      {/* ==================================================================== */}
      {/* 4. EXPORT MESHGRADIENT JSX & PURE CSS MODAL                          */}
      {/* ==================================================================== */}
      {exportModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setExportModalOpen(false)}
        >
          <div
            className="w-full max-w-3xl rounded-2xl bg-[#111115] border border-white/15 text-white p-5 sm:p-6 shadow-2xl flex flex-col max-h-[88vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center">
                  <Code2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold">Export Fluid Gradient Code</h3>
                  <p className="text-xs font-mono text-zinc-400">
                    {state.colors.join(' • ')}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="px-4 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  {copiedCode ? (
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

            {/* 2 Code Tabs */}
            <div className="flex items-center gap-1 p-1 rounded-xl bg-white/5 border border-white/10 my-4 self-start">
              <button
                type="button"
                onClick={() => {
                  setExportTab('jsx');
                  setCopiedCode(false);
                }}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  exportTab === 'jsx'
                    ? 'bg-white text-zinc-950 font-semibold'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                React &lt;MeshGradient /&gt; Component JSX
              </button>
              <button
                type="button"
                onClick={() => {
                  setExportTab('css');
                  setCopiedCode(false);
                }}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  exportTab === 'css'
                    ? 'bg-white text-zinc-950 font-semibold'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                Pure CSS Radial Mesh Snippet
              </button>
            </div>

            <div className="flex-1 overflow-auto rounded-xl border border-white/12 bg-[#09090B] text-emerald-300 p-4">
              <pre className="font-mono text-xs leading-relaxed whitespace-pre overflow-x-auto select-all">
                {activeCodeText}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}