import { SPREAD_POSITIONS, buildSpreadSynthesis } from '../data/tarotDeck.js';

function drawStar(ctx, cx, cy, spikes, outerR, innerR) {
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / spikes - Math.PI / 2;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 6) {
  if (!text) return y;
  const chars = Array.from(text);
  let line = '';
  let curY = y;
  let linesDrawn = 0;

  for (let i = 0; i < chars.length; i++) {
    const test = line + chars[i];
    if (ctx.measureText(test).width > maxWidth && line.length > 0) {
      linesDrawn++;
      if (linesDrawn >= maxLines) {
        ctx.fillText(`${line.slice(0, -1)}…`, x, curY);
        return curY + lineHeight;
      }
      ctx.fillText(line, x, curY);
      line = chars[i];
      curY += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, x, curY);
    curY += lineHeight;
  }
  return curY;
}

export function exportOraclePoster({
  entries,
  activeSlot = 0,
  spreadMode = 'single',
  wishText = '',
  theme,
  getArtworkCanvas,
}) {
  const revealed = (entries || []).filter((e) => e.revealed);
  if (revealed.length === 0) return false;

  const W = 1080;
  const H = 1680;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // 1. Deep theme-matched celestial cosmos backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, theme?.bgTop || '#060412');
  bg.addColorStop(0.45, theme?.bgMid || '#120c2c');
  bg.addColorStop(1, theme?.bgBottom || '#1c113a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Soft celestial nebula aura behind cards
  const aura = ctx.createRadialGradient(W / 2, 620, 40, W / 2, 620, 560);
  aura.addColorStop(0, `${theme?.fresnelRimA || '#7a6bff'}44`);
  aura.addColorStop(0.5, `${theme?.goldColor || '#f3cf7a'}18`);
  aura.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, W, H);

  // Fine starry dust field
  ctx.save();
  for (let i = 0; i < 140; i++) {
    const sx = ((i * 239 + 71) % 1000) / 1000 * (W - 100) + 50;
    const sy = ((i * 419 + 137) % 1000) / 1000 * (H - 120) + 60;
    const sr = (i % 5 === 0) ? 2.4 : 1.2;
    ctx.globalAlpha = 0.25 + ((i * 37) % 65) / 100;
    ctx.fillStyle = i % 3 === 0 ? '#ffffff' : (theme?.goldColor || '#f3cf7a');
    if (sr > 2) {
      drawStar(ctx, sx, sy, 4, sr * 2.8, sr * 0.7);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // 2. Ornate Art-Nouveau Gold Filigree Borders
  const goldGrad = ctx.createLinearGradient(40, 40, W - 40, H - 40);
  goldGrad.addColorStop(0, '#fff0c4');
  goldGrad.addColorStop(0.35, theme?.goldColor || '#f3cf7a');
  goldGrad.addColorStop(0.7, '#ffe8ae');
  goldGrad.addColorStop(1, '#c99442');

  ctx.save();
  ctx.strokeStyle = goldGrad;
  ctx.lineWidth = 3.5;
  ctx.strokeRect(38, 38, W - 76, H - 76);
  ctx.lineWidth = 1.4;
  ctx.globalAlpha = 0.65;
  ctx.strokeRect(54, 54, W - 108, H - 108);

  // Corner star medallions
  ctx.globalAlpha = 0.95;
  ctx.fillStyle = goldGrad;
  [
    [66, 66],
    [W - 66, 66],
    [66, H - 66],
    [W - 66, H - 66],
  ].forEach(([cx, cy]) => {
    drawStar(ctx, cx, cy, 4, 16, 5);
    ctx.fill();
  });
  ctx.restore();

  // 3. Top Header & Date Stamp
  const now = new Date();
  const dateStr = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`;

  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = goldGrad;
  ctx.font = '600 22px "Cinzel", Georgia, serif';
  ctx.fillText('✦  ARCANA · CELESTIAL ORACLE  ✦', W / 2, 118);

  ctx.fillStyle = '#fff5dc';
  ctx.font = '700 44px "Noto Serif SC", "Songti SC", serif';
  ctx.fillText(spreadMode === 'three' ? '秘境水晶球 · 三牌圣三角神谕' : '秘境水晶球 · 今日星象神谕', W / 2, 180);

  ctx.fillStyle = 'rgba(243, 207, 122, 0.72)';
  ctx.font = '500 20px "Cinzel", Georgia, serif';
  ctx.fillText(`${dateStr}  ·  ${theme?.name || '暗夜破雾·星穹'}`, W / 2, 222);

  // Optional Wish Inscription Ribbon
  let contentTopY = 264;
  if (wishText && wishText.trim()) {
    const cleanWish = wishText.trim().slice(0, 34);
    ctx.fillStyle = 'rgba(243, 207, 122, 0.12)';
    ctx.strokeStyle = 'rgba(243, 207, 122, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(140, 248, W - 280, 54, 27);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffe9b2';
    ctx.font = '600 23px "Noto Serif SC", "Songti SC", serif';
    ctx.fillText(`所问心愿 · 「${cleanWish}」`, W / 2, 283);
    contentTopY = 332;
  }
  ctx.restore();

  // 4. Draw Actual High-Res Tarot Card Artwork(s)
  const drawCardArt = (entry, cx, cy, cardW, cardH) => {
    const artCanvas = getArtworkCanvas?.(entry.card.id);
    ctx.save();
    ctx.translate(cx, cy);

    // Luminous backdrop shadow behind card
    ctx.shadowColor = `${entry.card.primaryColor}88`;
    ctx.shadowBlur = 34;
    ctx.fillStyle = '#090614';
    ctx.beginPath();
    ctx.roundRect(-cardW / 2 - 4, -cardH / 2 - 4, cardW + 8, cardH + 8, 14);
    ctx.fill();
    ctx.shadowBlur = 0;

    if (entry.reversed) {
      ctx.rotate(Math.PI);
    }
    if (artCanvas) {
      ctx.drawImage(artCanvas, -cardW / 2, -cardH / 2, cardW, cardH);
    }

    ctx.strokeStyle = goldGrad;
    ctx.lineWidth = 3;
    ctx.strokeRect(-cardW / 2, -cardH / 2, cardW, cardH);
    ctx.restore();
  };

  let textStartY = 980;
  const isThreeFull = spreadMode === 'three' && revealed.length >= 3;

  if (isThreeFull) {
    const cw = 264;
    const ch = 454;
    const cy = contentTopY + ch / 2 + 32;
    const xs = [W / 2 - 310, W / 2, W / 2 + 310];

    revealed.slice(0, 3).forEach((entry, idx) => {
      const pos = SPREAD_POSITIONS[entry.slotIndex] || SPREAD_POSITIONS[idx];
      drawCardArt(entry, xs[idx], cy, cw, ch);

      ctx.save();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#f3cf7a';
      ctx.font = '600 21px "Noto Serif SC", serif';
      ctx.fillText(`${pos.zh} · ${pos.en}`, xs[idx], contentTopY + 12);

      ctx.fillStyle = '#fff3d4';
      ctx.font = '700 25px "Noto Serif SC", serif';
      ctx.fillText(
        `${entry.card.roman} ${entry.card.nameZh}（${entry.reversed ? '逆位' : '正位'}）`,
        xs[idx],
        cy + ch / 2 + 42
      );
      ctx.restore();
    });

    textStartY = cy + ch / 2 + 102;
  } else {
    const focusEntry = entries[activeSlot]?.revealed ? entries[activeSlot] : revealed[revealed.length - 1];
    const cw = 368;
    const ch = 632;
    const cy = contentTopY + ch / 2 + 14;
    drawCardArt(focusEntry, W / 2, cy, cw, ch);
    textStartY = cy + ch / 2 + 58;
  }

  // 5. Oracle Typography, Keywords, Quote & Insight / Synthesis
  const focusEntry = entries[activeSlot]?.revealed ? entries[activeSlot] : revealed[revealed.length - 1];
  const card = focusEntry.card;
  const detail = focusEntry.reversed ? card.reversed : card.upright;

  ctx.save();
  ctx.textAlign = 'center';

  // Ornamental divider
  ctx.strokeStyle = 'rgba(243, 207, 122, 0.42)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(140, textStartY - 26);
  ctx.lineTo(W / 2 - 36, textStartY - 26);
  ctx.moveTo(W / 2 + 36, textStartY - 26);
  ctx.lineTo(W - 140, textStartY - 26);
  ctx.stroke();
  ctx.fillStyle = goldGrad;
  drawStar(ctx, W / 2, textStartY - 26, 4, 12, 4);
  ctx.fill();

  let cursorY = textStartY + 18;

  if (!isThreeFull) {
    ctx.fillStyle = '#fff5da';
    ctx.font = '700 44px "Noto Serif SC", serif';
    ctx.fillText(`${card.roman} · ${card.nameZh}  ·  ${focusEntry.reversed ? '逆位' : '正位'}`, W / 2, cursorY);
    cursorY += 44;

    ctx.fillStyle = '#e7c678';
    ctx.font = '600 22px "Noto Serif SC", serif';
    ctx.fillText(`${card.element}   |   ${detail.keywords.join(' · ')}`, W / 2, cursorY);
    cursorY += 54;
  } else {
    ctx.fillStyle = '#fff5da';
    ctx.font = '700 34px "Noto Serif SC", serif';
    ctx.fillText('✦  三牌星象总谕  ✦', W / 2, cursorY);
    cursorY += 54;
  }

  // Highlighted Poetic Quote Panel
  const quoteText = isThreeFull ? buildSpreadSynthesis(revealed.slice(0, 3)) : detail.oracle;
  ctx.fillStyle = 'rgba(243, 207, 122, 0.1)';
  ctx.strokeStyle = 'rgba(243, 207, 122, 0.38)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(108, cursorY - 34, W - 216, isThreeFull ? 186 : 122, 18);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fff7e0';
  ctx.font = isThreeFull ? '600 27px "Noto Serif SC", serif' : 'italic 600 30px "Noto Serif SC", serif';
  cursorY = wrapText(ctx, quoteText, W / 2, cursorY + 16, W - 270, 44, 4);

  cursorY += isThreeFull ? 66 : 48;

  // Secondary guidance / focused card quote
  ctx.fillStyle = '#f3cf7a';
  ctx.font = '600 22px "Noto Serif SC", serif';
  ctx.fillText(isThreeFull ? `聚焦指引 · ${card.nameZh}（${focusEntry.reversed ? '逆位' : '正位'}）` : '✦ 星象指引 ✦', W / 2, cursorY);
  cursorY += 40;

  ctx.fillStyle = 'rgba(244, 236, 224, 0.9)';
  ctx.font = '400 24px "Noto Serif SC", serif';
  const bodyCopy = isThreeFull ? `${detail.oracle} ${detail.guidance}` : `${detail.insight} ${detail.guidance}`;
  wrapText(ctx, bodyCopy, W / 2, cursorY, W - 210, 39, 5);

  // Footer seal
  ctx.fillStyle = 'rgba(243, 207, 122, 0.65)';
  ctx.font = '500 18px "Cinzel", Georgia, serif';
  ctx.fillText('MAGIC CRYSTAL BALL  ·  STARLIGHT & TAROT DIVINATION', W / 2, H - 82);
  ctx.restore();

  // Trigger instant PNG download
  const link = document.createElement('a');
  const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  link.download = `秘境水晶球-神谕星签-${stamp}.png`;
  link.href = canvas.toDataURL('image/png');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return true;
}
