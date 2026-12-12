import { SITE_TITLE } from '../data/samplePages';
import type { BookPage } from '../types';

export type ThemeMode = 'light' | 'dark';

interface ArtPalette {
  paperTop: string;
  paperBottom: string;
  beamCore: string;
  beamEdge: string;
  ink: string;
  muted: string;
  accent: string;
  stemDark: string;
  stemMid: string;
  blossomFill: string;
}

const LIGHT_PALETTE: ArtPalette = {
  paperTop: '#f5efe4',
  paperBottom: '#ece2d0',
  beamCore: 'rgba(255, 250, 236, 0.72)',
  beamEdge: 'rgba(255, 248, 230, 0)',
  ink: '#241f1a',
  muted: '#6e6456',
  accent: '#a96328',
  stemDark: 'rgba(118, 86, 52, 0.72)',
  stemMid: 'rgba(156, 114, 68, 0.56)',
  blossomFill: 'rgba(248, 240, 224, 0.88)',
};

const DARK_PALETTE: ArtPalette = {
  paperTop: '#26231f',
  paperBottom: '#1c1916',
  beamCore: 'rgba(234, 171, 94, 0.14)',
  beamEdge: 'rgba(234, 171, 94, 0)',
  ink: '#faf6ef',
  muted: '#bdb2a1',
  accent: '#eaab5e',
  stemDark: 'rgba(214, 166, 108, 0.58)',
  stemMid: 'rgba(234, 171, 94, 0.42)',
  blossomFill: 'rgba(56, 48, 39, 0.85)',
};

function wrapParagraphs(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[][] {
  const paragraphs = text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  return paragraphs.map((paragraph) => {
    const words = paragraph.split(/\s+/);
    const lines: string[] = [];
    let currentLine = '';

    for (const word of words) {
      const candidate = currentLine ? `${currentLine} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        currentLine = candidate;
      } else {
        if (currentLine) lines.push(currentLine);
        currentLine = word;
      }
    }

    if (currentLine) lines.push(currentLine);
    return lines;
  });
}

function drawPaperTexture(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  isDark: boolean
) {
  const tileSize = 192;
  const tile = document.createElement('canvas');
  tile.width = tileSize;
  tile.height = tileSize;
  const tctx = tile.getContext('2d');
  if (!tctx) return;

  let seed = 1337;
  const nextRand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const img = tctx.createImageData(tileSize, tileSize);
  const data = img.data;
  for (let i = 0; i < data.length; i += 4) {
    const light = nextRand() > 0.48;
    const shade = light ? 255 : 42;
    data[i] = shade;
    data[i + 1] = shade;
    data[i + 2] = shade;
    data[i + 3] = Math.floor(nextRand() * (isDark ? 15 : 19));
  }
  tctx.putImageData(img, 0, 0);

  tctx.strokeStyle = isDark
    ? 'rgba(255, 245, 224, 0.04)'
    : 'rgba(130, 96, 56, 0.045)';
  tctx.lineWidth = 0.7;
  for (let i = 0; i < 34; i++) {
    const fx = nextRand() * tileSize;
    const fy = nextRand() * tileSize;
    const angle = nextRand() * Math.PI * 2;
    const len = 4 + nextRand() * 10;
    tctx.beginPath();
    tctx.moveTo(fx, fy);
    tctx.quadraticCurveTo(
      fx + Math.cos(angle + 0.3) * len * 0.5,
      fy + Math.sin(angle + 0.3) * len * 0.5,
      fx + Math.cos(angle) * len,
      fy + Math.sin(angle) * len
    );
    tctx.stroke();
  }

  const pattern = ctx.createPattern(tile, 'repeat');
  if (pattern) {
    ctx.save();
    ctx.fillStyle = pattern;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
}

function drawSunbeam(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  palette: ArtPalette,
  isDark: boolean
) {
  ctx.save();
  const vignette = ctx.createLinearGradient(0, height, width, 0);
  vignette.addColorStop(
    0,
    isDark ? 'rgba(0, 0, 0, 0.28)' : 'rgba(164, 134, 96, 0.14)'
  );
  vignette.addColorStop(0.55, 'rgba(0, 0, 0, 0)');
  vignette.addColorStop(
    1,
    isDark ? 'rgba(0, 0, 0, 0.18)' : 'rgba(164, 134, 96, 0.1)'
  );
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();

  // Wide diagonal window sunbeam tailored for 16:9 widescreen composition
  const beams = [
    [
      { x: 240, y: -40 },
      { x: 760, y: -40 },
      { x: 1680, y: 420 },
      { x: 1680, y: 800 },
    ],
    [
      { x: -40, y: 80 },
      { x: 180, y: -40 },
      { x: 1680, y: 845 },
      { x: 1080, y: 960 },
    ],
  ];

  ctx.save();
  if ('filter' in ctx) {
    ctx.filter = 'blur(42px)';
  }

  for (let i = 0; i < beams.length; i++) {
    const poly = beams[i];
    const grad = ctx.createLinearGradient(140, 60, width * 0.92, height * 0.9);
    grad.addColorStop(0, palette.beamCore);
    grad.addColorStop(
      0.55,
      isDark ? 'rgba(234, 171, 94, 0.08)' : 'rgba(255, 249, 232, 0.56)'
    );
    grad.addColorStop(1, palette.beamEdge);

    ctx.beginPath();
    ctx.moveTo(poly[0].x, poly[0].y);
    for (let k = 1; k < poly.length; k++) {
      ctx.lineTo(poly[k].x, poly[k].y);
    }
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
  }
  ctx.restore();
}

function drawSpikeletCluster(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  scale: number,
  palette: ArtPalette
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  ctx.fillStyle = palette.blossomFill;
  ctx.strokeStyle = palette.stemDark;
  ctx.lineWidth = 1.25;

  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(side * 8, -9, side * 3, -21);
    ctx.quadraticCurveTo(0, -10, 0, 0);
    ctx.fill();
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.moveTo(0, -17);
  ctx.quadraticCurveTo(2, -26, -1, -33);
  ctx.strokeStyle = palette.stemMid;
  ctx.lineWidth = 0.95;
  ctx.stroke();

  ctx.restore();
}

function drawWildflowerUmbel(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  palette: ArtPalette
) {
  const rays = [
    { dx: -1.0, dy: -0.55, r: 4.5 },
    { dx: -0.62, dy: -0.88, r: 5.2 },
    { dx: -0.18, dy: -1.02, r: 5.5 },
    { dx: 0.28, dy: -0.95, r: 5.0 },
    { dx: 0.72, dy: -0.78, r: 4.8 },
    { dx: 1.05, dy: -0.45, r: 4.2 },
  ];

  for (const ray of rays) {
    const tx = cx + ray.dx * radius;
    const ty = cy + ray.dy * radius;

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.quadraticCurveTo(
      cx + ray.dx * radius * 0.45,
      cy + ray.dy * radius * 0.65,
      tx,
      ty
    );
    ctx.strokeStyle = palette.stemMid;
    ctx.lineWidth = 1.15;
    ctx.stroke();

    for (let p = 0; p < 4; p++) {
      const a = (p * Math.PI) / 2 + 0.4;
      const px = tx + Math.cos(a) * (ray.r * 0.55);
      const py = ty + Math.sin(a) * (ray.r * 0.55);
      ctx.beginPath();
      ctx.arc(px, py, ray.r * 0.48, 0, Math.PI * 2);
      ctx.fillStyle = palette.blossomFill;
      ctx.fill();
      ctx.strokeStyle = palette.stemDark;
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }
  }
}

function drawBotanicalIllustration(
  ctx: CanvasRenderingContext2D,
  height: number,
  palette: ArtPalette
) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Scaled proportionally for 900px 16:9 height along the lower-left edge
  const base1X = 112;
  const base1Y = height + 8;
  ctx.beginPath();
  ctx.moveTo(base1X, base1Y);
  ctx.bezierCurveTo(106, height - 155, 96, height - 350, 118, height - 535);
  ctx.strokeStyle = palette.stemDark;
  ctx.lineWidth = 2.0;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(132, base1Y);
  ctx.bezierCurveTo(130, height - 135, 146, height - 310, 168, height - 455);
  ctx.strokeStyle = palette.stemMid;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(154, base1Y);
  ctx.bezierCurveTo(168, height - 120, 198, height - 245, 212, height - 355);
  ctx.strokeStyle = palette.stemDark;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  const blades = [
    { sx: 108, sy: height - 70, cx: 56, cy: height - 185, ex: 36, ey: height - 290 },
    { sx: 120, sy: height - 42, cx: 175, cy: height - 145, ex: 245, ey: height - 215 },
    { sx: 145, sy: height - 30, cx: 215, cy: height - 95, ex: 288, ey: height - 135 },
    { sx: 104, sy: height - 130, cx: 68, cy: height - 240, ex: 54, ey: height - 335 },
  ];

  for (const b of blades) {
    ctx.beginPath();
    ctx.moveTo(b.sx, b.sy);
    ctx.quadraticCurveTo(b.cx, b.cy, b.ex, b.ey);
    ctx.strokeStyle = palette.stemDark;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  const spikelets = [
    { x: 106, y: height - 325, a: -0.45, s: 0.95 },
    { x: 104, y: height - 370, a: 0.36, s: 0.92 },
    { x: 106, y: height - 415, a: -0.42, s: 0.88 },
    { x: 109, y: height - 458, a: 0.34, s: 0.82 },
    { x: 114, y: height - 498, a: -0.28, s: 0.76 },
    { x: 118, y: height - 535, a: 0.08, s: 0.72 },
    { x: 152, y: height - 325, a: 0.38, s: 0.78 },
    { x: 159, y: height - 372, a: -0.32, s: 0.74 },
    { x: 164, y: height - 415, a: 0.28, s: 0.7 },
    { x: 168, y: height - 455, a: 0.14, s: 0.66 },
  ];

  for (const sp of spikelets) {
    drawSpikeletCluster(ctx, sp.x, sp.y, sp.a, sp.s, palette);
  }

  drawWildflowerUmbel(ctx, 212, height - 355, 36, palette);
  drawWildflowerUmbel(ctx, 182, height - 290, 24, palette);

  ctx.restore();
}

/**
 * Renders the active thought as a 16:9 Tweet / YouTube-thumbnail Sunbeam & Botanical Ink PNG.
 */
export async function exportThoughtAsImage(
  page: BookPage,
  pageNumber: number,
  theme: ThemeMode
): Promise<void> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with serif fallbacks if font loading settles with error
    }
  }

  const width = 1600;
  const height = 900;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const isDark = theme === 'dark';
  const palette = isDark ? DARK_PALETTE : LIGHT_PALETTE;

  // 1. Warm cotton paper base
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, palette.paperTop);
  bgGrad.addColorStop(1, palette.paperBottom);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // 2. Diagonal golden-hour window sunbeam
  drawSunbeam(ctx, width, height, palette, isDark);

  // 3. Delicate lower-left botanical ink illustration
  drawBotanicalIllustration(ctx, height, palette);

  // 4. Matte cotton paper texture & fibers
  drawPaperTexture(ctx, width, height, isDark);

  // 5. Centered serif typography (kept clear of the left botanical margin)
  const centerX = width * 0.54;
  const maxTextWidth = 940;
  const maxProseHeight = 520;

  let fontSize = 46;
  let lineHeight = fontSize * 1.52;
  let paragraphGap = fontSize * 0.8;
  let wrapped: string[][] = [];

  while (fontSize >= 24) {
    ctx.font = `400 ${fontSize}px Newsreader, Georgia, serif`;
    lineHeight = fontSize * 1.52;
    paragraphGap = fontSize * 0.8;
    wrapped = wrapParagraphs(ctx, page.content, maxTextWidth);

    const totalLines = wrapped.reduce((sum, lines) => sum + lines.length, 0);
    const totalHeight =
      totalLines * lineHeight + Math.max(0, wrapped.length - 1) * paragraphGap;

    if (totalHeight <= maxProseHeight) {
      break;
    }
    fontSize -= 2;
  }

  const totalLines = wrapped.reduce((sum, lines) => sum + lines.length, 0);
  const proseHeight =
    totalLines * lineHeight + Math.max(0, wrapped.length - 1) * paragraphGap;
  const attrHeight = 70;
  const totalBlockHeight = proseHeight + attrHeight;

  let cursorY = (height - totalBlockHeight) * 0.48 + fontSize * 0.85;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = palette.ink;
  ctx.font = `400 ${fontSize}px Newsreader, Georgia, serif`;

  for (let pIdx = 0; pIdx < wrapped.length; pIdx++) {
    const lines = wrapped[pIdx];
    for (const line of lines) {
      ctx.fillText(line, centerX, cursorY);
      cursorY += lineHeight;
    }
    if (pIdx < wrapped.length - 1) {
      cursorY += paragraphGap;
    }
  }

  // Italic attribution centered below quote
  const attribution = page.author ? `— ${page.author}` : '— Anonymous';
  ctx.fillStyle = palette.muted;
  ctx.font = `italic 400 ${Math.max(24, Math.round(fontSize * 0.72))}px Newsreader, Georgia, serif`;
  ctx.fillText(attribution, centerX, cursorY + 24);

  // 6. Subtle site signature in bottom-right corner ("✦ ethoughtner")
  ctx.textAlign = 'right';
  const brandX = width - 64;
  const brandY = height - 48;

  ctx.font = '400 28px Newsreader, Georgia, serif';
  ctx.fillStyle = palette.muted;
  const brandWidth = ctx.measureText(SITE_TITLE).width;
  ctx.fillText(SITE_TITLE, brandX, brandY);

  ctx.fillStyle = palette.accent;
  ctx.font = '400 22px Georgia, serif';
  ctx.fillText('✦', brandX - brandWidth - 12, brandY - 1);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/png')
  );
  if (!blob) return;

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `ethoughtner-thought-${pageNumber}.png`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
