import { useEffect, useRef } from 'react';
import type { ThemeMode } from '../utils/exportThoughtImage';

interface DeskAmbientCanvasProps {
  theme: ThemeMode;
  wormsignTrigger?: number;
  isLanding?: boolean;
}

interface Star {
  xRatio: number;
  yRatio: number;
  r: number;
  phase: number;
  alpha: number;
}

interface SandWisp {
  x: number;
  y: number;
  len: number;
  speed: number;
  vy: number;
  alpha: number;
  phase: number;
}

interface SpiceGlint {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  phase: number;
  alpha: number;
}

interface FootPrint {
  x: number;
  y: number;
  side: -1 | 1;
  age: number;
  maxAge: number;
}

interface SandPuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  age: number;
  maxAge: number;
}

interface WormsignWave {
  active: boolean;
  progress: number;
  startX: number;
  dir: 1 | -1;
  duration: number;
}

interface MouseAgent {
  x: number;
  y: number;
  dir: 1 | -1;
  moving: boolean;
  walkCycle: number;
  prevWalkCycle: number;
  strideBlend: number;
  earTwitch: number;
  idlePhase: number;
  printCooldown: number;
  nextFootSide: -1 | 1;
  slopeTilt: number;
}

function createStars(count: number): Star[] {
  return Array.from({ length: count }, () => ({
    xRatio: Math.random(),
    yRatio: 0.04 + Math.random() * 0.56,
    r: 0.6 + Math.random() * 1.1,
    phase: Math.random() * Math.PI * 2,
    alpha: 0.18 + Math.random() * 0.42,
  }));
}

function createWisps(width: number, height: number): SandWisp[] {
  const count = width < 720 ? 22 : 42;
  return Array.from({ length: count }, () => ({
    x: Math.random() * width,
    y: height * (0.46 + Math.random() * 0.5),
    len: 12 + Math.random() * 28,
    speed: 24 + Math.random() * 44,
    vy: (Math.random() - 0.5) * 4,
    alpha: 0.08 + Math.random() * 0.16,
    phase: Math.random() * Math.PI * 2,
  }));
}

function createSpiceGlints(width: number, height: number): SpiceGlint[] {
  const count = width < 720 ? 16 : 28;
  return Array.from({ length: count }, () => ({
    x: Math.random() * width,
    y: height * (0.58 + Math.random() * 0.36),
    r: 0.8 + Math.random() * 1.5,
    vx: 10 + Math.random() * 20,
    vy: -(3 + Math.random() * 7),
    phase: Math.random() * Math.PI * 2,
    alpha: 0.18 + Math.random() * 0.34,
  }));
}

function createGrainPattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  const size = 128;
  const tile = document.createElement('canvas');
  tile.width = size;
  tile.height = size;
  const tctx = tile.getContext('2d');
  if (!tctx) return null;

  const img = tctx.createImageData(size, size);
  const data = img.data;
  for (let i = 0; i < data.length; i += 4) {
    const shade = Math.random() > 0.5 ? 255 : 28;
    data[i] = shade;
    data[i + 1] = shade;
    data[i + 2] = shade;
    data[i + 3] = Math.floor(Math.random() * 17);
  }
  tctx.putImageData(img, 0, 0);
  return ctx.createPattern(tile, 'repeat');
}

function getDuneY(
  x: number,
  width: number,
  height: number,
  baseRatio: number,
  amp1: number,
  amp2: number,
  phase: number,
  t: number,
  parallaxX: number
): number {
  const nx = (x + parallaxX) / Math.max(1, width);
  return (
    height * baseRatio +
    Math.sin(nx * Math.PI * 2.1 + phase + t * 0.03) * amp1 +
    Math.cos(nx * Math.PI * 4.3 - phase * 0.7) * amp2
  );
}

/** Smooth analytical crescent moon (zero destination-out artifacts) */
function drawCrescentMoon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  rotation: number,
  fill: string,
  glowColor: string
) {
  ctx.save();
  ctx.translate(cx, cy);

  const glow = ctx.createRadialGradient(0, 0, r * 0.3, 0, 0, r * 2.8);
  glow.addColorStop(0, glowColor);
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, r * 2.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(rotation);
  ctx.beginPath();
  ctx.arc(0, 0, r, -Math.PI * 0.52, Math.PI * 0.52, false);
  ctx.bezierCurveTo(r * 0.36, r * 0.52, r * 0.36, -r * 0.52, 0, -r * 0.998);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}

/** Draws a walking leg with subtle knee bend and foot planting */
function drawWalkingLeg(
  ctx: CanvasRenderingContext2D,
  hipX: number,
  hipY: number,
  footRestX: number,
  footY: number,
  phase: number,
  strideAmp: number,
  strideBlend: number,
  strokeStyle: string,
  lineWidth: number
) {
  const swingX = Math.cos(phase) * strideAmp * strideBlend;
  const liftY = Math.max(0, Math.sin(phase)) * (strideAmp * 0.58) * strideBlend;
  const fx = footRestX + swingX;
  const fy = footY - liftY;
  const kneeX = (hipX + fx) * 0.5 - 1.1;
  const kneeY = (hipY + fy) * 0.5 - 0.6;

  ctx.beginPath();
  ctx.moveTo(hipX, hipY);
  ctx.quadraticCurveTo(kneeX, kneeY, fx, fy);
  ctx.lineTo(fx + 1.6, fy);
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}

/** Draws Muad'Dib desert mouse with articulated walking gait and idle sky-gazing */
function drawDuneMouse(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  dir: 1 | -1,
  walkCycle: number,
  strideBlend: number,
  slopeTilt: number,
  earTwitch: number,
  idleHeadLift: number,
  t: number,
  isDark: boolean
) {
  const stepAngle = walkCycle * Math.PI * 2;
  const bobHeight = Math.abs(Math.sin(stepAngle)) * 1.1 * strideBlend;
  const y = groundY - bobHeight;
  const scale = 1.05;

  // Soft shadow anchored on the ground directly beneath the walking mouse
  ctx.save();
  ctx.translate(x, groundY + 1.6);
  ctx.scale(1, 0.34);
  ctx.beginPath();
  ctx.arc(0, 0, 11.5, 0, Math.PI * 2);
  ctx.fillStyle = isDark ? 'rgba(0, 0, 0, 0.36)' : 'rgba(92, 62, 28, 0.15)';
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir * scale, scale);

  const walkRock = Math.sin(stepAngle) * 0.028 * strideBlend;
  ctx.rotate(-0.02 + walkRock + slopeTilt);

  const bodyFill = isDark ? 'rgba(232, 159, 76, 0.54)' : 'rgba(116, 72, 32, 0.46)';
  const farLegFill = isDark ? 'rgba(232, 159, 76, 0.36)' : 'rgba(116, 72, 32, 0.3)';
  const rimStroke = isDark ? 'rgba(250, 224, 180, 0.4)' : 'rgba(252, 248, 240, 0.34)';

  // Long sweeping curved tail swaying smoothly as the mouse walks
  const tailSway = Math.sin(t * 2.8 + stepAngle * 0.5) * 1.8;
  ctx.beginPath();
  ctx.moveTo(-6, -3.5);
  ctx.bezierCurveTo(-18, -1.5 + tailSway, -26, -10.5 + tailSway, -33, -7.8 + tailSway * 1.15);
  ctx.strokeStyle = bodyFill;
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(-34, -7.8 + tailSway * 1.15, 3.1, 1.5, -0.35, 0, Math.PI * 2);
  ctx.fillStyle = bodyFill;
  ctx.fill();

  const phaseA = stepAngle;
  const phaseB = stepAngle + Math.PI;

  // Far-side legs (diagonal walking gait)
  drawWalkingLeg(ctx, -3.5, -3.5, -4.2, 1.5, phaseB, 3.6, strideBlend, farLegFill, 1.8);
  drawWalkingLeg(ctx, 4.2, -4.2, 5.2, 1.4, phaseA, 3.0, strideBlend, farLegFill, 1.35);

  // Compact rounded torso
  ctx.beginPath();
  ctx.ellipse(-1, -6.2, 7.6, 5.0, -0.1, 0, Math.PI * 2);
  ctx.fillStyle = bodyFill;
  ctx.fill();

  // Near-side legs
  drawWalkingLeg(ctx, -2.5, -3.2, -2.6, 1.6, phaseA, 3.8, strideBlend, bodyFill, 2.0);
  drawWalkingLeg(ctx, 4.8, -4.0, 6.0, 1.5, phaseB, 3.1, strideBlend, bodyFill, 1.45);

  // Head assembly (gently tilts up when gazing at moons/sun while idle)
  ctx.save();
  ctx.translate(5.5, -9.2);
  ctx.rotate(idleHeadLift);

  ctx.beginPath();
  ctx.ellipse(1, -0.7, 4.6, 3.6, 0.12, 0, Math.PI * 2);
  ctx.fillStyle = bodyFill;
  ctx.fill();

  // Nose tip
  ctx.beginPath();
  ctx.arc(5.6, -0.3, 1.15, 0, Math.PI * 2);
  ctx.fill();

  // Delicate twitching whiskers
  const whiskerSpread = Math.sin(earTwitch * 1.4) * 0.4;
  ctx.strokeStyle = bodyFill;
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.moveTo(5.2, -0.2);
  ctx.lineTo(9.2, -1.6 + whiskerSpread);
  ctx.moveTo(5.2, 0.2);
  ctx.lineTo(9.0, 1.0 - whiskerSpread);
  ctx.stroke();

  // Iconic large desert kangaroo-mouse ears (Muad'Dib)
  const earAngle = -0.32 + Math.sin(earTwitch) * 0.12;
  ctx.save();
  ctx.translate(-1.3, -3.5);
  ctx.rotate(earAngle);
  ctx.beginPath();
  ctx.ellipse(0, -4.2, 2.5, 5.2, -0.12, 0, Math.PI * 2);
  ctx.fillStyle = bodyFill;
  ctx.fill();
  ctx.strokeStyle = rimStroke;
  ctx.lineWidth = 0.65;
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.translate(0.6, -3.1);
  ctx.rotate(earAngle + 0.24);
  ctx.beginPath();
  ctx.ellipse(0, -3.9, 2.2, 4.6, 0.08, 0, Math.PI * 2);
  ctx.fillStyle = bodyFill;
  ctx.fill();
  ctx.restore();

  // Eye glint
  ctx.beginPath();
  ctx.arc(2.3, -1.3, 0.75, 0, Math.PI * 2);
  ctx.fillStyle = isDark ? 'rgba(255, 245, 220, 0.85)' : 'rgba(252, 250, 246, 0.85)';
  ctx.fill();

  ctx.restore();
  ctx.restore();
}

export function DeskAmbientCanvas({
  theme,
  wormsignTrigger = 0,
  isLanding = false,
}: DeskAmbientCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const themeRef = useRef<ThemeMode>(theme);
  themeRef.current = theme;
  const isLandingRef = useRef<boolean>(isLanding);
  isLandingRef.current = isLanding;

  const triggerQueueRef = useRef<number>(wormsignTrigger);
  const externalTriggerCountRef = useRef<number>(wormsignTrigger);

  useEffect(() => {
    if (wormsignTrigger !== externalTriggerCountRef.current) {
      externalTriggerCountRef.current = wormsignTrigger;
      triggerQueueRef.current += 1;
    }
  }, [wormsignTrigger]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const stars = createStars(width < 720 ? 28 : 54);
    const wisps = createWisps(width, height);
    const spiceGlints = createSpiceGlints(width, height);
    const grainPattern = createGrainPattern(ctx);
    const footprints: FootPrint[] = [];
    const sandPuffs: SandPuff[] = [];

    const startX = width * 0.22;
    const isStartPortrait = height > width * 1.25;
    const startY = getDuneY(
      startX,
      width,
      height,
      isStartPortrait ? 0.86 : 0.81,
      isStartPortrait ? 14 : 20,
      isStartPortrait ? 6 : 8,
      2.4,
      0,
      0
    );

    const mouseAgent: MouseAgent = {
      x: startX,
      y: startY,
      dir: 1,
      moving: false,
      walkCycle: 0,
      prevWalkCycle: 0,
      strideBlend: 0,
      earTwitch: 0,
      idlePhase: 0,
      printCooldown: 0,
      nextFootSide: 1,
      slopeTilt: 0,
    };

    const wormsign: WormsignWave = {
      active: false,
      progress: 0,
      startX: 0,
      dir: 1,
      duration: 3.6,
    };
    let nextAutoWormsign = isLanding ? 1.4 : 10;
    let seenTriggers = triggerQueueRef.current;

    let targetCursorX = startX;
    let targetCursorY = startY;
    let pointerNormX = 0.5;
    let wanderPause = 0.9;
    let wanderTargetX = Math.min(width * 0.78, Math.max(width * 0.22, width * 0.68));
    let wanderTargetY = startY;

    const pickMobileWanderTarget = () => {
      const margin = Math.max(46, width * 0.14);
      const minStep = width * 0.24;
      let nextX = margin + Math.random() * Math.max(40, width - margin * 2);
      if (Math.abs(nextX - mouseAgent.x) < minStep) {
        nextX = mouseAgent.x < width * 0.5
          ? Math.min(width - margin, mouseAgent.x + minStep + Math.random() * 40)
          : Math.max(margin, mouseAgent.x - minStep - Math.random() * 40);
      }
      const duneCrestY = getDuneY(
        nextX,
        width,
        height,
        height > width * 1.25 ? 0.87 : 0.81,
        height > width * 1.25 ? 14 : 20,
        height > width * 1.25 ? 6 : 8,
        2.4,
        0,
        0
      );
      wanderTargetX = nextX;
      wanderTargetY = duneCrestY + (Math.random() - 0.3) * 18;
    };

    const updatePointerTarget = (event: PointerEvent) => {
      if (width <= 640) return;
      targetCursorX = event.clientX;
      targetCursorY = event.clientY;
      pointerNormX = event.clientX / Math.max(1, width);
    };

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', updatePointerTarget, { passive: true });
    window.addEventListener('pointerdown', updatePointerTarget, { passive: true });

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    const emitSandPuffs = (x: number, y: number, dir: 1 | -1, count: number) => {
      for (let i = 0; i < count; i++) {
        sandPuffs.push({
          x: x - dir * (3 + Math.random() * 5),
          y: y - Math.random() * 3,
          vx: -dir * (10 + Math.random() * 18),
          vy: -(6 + Math.random() * 12),
          r: 1.8 + Math.random() * 2.2,
          age: 0,
          maxAge: 0.55 + Math.random() * 0.35,
        });
      }
    };

    const drawSculptedDune = (
      baseRatio: number,
      amp1: number,
      amp2: number,
      phase: number,
      t: number,
      parallaxX: number,
      litTop: string,
      shadowBottom: string,
      litCrest: string,
      leewardShade: string,
      wormBumpX: number | null,
      wormBumpAmp: number,
      withRipples: boolean
    ) => {
      const step = Math.max(10, Math.floor(width / 72));
      const pts: Array<{ x: number; y: number }> = [];

      for (let x = -step; x <= width + step; x += step) {
        let y = getDuneY(x, width, height, baseRatio, amp1, amp2, phase, t, parallaxX);
        if (wormBumpX !== null) {
          const d = (x - wormBumpX) / 72;
          y -= Math.exp(-d * d) * wormBumpAmp;
        }
        pts.push({ x, y });
      }

      // Main sculpted dune body
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.lineTo(width + step, height + 10);
      ctx.lineTo(-step, height + 10);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, height * (baseRatio - 0.14), 0, height);
      grad.addColorStop(0, litTop);
      grad.addColorStop(1, shadowBottom);
      ctx.fillStyle = grad;
      ctx.fill();

      // Subtle leeward slope shading just beneath descending segments
      ctx.save();
      ctx.clip();
      for (let i = 1; i < pts.length; i++) {
        const prev = pts[i - 1];
        const curr = pts[i];
        const slope = (curr.y - prev.y) / step;
        if (slope > 0.04) {
          const depth = Math.min(44, slope * 130);
          const sGrad = ctx.createLinearGradient(prev.x, prev.y, prev.x, prev.y + depth);
          sGrad.addColorStop(0, leewardShade);
          sGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = sGrad;
          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(curr.x, curr.y);
          ctx.lineTo(curr.x, curr.y + depth);
          ctx.lineTo(prev.x, prev.y + depth);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Wind-etched foreground sand ripples
      if (withRipples) {
        const rippleShift = (t * 8) % 60;
        ctx.strokeStyle = litCrest;
        ctx.lineWidth = 0.7;
        ctx.globalAlpha = 0.42;
        for (let row = 0; row < 3; row++) {
          const offsetY = 18 + row * 18;
          ctx.beginPath();
          for (let i = 0; i < pts.length; i++) {
            const p = pts[i];
            const rx = p.x;
            const ry = p.y + offsetY + Math.sin((rx - rippleShift) * 0.04 + row) * 2.2;
            if (i === 0) ctx.moveTo(rx, ry);
            else ctx.lineTo(rx, ry);
          }
          ctx.stroke();
        }
      }
      ctx.restore();

      // Sunlit / moonlit sand crest highlight
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.strokeStyle = litCrest;
      ctx.lineWidth = 1.25;
      ctx.stroke();
    };

    const renderFrame = (t: number, dt: number) => {
      const isDark = themeRef.current === 'dark';
      const landingActive = isLandingRef.current;

      const pxShift = (pointerNormX - 0.5) * 24;
      ctx.clearRect(0, 0, width, height);

      const isPortrait = height > width * 1.25;
      const haloBreath = landingActive ? 1 + Math.sin(t * 0.95) * 0.14 : 1;

      // 1. Arrakis Sky: Daylight Sun Halo OR Night Twin Moons & Stars
      if (isDark) {
        // Desert stars
        for (const s of stars) {
          const twinkle = 0.45 + 0.55 * Math.sin(t * (landingActive ? 1.7 : 1.1) + s.phase);
          ctx.beginPath();
          ctx.arc(
            s.xRatio * width + pxShift * 0.12,
            s.yRatio * height,
            s.r * (landingActive ? 1.12 : 1),
            0,
            Math.PI * 2
          );
          ctx.fillStyle = `rgba(250, 238, 212, ${s.alpha * twinkle * (landingActive ? 1.2 : 1)})`;
          ctx.fill();
        }

        // Subtle warm sapho/spice sky veil when landing is open
        if (landingActive) {
          const veil = ctx.createRadialGradient(
            width * 0.5,
            height * 0.44,
            10,
            width * 0.5,
            height * 0.44,
            Math.max(width, height) * 0.55
          );
          veil.addColorStop(0, `rgba(232, 159, 76, ${0.06 + Math.sin(t * 0.8) * 0.025})`);
          veil.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = veil;
          ctx.fillRect(0, 0, width, height);
        }

        // First Moon (larger warm amber crescent)
        drawCrescentMoon(
          ctx,
          width * 0.15 + pxShift * 0.2,
          height * (isPortrait ? 0.135 : 0.2),
          Math.min(24, Math.max(16, width * 0.018)),
          -0.45,
          'rgba(232, 168, 92, 0.44)',
          `rgba(232, 168, 92, ${0.14 * haloBreath})`
        );

        // Second Moon (smaller pale silver-sand companion)
        drawCrescentMoon(
          ctx,
          width * 0.22 + pxShift * 0.16,
          height * (isPortrait ? 0.1 : 0.14),
          Math.min(13, Math.max(9, width * 0.01)),
          0.35,
          'rgba(236, 224, 202, 0.36)',
          `rgba(236, 224, 202, ${0.1 * haloBreath})`
        );
      } else {
        // Pale hazy Arrakis desert sun low in the upper-left sky
        const sunX = width * 0.16 + pxShift * 0.18;
        const sunY = height * (isPortrait ? 0.14 : 0.22);
        const sunR = Math.min(34, Math.max(22, width * 0.026));

        const sunHalo = ctx.createRadialGradient(
          sunX,
          sunY,
          sunR * 0.4,
          sunX,
          sunY,
          sunR * 4.1 * haloBreath
        );
        sunHalo.addColorStop(0, 'rgba(255, 251, 240, 0.76)');
        sunHalo.addColorStop(0.45, 'rgba(238, 202, 148, 0.25)');
        sunHalo.addColorStop(1, 'rgba(245, 236, 220, 0)');
        ctx.fillStyle = sunHalo;
        ctx.beginPath();
        ctx.arc(sunX, sunY, sunR * 4.1 * haloBreath, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 250, 236, 0.58)';
        ctx.fill();

        if (landingActive) {
          const veil = ctx.createRadialGradient(
            width * 0.5,
            height * 0.46,
            10,
            width * 0.5,
            height * 0.46,
            Math.max(width, height) * 0.55
          );
          veil.addColorStop(0, `rgba(255, 250, 240, ${0.22 + Math.sin(t * 0.85) * 0.06})`);
          veil.addColorStop(1, 'rgba(245, 236, 220, 0)');
          ctx.fillStyle = veil;
          ctx.fillRect(0, 0, width, height);
        }
      }

      // Sweeping silky wind currents across the open desert (richer during landing)
      if (landingActive) {
        const streamRgb = isDark ? '232, 159, 76' : '176, 124, 68';
        for (let s = 0; s < 4; s++) {
          const baseY = height * (0.28 + s * 0.14);
          const flowShift = ((t * (28 + s * 9)) % (width * 1.4)) - width * 0.2;
          const span = width * 0.45;
          const x0 = flowShift;
          const x1 = flowShift + span;
          const sg = ctx.createLinearGradient(x0, baseY, x1, baseY);
          sg.addColorStop(0, `rgba(${streamRgb}, 0)`);
          sg.addColorStop(0.5, `rgba(${streamRgb}, ${isDark ? 0.11 : 0.12})`);
          sg.addColorStop(1, `rgba(${streamRgb}, 0)`);
          ctx.strokeStyle = sg;
          ctx.lineWidth = 1.15;
          ctx.beginPath();
          for (let i = 0; i <= 24; i++) {
            const p = i / 24;
            const px = x0 + span * p;
            const py = baseY + Math.sin(p * Math.PI * 2 + t * 1.2 + s * 1.4) * (9 + s * 2);
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }
      }

      // 2. Wormsign trigger & progression along the far dune
      if (!reducedMotion && dt > 0) {
        if (triggerQueueRef.current > seenTriggers) {
          seenTriggers = triggerQueueRef.current;
          wormsign.active = true;
          wormsign.progress = 0;
          wormsign.dir = Math.random() > 0.5 ? 1 : -1;
          wormsign.startX = wormsign.dir === 1 ? width * 0.15 : width * 0.85;
        } else if (!wormsign.active && t >= nextAutoWormsign) {
          wormsign.active = true;
          wormsign.progress = 0;
          wormsign.dir = Math.random() > 0.5 ? 1 : -1;
          wormsign.startX = wormsign.dir === 1 ? width * 0.12 : width * 0.88;
          nextAutoWormsign = t + 22 + Math.random() * 10;
        }

        if (wormsign.active) {
          wormsign.progress += dt / wormsign.duration;
          if (wormsign.progress >= 1) {
            wormsign.active = false;
            wormsign.progress = 0;
          }
        }
      }

      const wormBumpX = wormsign.active
        ? wormsign.startX + wormsign.dir * (width * 0.7) * wormsign.progress
        : null;
      const wormBumpAmp = wormsign.active
        ? Math.sin(wormsign.progress * Math.PI) * 11
        : 0;

      // 3. Three Sculpted Dune Layers (balanced for portrait mobile screens)
      const scaleH = Math.min(1.2, Math.max(0.65, height / 760));
      const farBase = isPortrait ? 0.81 : 0.74;
      const midBase = isPortrait ? 0.87 : 0.81;
      const nearBase = isPortrait ? 0.93 : 0.89;
      const duneScale = isPortrait ? scaleH * 0.62 : scaleH;

      drawSculptedDune(
        farBase,
        24 * duneScale,
        10 * duneScale,
        0.6,
        t,
        pxShift * 0.35,
        isDark ? 'rgba(54, 46, 38, 0.45)' : 'rgba(225, 206, 176, 0.52)',
        isDark ? 'rgba(26, 22, 18, 0.3)' : 'rgba(234, 218, 192, 0.25)',
        isDark ? 'rgba(232, 159, 76, 0.16)' : 'rgba(176, 124, 68, 0.2)',
        isDark ? 'rgba(10, 8, 6, 0.28)' : 'rgba(146, 104, 58, 0.12)',
        wormBumpX,
        wormBumpAmp,
        false
      );

      drawSculptedDune(
        midBase,
        22 * duneScale,
        9 * duneScale,
        2.4,
        t,
        pxShift * 0.65,
        isDark ? 'rgba(46, 39, 32, 0.64)' : 'rgba(220, 198, 165, 0.64)',
        isDark ? 'rgba(22, 18, 15, 0.74)' : 'rgba(232, 214, 184, 0.58)',
        isDark ? 'rgba(232, 159, 76, 0.26)' : 'rgba(169, 99, 40, 0.28)',
        isDark ? 'rgba(10, 8, 6, 0.32)' : 'rgba(138, 94, 48, 0.14)',
        null,
        0,
        false
      );

      drawSculptedDune(
        nearBase,
        18 * duneScale,
        8 * duneScale,
        4.3,
        t,
        pxShift,
        isDark ? 'rgba(36, 30, 24, 0.8)' : 'rgba(228, 210, 182, 0.75)',
        isDark ? 'rgba(20, 17, 14, 0.92)' : 'rgba(238, 224, 200, 0.88)',
        isDark ? 'rgba(232, 159, 76, 0.18)' : 'rgba(169, 99, 40, 0.2)',
        isDark ? 'rgba(8, 6, 4, 0.3)' : 'rgba(132, 90, 46, 0.11)',
        null,
        0,
        true
      );

      // 4. Wind-blown sand wisps & cinnamon-amber spice glints
      const wispRgb = isDark ? '232, 159, 76' : '156, 98, 42';
      for (const w of wisps) {
        if (!reducedMotion) {
          w.x += w.speed * dt;
          w.y += (w.vy + Math.sin(t * 1.4 + w.phase) * 3) * dt;
          if (w.x > width + w.len) {
            w.x = -w.len - Math.random() * 40;
            w.y = height * (0.46 + Math.random() * 0.5);
          }
        }

        const wGrad = ctx.createLinearGradient(w.x, w.y, w.x + w.len, w.y);
        wGrad.addColorStop(0, `rgba(${wispRgb}, 0)`);
        wGrad.addColorStop(0.5, `rgba(${wispRgb}, ${w.alpha * (isDark ? 1.15 : 1)})`);
        wGrad.addColorStop(1, `rgba(${wispRgb}, 0)`);
        ctx.strokeStyle = wGrad;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(w.x, w.y);
        ctx.lineTo(w.x + w.len, w.y + w.vy * 0.15);
        ctx.stroke();
      }

      const spiceRgb = isDark ? '244, 188, 120' : '188, 108, 38';
      for (const g of spiceGlints) {
        if (!reducedMotion) {
          const speedBoost = landingActive ? 1.45 : 1;
          g.x += (g.vx + Math.sin(t * 0.8 + g.phase) * 4) * dt * speedBoost;
          g.y += g.vy * dt * speedBoost;
          const minY = landingActive ? height * 0.16 : height * 0.45;
          if (g.y < minY) {
            g.y = height * (0.88 + Math.random() * 0.1);
            g.x = Math.random() * width;
          }
          if (g.x > width + 10) g.x = -10;
        }
        const shimmer = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(t * 2.2 + g.phase), 2);
        const alphaBoost = landingActive ? 1.35 : 1;
        ctx.beginPath();
        ctx.arc(g.x, g.y, g.r * (landingActive ? 1.15 : 1), 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${spiceRgb}, ${g.alpha * shimmer * (isDark ? 1.15 : 0.8) * alphaBoost})`;
        ctx.fill();
      }

      // 5. Muad'Dib mouse: wanders autonomously on mobile dunes, slowly follows cursor on desktop
      let idleHeadLift = 0;

      if (!reducedMotion && dt > 0) {
        if (width <= 640) {
          pointerNormX += (0.5 - pointerNormX) * Math.min(1, dt * 3);
          targetCursorX = wanderTargetX;
          targetCursorY = wanderTargetY;
        }

        const dx = targetCursorX - mouseAgent.x;
        const dy = targetCursorY - mouseAgent.y;
        const dist = Math.hypot(dx, dy);

        const stopRadius = width <= 640 ? 10 : 26;
        const wakeRadius = width <= 640 ? 18 : 42;

        if (width <= 640 && !mouseAgent.moving && dist <= stopRadius) {
          wanderPause -= dt;
          if (wanderPause <= 0) {
            pickMobileWanderTarget();
            wanderPause = 1.6 + Math.random() * 2.4;
          }
        }

        if (!mouseAgent.moving && dist > wakeRadius) {
          mouseAgent.moving = true;
          emitSandPuffs(mouseAgent.x, mouseAgent.y, mouseAgent.dir, 1);
        } else if (mouseAgent.moving && dist <= stopRadius) {
          mouseAgent.moving = false;
          if (width <= 640) {
            wanderPause = 1.6 + Math.random() * 2.4;
          }
        }

        mouseAgent.printCooldown = Math.max(0, mouseAgent.printCooldown - dt);

        if (mouseAgent.moving && dist > 0.5) {
          if (Math.abs(dx) > 3) {
            mouseAgent.dir = dx > 0 ? 1 : -1;
          }

          const speed = Math.min(68, Math.max(24, dist * 0.4));
          const stepDist = Math.min(dist - stopRadius * 0.8, speed * dt);

          mouseAgent.x += (dx / dist) * stepDist;
          mouseAgent.y += (dy / dist) * stepDist;

          const verticalRatio = (dy / dist) * mouseAgent.dir;
          const targetTilt = Math.max(-0.22, Math.min(0.22, verticalRatio * 0.22));
          mouseAgent.slopeTilt += (targetTilt - mouseAgent.slopeTilt) * Math.min(1, dt * 6);
          mouseAgent.strideBlend += (1 - mouseAgent.strideBlend) * Math.min(1, dt * 10);

          mouseAgent.prevWalkCycle = mouseAgent.walkCycle;
          const strideFreq = 2.6 + (speed / 68) * 1.4;
          mouseAgent.walkCycle = (mouseAgent.walkCycle + dt * strideFreq) % 1;

          // Plant alternating footsteps & tiny ground dust puff on half-strides
          const crossedZero = mouseAgent.walkCycle < mouseAgent.prevWalkCycle;
          const crossedHalf =
            mouseAgent.prevWalkCycle < 0.5 && mouseAgent.walkCycle >= 0.5;

          if ((crossedZero || crossedHalf) && mouseAgent.printCooldown <= 0) {
            footprints.push({
              x: mouseAgent.x - mouseAgent.dir * 2,
              y: mouseAgent.y + 1.5,
              side: mouseAgent.nextFootSide,
              age: 0,
              maxAge: 4.0,
            });
            mouseAgent.nextFootSide = mouseAgent.nextFootSide === 1 ? -1 : 1;
            emitSandPuffs(mouseAgent.x, mouseAgent.y + 1, mouseAgent.dir, 1);
            mouseAgent.printCooldown = 0.14;
          }
        } else {
          mouseAgent.earTwitch += dt * 4.2;
          mouseAgent.idlePhase += dt * 0.75;
          idleHeadLift = -Math.max(0, Math.sin(mouseAgent.idlePhase)) * 0.18;
          mouseAgent.strideBlend += (0 - mouseAgent.strideBlend) * Math.min(1, dt * 9);
          mouseAgent.slopeTilt += (0 - mouseAgent.slopeTilt) * Math.min(1, dt * 6);
          if (Math.abs(dx) > 6) {
            mouseAgent.dir = dx > 0 ? 1 : -1;
          }
        }
      }

      // Draw alternating walking paw prints
      for (let i = footprints.length - 1; i >= 0; i--) {
        const fp = footprints[i];
        fp.age += dt;
        if (fp.age >= fp.maxAge) {
          footprints.splice(i, 1);
          continue;
        }
        const fade = (1 - fp.age / fp.maxAge) * 0.34;
        ctx.fillStyle = isDark
          ? `rgba(232, 159, 76, ${fade * 0.55})`
          : `rgba(130, 86, 40, ${fade})`;
        ctx.beginPath();
        ctx.ellipse(fp.x, fp.y + fp.side * 1.4, 1.8, 0.75, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw gentle kicking sand wisps
      for (let i = sandPuffs.length - 1; i >= 0; i--) {
        const p = sandPuffs[i];
        p.age += dt;
        if (p.age >= p.maxAge) {
          sandPuffs.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 8 * dt;
        const progress = p.age / p.maxAge;
        const alpha = (1 - progress) * (isDark ? 0.18 : 0.2);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * (1 + progress * 1.2), 0, Math.PI * 2);
        ctx.fillStyle = isDark
          ? `rgba(232, 159, 76, ${alpha})`
          : `rgba(176, 126, 72, ${alpha})`;
        ctx.fill();
      }

      drawDuneMouse(
        ctx,
        mouseAgent.x,
        mouseAgent.y,
        mouseAgent.dir,
        mouseAgent.walkCycle,
        mouseAgent.strideBlend,
        mouseAgent.slopeTilt,
        mouseAgent.earTwitch,
        idleHeadLift,
        t,
        isDark
      );

      // 6. Matte sandstone grain texture
      if (grainPattern) {
        ctx.save();
        ctx.globalAlpha = isDark ? 0.25 : 0.32;
        ctx.fillStyle = grainPattern;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
      }
    };

    if (reducedMotion) {
      renderFrame(1.8, 0);
      return () => {
        window.removeEventListener('resize', resize);
        window.removeEventListener('pointermove', updatePointerTarget);
        window.removeEventListener('pointerdown', updatePointerTarget);
      };
    }

    let rafId = 0;
    let lastNow = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastNow) / 1000);
      lastNow = now;
      renderFrame(now / 1000, dt);
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', updatePointerTarget);
      window.removeEventListener('pointerdown', updatePointerTarget);
    };
  }, []);

  return <canvas ref={canvasRef} className="desk-ambient-canvas" aria-hidden="true" />;
}
