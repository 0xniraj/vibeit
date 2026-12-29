const CARD_W = 1080;
const CARD_H = 1350;
const FONT_FAMILY =
  '"Inter Variable", "Inter", "Helvetica Neue", Arial, system-ui, sans-serif';

const PALETTES = {
  light: {
    paper: '#f7f5f0',
    surface: '#fdfcf9',
    surface2: '#efebe3',
    ink: '#2a2723',
    ink2: '#4d4943',
    ink3: '#6e6a62',
    edge: 'rgba(42, 39, 35, 0.16)',
    edgeStrong: 'rgba(42, 39, 35, 0.28)',
  },
  dark: {
    paper: '#161513',
    surface: '#1e1d1b',
    surface2: '#272523',
    ink: '#e6e2da',
    ink2: '#c2bdb3',
    ink3: '#9a958b',
    edge: 'rgba(255, 255, 255, 0.12)',
    edgeStrong: 'rgba(255, 255, 255, 0.24)',
  },
};

function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapText(ctx, text, maxWidth) {
  const words = String(text ?? '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines = [];
  let line = words[0];

  for (let i = 1; i < words.length; i += 1) {
    const candidate = `${line} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      line = candidate;
    } else {
      lines.push(line);
      line = words[i];
    }
  }
  lines.push(line);
  return lines;
}

function loadPortraitImage(src) {
  if (!src) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = async () => {
      if (typeof img.decode === 'function') {
        try {
          await img.decode();
        } catch {
          // Image already loaded; proceed with painting.
        }
      }
      resolve(img);
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function fitQuoteLayout(ctx, text, sourceText, maxWidth, maxHeight) {
  const sizes = [48, 42, 36, 32, 28, 24];
  let sourceLines = [];
  let sourceBlockHeight = 0;

  if (sourceText) {
    ctx.font = `500 22px ${FONT_FAMILY}`;
    sourceLines = wrapText(ctx, sourceText, maxWidth);
    sourceBlockHeight = 20 + sourceLines.length * 30;
  }

  for (const size of sizes) {
    const lineHeight = Math.round(size * 1.32);
    ctx.font = `600 ${size}px ${FONT_FAMILY}`;
    const lines = wrapText(ctx, text, maxWidth);
    const totalHeight = lines.length * lineHeight + sourceBlockHeight;
    if (totalHeight <= maxHeight || size === sizes[sizes.length - 1]) {
      return { size, lineHeight, lines, sourceLines, sourceBlockHeight, totalHeight };
    }
  }

  return {
    size: 24,
    lineHeight: 32,
    lines: [],
    sourceLines,
    sourceBlockHeight,
    totalHeight: sourceBlockHeight,
  };
}

export async function renderShareCard(
  canvas,
  { author, text, subLabel, isParody, isDark }
) {
  if (!canvas || !author) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  canvas.width = CARD_W;
  canvas.height = CARD_H;

  const palette = isDark ? PALETTES.dark : PALETTES.light;
  const portrait = await loadPortraitImage(author.portrait);

  // Outer warm paper background
  ctx.fillStyle = palette.paper;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  // Inner framed surface card
  const cardX = 56;
  const cardY = 56;
  const cardW = CARD_W - 112;
  const cardH = CARD_H - 112;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 28);
  ctx.fillStyle = palette.surface;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = palette.edge;
  ctx.stroke();

  const innerLeft = cardX + 72;
  const innerRight = cardX + cardW - 72;
  const innerW = innerRight - innerLeft;

  // Top-left decorative quote mark tile
  drawRoundedRect(ctx, innerLeft, 108, 56, 56, 14);
  ctx.fillStyle = palette.surface2;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = palette.edge;
  ctx.stroke();

  ctx.fillStyle = palette.ink3;
  ctx.font = `700 28px Georgia, "Times New Roman", serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('“”', innerLeft + 28, 140);

  // Top-right label pill (always names parody attribution when parody)
  const badgeText = isParody
    ? subLabel || `Parody, after ${author.name}`
    : 'Motivate · Original';
  ctx.font = `650 26px ${FONT_FAMILY}`;
  const pillW = Math.min(innerW - 80, Math.ceil(ctx.measureText(badgeText).width) + 48);
  const pillH = 56;
  const pillX = innerRight - pillW;
  const pillY = 108;
  drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 14);
  ctx.fillStyle = palette.surface2;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = palette.edgeStrong;
  ctx.stroke();

  ctx.fillStyle = palette.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(badgeText, pillX + pillW / 2, pillY + pillH / 2 + 1, pillW - 28);

  // Centered 3:4 portrait frame
  const pw = 420;
  const ph = 560;
  const px = (CARD_W - pw) / 2;
  const py = 200;

  ctx.save();
  drawRoundedRect(ctx, px, py, pw, ph, 20);
  ctx.clip();
  ctx.fillStyle = '#b8b2a7';
  ctx.fillRect(px, py, pw, ph);

  if (portrait && portrait.naturalWidth > 0 && portrait.naturalHeight > 0) {
    const imgRatio = portrait.naturalWidth / portrait.naturalHeight;
    const boxRatio = pw / ph;
    let sx = 0;
    let sy = 0;
    let sw = portrait.naturalWidth;
    let sh = portrait.naturalHeight;

    if (imgRatio > boxRatio) {
      sw = portrait.naturalHeight * boxRatio;
      sx = (portrait.naturalWidth - sw) / 2;
    } else if (imgRatio < boxRatio) {
      sh = portrait.naturalWidth / boxRatio;
      sy = 0; // Anchor to top so heads never crop
    }

    ctx.drawImage(portrait, sx, sy, sw, sh, px, py, pw, ph);
  }
  ctx.restore();

  drawRoundedRect(ctx, px, py, pw, ph, 20);
  ctx.lineWidth = 2;
  ctx.strokeStyle = palette.edgeStrong;
  ctx.stroke();

  // Quote & optional source block (vertically centered between portrait and footer)
  const textTop = 804;
  const textBottom = 1124;
  const sourceText = !isParody && subLabel ? subLabel : '';
  const layout = fitQuoteLayout(ctx, text, sourceText, 800, textBottom - textTop);
  const startY = textTop + Math.max(0, (textBottom - textTop - layout.totalHeight) / 2);

  ctx.fillStyle = palette.ink;
  ctx.font = `600 ${layout.size}px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';

  layout.lines.forEach((line, index) => {
    ctx.fillText(line, CARD_W / 2, startY + index * layout.lineHeight);
  });

  if (layout.sourceLines.length > 0) {
    const sourceStartY = startY + layout.lines.length * layout.lineHeight + 20;
    ctx.fillStyle = palette.ink3;
    ctx.font = `500 22px ${FONT_FAMILY}`;
    layout.sourceLines.forEach((line, index) => {
      ctx.fillText(line, CARD_W / 2, sourceStartY + index * 30);
    });
  }

  // Bottom author + Vibeit strip
  const dividerY = 1152;
  ctx.beginPath();
  ctx.moveTo(innerLeft, dividerY);
  ctx.lineTo(innerRight, dividerY);
  ctx.lineWidth = 2;
  ctx.strokeStyle = palette.edge;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = palette.ink;
  ctx.font = `700 30px ${FONT_FAMILY}`;
  ctx.fillText(author.name, innerLeft, 1212);

  ctx.fillStyle = palette.ink3;
  ctx.font = `500 22px ${FONT_FAMILY}`;
  ctx.fillText(`${author.shortRole} · ${author.era}`, innerLeft, 1248);

  // Inverted neutral Vibeit badge
  const bw = 132;
  const bh = 54;
  const bx = innerRight - bw;
  const by = 1196;
  drawRoundedRect(ctx, bx, by, bw, bh, 14);
  ctx.fillStyle = palette.ink;
  ctx.fill();

  ctx.fillStyle = palette.paper;
  ctx.font = `700 26px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Vibeit', bx + bw / 2, by + bh / 2 + 1);
}

export function canvasToBlob(canvas, format = 'png') {
  const isJpeg = format === 'jpeg';
  const mime = isJpeg ? 'image/jpeg' : 'image/png';
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error(`Could not export ${format.toUpperCase()} image.`));
        }
      },
      mime,
      isJpeg ? 0.94 : undefined
    );
  });
}

export function shareFilename(authorId, quoteId, format = 'png') {
  const ext = format === 'jpeg' ? 'jpg' : 'png';
  const stem = quoteId || authorId || 'quote';
  return `vibeit-${stem}.${ext}`;
}
