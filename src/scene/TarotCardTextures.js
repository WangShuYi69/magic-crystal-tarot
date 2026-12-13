import * as THREE from 'three';

const CARD_W = 512;
const CARD_H = 880;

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

function drawCrescent(ctx, cx, cy, r, offsetRatio = 0.42, angle = 0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0.35 * Math.PI, 1.65 * Math.PI, false);
  ctx.arc(r * offsetRatio, 0, r * 0.86, 1.52 * Math.PI, 0.48 * Math.PI, true);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawCornerFiligree(ctx, w, h, gold) {
  const pad = 26;
  ctx.save();
  ctx.strokeStyle = gold;
  ctx.lineWidth = 3;
  ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);

  ctx.lineWidth = 1.4;
  ctx.globalAlpha = 0.72;
  ctx.strokeRect(pad + 10, pad + 10, w - (pad + 10) * 2, h - (pad + 10) * 2);

  // Inner arch frame
  ctx.globalAlpha = 0.85;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(52, 718);
  ctx.lineTo(52, 235);
  ctx.arc(w / 2, 235, w / 2 - 52, Math.PI, 0, false);
  ctx.lineTo(w - 52, 718);
  ctx.closePath();
  ctx.stroke();

  // Four corner diamond stars
  const corners = [
    [pad + 18, pad + 18],
    [w - pad - 18, pad + 18],
    [pad + 18, h - pad - 18],
    [w - pad - 18, h - pad - 18],
  ];
  ctx.fillStyle = gold;
  ctx.globalAlpha = 0.95;
  corners.forEach(([x, y]) => {
    drawStar(ctx, x, y, 4, 12, 4);
    ctx.fill();
  });
  ctx.restore();
}

function scatterBackgroundStars(ctx, seed, count, w, h, tint = '#ffe8b0') {
  let s = seed * 9301 + 49297;
  const rand = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  ctx.save();
  for (let i = 0; i < count; i++) {
    const x = 56 + rand() * (w - 112);
    const y = 90 + rand() * (h - 270);
    const r = 0.9 + rand() * 2.4;
    ctx.globalAlpha = 0.22 + rand() * 0.65;
    ctx.fillStyle = i % 3 === 0 ? '#ffffff' : tint;
    if (r > 2.4) {
      drawStar(ctx, x, y, 4, r * 2.6, r * 0.7);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawArcanaIllustration(ctx, card, goldGrad, foilCtx) {
  const cx = CARD_W / 2;
  const cy = 408;

  const paintBoth = (fn) => {
    fn(ctx, false);
    if (foilCtx) fn(foilCtx, true);
  };

  switch (card.id) {
    case 'fool': {
      // Radiant dawn sun behind soaring golden feathers & cliff silhouette
      const sunGrad = ctx.createRadialGradient(cx, 250, 12, cx, 250, 175);
      sunGrad.addColorStop(0, 'rgba(255, 244, 198, 0.95)');
      sunGrad.addColorStop(0.45, 'rgba(255, 210, 118, 0.35)');
      sunGrad.addColorStop(1, 'rgba(255, 210, 118, 0)');
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.arc(cx, 250, 175, 0, Math.PI * 2);
      ctx.fill();

      paintBoth((c, isFoil) => {
        c.save();
        c.strokeStyle = isFoil ? '#ffffff' : goldGrad;
        c.fillStyle = isFoil ? '#ffffff' : goldGrad;

        // Dawn sun rays
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2;
          c.lineWidth = i % 2 === 0 ? 2.5 : 1.2;
          c.beginPath();
          c.moveTo(cx + Math.cos(a) * 58, 250 + Math.sin(a) * 58);
          c.lineTo(cx + Math.cos(a) * (i % 2 === 0 ? 115 : 88), 250 + Math.sin(a) * (i % 2 === 0 ? 115 : 88));
          c.stroke();
        }
        c.beginPath();
        c.arc(cx, 250, 46, 0, Math.PI * 2);
        c.lineWidth = 3;
        c.stroke();

        // Sweeping luminous wind spiral
        c.lineWidth = 2.6;
        c.beginPath();
        c.moveTo(95, 620);
        c.bezierCurveTo(185, 515, 365, 520, 355, 390);
        c.bezierCurveTo(345, 310, 190, 330, 210, 415);
        c.stroke();

        // Stylized soaring bird / feather silhouette in center
        c.beginPath();
        c.moveTo(cx - 88, 425);
        c.quadraticCurveTo(cx - 20, 345, cx, 412);
        c.quadraticCurveTo(cx + 30, 335, cx + 96, 405);
        c.quadraticCurveTo(cx + 22, 385, cx, 438);
        c.quadraticCurveTo(cx - 25, 392, cx - 88, 425);
        c.fill();

        // White mystic rose blossom below
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          c.beginPath();
          c.ellipse(cx + Math.cos(a) * 24, 545 + Math.sin(a) * 24, 18, 10, a, 0, Math.PI * 2);
          c.lineWidth = 2;
          c.stroke();
        }
        drawStar(c, cx, 545, 8, 18, 8);
        c.fill();

        // Cliff edge geometry
        c.beginPath();
        c.moveTo(64, 708);
        c.lineTo(195, 610);
        c.lineTo(240, 650);
        c.lineTo(175, 708);
        c.closePath();
        c.globalAlpha = isFoil ? 0.55 : 0.7;
        c.stroke();
        c.restore();
      });
      break;
    }

    case 'magician': {
      const aura = ctx.createRadialGradient(cx, cy, 18, cx, cy, 200);
      aura.addColorStop(0, 'rgba(255, 204, 112, 0.55)');
      aura.addColorStop(0.55, 'rgba(155, 92, 255, 0.22)');
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, cy, 200, 0, Math.PI * 2);
      ctx.fill();

      paintBoth((c, isFoil) => {
        c.save();
        c.strokeStyle = isFoil ? '#ffffff' : goldGrad;
        c.fillStyle = isFoil ? '#ffffff' : goldGrad;

        // Infinity lemniscate (∞) at top
        c.lineWidth = 4;
        c.beginPath();
        for (let t = 0; t <= Math.PI * 2 + 0.05; t += 0.06) {
          const denom = 1 + Math.sin(t) * Math.sin(t);
          const x = cx + (76 * Math.cos(t)) / denom;
          const y = 212 + (54 * Math.sin(t) * Math.cos(t)) / denom;
          if (t === 0) c.moveTo(x, y);
          else c.lineTo(x, y);
        }
        c.stroke();

        // Sacred alchemy circle & hexagram
        c.lineWidth = 2.6;
        c.beginPath();
        c.arc(cx, 445, 138, 0, Math.PI * 2);
        c.stroke();
        c.lineWidth = 1.6;
        c.beginPath();
        c.arc(cx, 445, 118, 0, Math.PI * 2);
        c.stroke();

        // Upward & downward triangles (as above, so below)
        const tri = (dir) => {
          c.beginPath();
          for (let i = 0; i <= 3; i++) {
            const a = (i / 3) * Math.PI * 2 + (dir > 0 ? -Math.PI / 2 : Math.PI / 2);
            const x = cx + Math.cos(a) * 116;
            const y = 445 + Math.sin(a) * 116;
            if (i === 0) c.moveTo(x, y);
            else c.lineTo(x, y);
          }
          c.stroke();
        };
        c.lineWidth = 2.5;
        tri(1);
        tri(-1);

        // Central luminous wand / obelisk pillar
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(cx, 285);
        c.lineTo(cx, 625);
        c.stroke();
        drawStar(c, cx, 285, 8, 28, 10);
        c.fill();
        drawStar(c, cx, 445, 4, 34, 12);
        c.fill();

        // Four elemental emblems at cardinal points
        c.font = '700 30px "Segoe UI Symbol", serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText('🜂', cx, 326);
        c.fillText('🜄', cx, 566);
        c.fillText('🜁', cx - 122, 445);
        c.fillText('🜃', cx + 122, 445);
        c.restore();
      });
      break;
    }

    case 'high_priestess': {
      const glow = ctx.createRadialGradient(cx, 330, 15, cx, 360, 210);
      glow.addColorStop(0, 'rgba(204, 236, 255, 0.65)');
      glow.addColorStop(0.55, 'rgba(110, 128, 255, 0.25)');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, 360, 210, 0, Math.PI * 2);
      ctx.fill();

      paintBoth((c, isFoil) => {
        c.save();
        c.strokeStyle = isFoil ? '#ffffff' : goldGrad;
        c.fillStyle = isFoil ? '#ffffff' : goldGrad;

        // Twin temple pillars (B & J)
        c.lineWidth = 2.4;
        c.strokeRect(86, 255, 58, 410);
        c.strokeRect(CARD_W - 144, 255, 58, 410);
        c.font = '700 38px "Cinzel", serif';
        c.textAlign = 'center';
        c.fillText('B', 115, 465);
        c.fillText('J', CARD_W - 115, 465);

        // Triple Moon crown at center top
        c.beginPath();
        c.arc(cx, 305, 46, 0, Math.PI * 2);
        c.lineWidth = 3.2;
        c.stroke();
        drawCrescent(c, cx - 70, 305, 32, 0.42, 0);
        drawCrescent(c, cx + 70, 305, 32, 0.42, Math.PI);

        // Serene veil & sacred scroll diamond
        c.beginPath();
        c.moveTo(cx, 368);
        c.lineTo(cx + 68, 472);
        c.lineTo(cx, 576);
        c.lineTo(cx - 68, 472);
        c.closePath();
        c.lineWidth = 2.5;
        c.stroke();
        drawStar(c, cx, 472, 8, 28, 9);
        c.fill();

        // Rippling moonlit water waves below
        for (let row = 0; row < 4; row++) {
          const y = 602 + row * 24;
          c.lineWidth = 2;
          c.beginPath();
          for (let x = 152; x <= CARD_W - 152; x += 6) {
            const wy = y + Math.sin((x - 152) * 0.055 + row) * 6;
            if (x === 152) c.moveTo(x, wy);
            else c.lineTo(x, wy);
          }
          c.stroke();
        }
        c.restore();
      });
      break;
    }

    case 'empress': {
      const glow = ctx.createRadialGradient(cx, 405, 16, cx, 405, 200);
      glow.addColorStop(0, 'rgba(120, 245, 185, 0.48)');
      glow.addColorStop(0.55, 'rgba(255, 210, 128, 0.24)');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, 405, 200, 0, Math.PI * 2);
      ctx.fill();

      paintBoth((c, isFoil) => {
        c.save();
        c.strokeStyle = isFoil ? '#ffffff' : goldGrad;
        c.fillStyle = isFoil ? '#ffffff' : goldGrad;

        // 12-star crown arc above
        for (let i = 0; i < 12; i++) {
          const a = Math.PI + (i / 11) * Math.PI;
          const sx = cx + Math.cos(a) * 124;
          const sy = 315 + Math.sin(a) * 95;
          drawStar(c, sx, sy, 4, i % 2 === 0 ? 14 : 9, 4);
          c.fill();
        }

        // Venus emblem & blossoming sacred lotus in center
        c.lineWidth = 3.5;
        c.beginPath();
        c.arc(cx, 405, 68, 0, Math.PI * 2);
        c.stroke();
        c.beginPath();
        c.moveTo(cx, 473);
        c.lineTo(cx, 595);
        c.moveTo(cx - 46, 535);
        c.lineTo(cx + 46, 535);
        c.stroke();

        // Blooming botanical lotus petals around Venus disc
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2;
          c.save();
          c.translate(cx, 405);
          c.rotate(a);
          c.lineWidth = 2;
          c.beginPath();
          c.ellipse(0, -104, 16, 36, 0, 0, Math.PI * 2);
          c.stroke();
          c.restore();
        }

        // Crescent cradling base
        drawCrescent(c, cx, 632, 42, 0.45, Math.PI / 2);
        c.restore();
      });
      break;
    }

    case 'lovers': {
      const glow = ctx.createRadialGradient(cx, 370, 20, cx, 370, 210);
      glow.addColorStop(0, 'rgba(255, 155, 195, 0.58)');
      glow.addColorStop(0.55, 'rgba(255, 212, 138, 0.25)');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, 370, 210, 0, Math.PI * 2);
      ctx.fill();

      paintBoth((c, isFoil) => {
        c.save();
        c.strokeStyle = isFoil ? '#ffffff' : goldGrad;
        c.fillStyle = isFoil ? '#ffffff' : goldGrad;

        // Radiant winged sun blessing from above
        drawStar(c, cx, 245, 12, 54, 24);
        c.fill();
        c.lineWidth = 2.4;
        c.beginPath();
        c.moveTo(cx - 155, 235);
        c.quadraticCurveTo(cx - 82, 200, cx - 44, 248);
        c.quadraticCurveTo(cx - 95, 266, cx - 140, 285);
        c.moveTo(cx + 155, 235);
        c.quadraticCurveTo(cx + 82, 200, cx + 44, 248);
        c.quadraticCurveTo(cx + 95, 266, cx + 140, 285);
        c.stroke();

        // Intertwined double-helix celestial ribbons
        c.lineWidth = 3.2;
        for (let strand = 0; strand < 2; strand++) {
          const phase = strand * Math.PI;
          c.beginPath();
          for (let y = 320; y <= 650; y += 6) {
            const t = ((y - 320) / 330) * Math.PI * 3.0;
            const x = cx + Math.sin(t + phase) * 78;
            if (y === 320) c.moveTo(x, y);
            else c.lineTo(x, y);
          }
          c.stroke();
        }

        // Twin interlocking sun & moon orbs
        c.lineWidth = 3;
        c.beginPath();
        c.arc(cx - 46, 472, 68, 0, Math.PI * 2);
        c.stroke();
        c.beginPath();
        c.arc(cx + 46, 472, 68, 0, Math.PI * 2);
        c.stroke();
        drawStar(c, cx, 472, 4, 26, 9);
        c.fill();
        c.restore();
      });
      break;
    }

    case 'wheel': {
      const glow = ctx.createRadialGradient(cx, 422, 16, cx, 422, 205);
      glow.addColorStop(0, 'rgba(255, 224, 130, 0.58)');
      glow.addColorStop(0.55, 'rgba(116, 138, 255, 0.24)');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, 422, 205, 0, Math.PI * 2);
      ctx.fill();

      paintBoth((c, isFoil) => {
        c.save();
        c.strokeStyle = isFoil ? '#ffffff' : goldGrad;
        c.fillStyle = isFoil ? '#ffffff' : goldGrad;

        const wy = 425;
        const radii = [166, 140, 96, 40];
        radii.forEach((r, idx) => {
          c.lineWidth = idx === 0 ? 4 : 2.2;
          c.beginPath();
          c.arc(cx, wy, r, 0, Math.PI * 2);
          c.stroke();
        });

        // 8 ornate spokes
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          c.lineWidth = i % 2 === 0 ? 3 : 1.8;
          c.beginPath();
          c.moveTo(cx + Math.cos(a) * 40, wy + Math.sin(a) * 40);
          c.lineTo(cx + Math.cos(a) * 166, wy + Math.sin(a) * 166);
          c.stroke();

          // Rim nodes
          c.beginPath();
          c.arc(cx + Math.cos(a) * 166, wy + Math.sin(a) * 166, 7, 0, Math.PI * 2);
          c.fill();
        }

        // T-A-R-O & alchemical letters in the ring band
        const letters = ['T', '☉', 'A', '☽', 'R', '☿', 'O', '♃'];
        c.font = '700 28px "Cinzel", "Segoe UI Symbol", serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        letters.forEach((ch, idx) => {
          const a = (idx / 8) * Math.PI * 2 - Math.PI / 2 + Math.PI / 8;
          c.fillText(ch, cx + Math.cos(a) * 118, wy + Math.sin(a) * 118);
        });

        drawStar(c, cx, wy, 8, 30, 11);
        c.fill();
        c.restore();
      });
      break;
    }

    case 'death': {
      // Dramatic luminous eclipse over dark mystic rose
      const corona = ctx.createRadialGradient(cx, 335, 68, cx, 335, 195);
      corona.addColorStop(0, 'rgba(215, 155, 255, 0.95)');
      corona.addColorStop(0.35, 'rgba(255, 165, 110, 0.42)');
      corona.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = corona;
      ctx.beginPath();
      ctx.arc(cx, 335, 195, 0, Math.PI * 2);
      ctx.fill();

      // Dark obsidian eclipse disc
      ctx.fillStyle = '#090410';
      ctx.beginPath();
      ctx.arc(cx, 335, 72, 0, Math.PI * 2);
      ctx.fill();

      paintBoth((c, isFoil) => {
        c.save();
        c.strokeStyle = isFoil ? '#ffffff' : goldGrad;
        c.fillStyle = isFoil ? '#ffffff' : goldGrad;

        // Blazing eclipse corona ring & solar spikes
        c.lineWidth = 4;
        c.beginPath();
        c.arc(cx, 335, 74, 0, Math.PI * 2);
        c.stroke();

        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * Math.PI * 2;
          const len = i % 3 === 0 ? 142 : 106;
          c.lineWidth = i % 3 === 0 ? 2.5 : 1.2;
          c.beginPath();
          c.moveTo(cx + Math.cos(a) * 78, 335 + Math.sin(a) * 78);
          c.lineTo(cx + Math.cos(a) * len, 335 + Math.sin(a) * len);
          c.stroke();
        }

        // Five-petal mystic rebirth rose below
        const ry = 555;
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
          c.save();
          c.translate(cx, ry);
          c.rotate(a);
          c.lineWidth = 2.6;
          c.beginPath();
          c.ellipse(0, -44, 24, 38, 0, 0, Math.PI * 2);
          c.stroke();
          c.restore();
        }
        drawStar(c, cx, ry, 5, 22, 9);
        c.fill();
        c.restore();
      });
      break;
    }

    case 'tower': {
      const flash = ctx.createRadialGradient(cx + 35, 265, 10, cx, 360, 215);
      flash.addColorStop(0, 'rgba(255, 232, 165, 0.85)');
      flash.addColorStop(0.4, 'rgba(176, 115, 255, 0.42)');
      flash.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = flash;
      ctx.beginPath();
      ctx.arc(cx, 360, 215, 0, Math.PI * 2);
      ctx.fill();

      paintBoth((c, isFoil) => {
        c.save();
        c.strokeStyle = isFoil ? '#ffffff' : goldGrad;
        c.fillStyle = isFoil ? '#ffffff' : goldGrad;

        // Tall tapered obsidian spire
        c.lineWidth = 3.2;
        c.beginPath();
        c.moveTo(cx - 66, 685);
        c.lineTo(cx - 42, 335);
        c.lineTo(cx + 42, 335);
        c.lineTo(cx + 66, 685);
        c.closePath();
        c.stroke();

        // Tower windows
        c.lineWidth = 2;
        c.strokeRect(cx - 14, 410, 28, 48);
        c.strokeRect(cx - 14, 510, 28, 48);

        // Shattered tilted golden crown leaping off the top
        c.save();
        c.translate(cx - 24, 278);
        c.rotate(-0.34);
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(-42, 24);
        c.lineTo(-48, -14);
        c.lineTo(-18, 6);
        c.lineTo(0, -24);
        c.lineTo(18, 6);
        c.lineTo(48, -14);
        c.lineTo(42, 24);
        c.closePath();
        c.stroke();
        c.restore();

        // Dramatic jagged lightning bolt striking from upper right
        c.lineWidth = 5;
        c.beginPath();
        c.moveTo(CARD_W - 76, 155);
        c.lineTo(cx + 55, 248);
        c.lineTo(cx + 88, 266);
        c.lineTo(cx + 12, 344);
        c.lineTo(cx + 44, 362);
        c.lineTo(cx - 32, 438);
        c.stroke();

        // Exploding crystalline diamond shards
        const shards = [
          [cx - 110, 350, 14],
          [cx + 112, 385, 16],
          [cx - 125, 480, 11],
          [cx + 122, 505, 13],
          [cx - 88, 255, 10],
        ];
        shards.forEach(([sx, sy, sr]) => {
          drawStar(c, sx, sy, 4, sr, sr * 0.42);
          c.fill();
        });
        c.restore();
      });
      break;
    }

    case 'star': {
      const glow = ctx.createRadialGradient(cx, 330, 14, cx, 330, 210);
      glow.addColorStop(0, 'rgba(180, 246, 255, 0.85)');
      glow.addColorStop(0.48, 'rgba(110, 185, 255, 0.3)');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, 330, 210, 0, Math.PI * 2);
      ctx.fill();

      paintBoth((c, isFoil) => {
        c.save();
        c.strokeStyle = isFoil ? '#ffffff' : goldGrad;
        c.fillStyle = isFoil ? '#ffffff' : goldGrad;

        // Grand central eight-pointed North Star
        drawStar(c, cx, 335, 8, 120, 26);
        c.fill();
        drawStar(c, cx, 335, 8, 148, 52);
        c.lineWidth = 2;
        c.stroke();

        // Seven companion stars arching above
        const seven = [
          [-132, 232, 24],
          [-78, 182, 20],
          [0, 166, 22],
          [78, 182, 20],
          [132, 232, 24],
          [-118, 430, 18],
          [118, 430, 18],
        ];
        seven.forEach(([dx, y, r]) => {
          drawStar(c, cx + dx, y, 8, r, r * 0.3);
          c.fill();
        });

        // Radiant starlight streams pouring into tranquil concentric ripples
        for (let i = -2; i <= 2; i++) {
          c.lineWidth = 1.8;
          c.beginPath();
          c.moveTo(cx + i * 16, 462);
          c.quadraticCurveTo(cx + i * 32, 540, cx + i * 48, 608);
          c.stroke();
        }
        for (let r = 1; r <= 4; r++) {
          c.lineWidth = 2;
          c.beginPath();
          c.ellipse(cx, 622, r * 42, r * 12, 0, 0, Math.PI * 2);
          c.stroke();
        }
        c.restore();
      });
      break;
    }

    case 'moon': {
      const glow = ctx.createRadialGradient(cx, 295, 22, cx, 295, 200);
      glow.addColorStop(0, 'rgba(218, 224, 255, 0.85)');
      glow.addColorStop(0.5, 'rgba(130, 142, 255, 0.3)');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, 295, 200, 0, Math.PI * 2);
      ctx.fill();

      paintBoth((c, isFoil) => {
        c.save();
        c.strokeStyle = isFoil ? '#ffffff' : goldGrad;
        c.fillStyle = isFoil ? '#ffffff' : goldGrad;

        // Luminous full moon with inner crescent
        c.lineWidth = 3.5;
        c.beginPath();
        c.arc(cx, 295, 92, 0, Math.PI * 2);
        c.stroke();
        drawCrescent(c, cx, 295, 76, 0.45, -0.2);

        // Radiating lunar halo rays
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2;
          c.lineWidth = i % 2 === 0 ? 2.2 : 1.2;
          c.beginPath();
          c.moveTo(cx + Math.cos(a) * 102, 295 + Math.sin(a) * 102);
          c.lineTo(cx + Math.cos(a) * (i % 2 === 0 ? 136 : 120), 295 + Math.sin(a) * (i % 2 === 0 ? 136 : 120));
          c.stroke();
        }

        // Twin sentinel towers framing the winding tide path
        c.lineWidth = 2.6;
        c.strokeRect(86, 470, 56, 210);
        c.strokeRect(CARD_W - 142, 470, 56, 210);

        // Winding starlight path reflected in tide
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(cx, 445);
        c.bezierCurveTo(cx - 65, 515, cx + 65, 585, cx, 685);
        c.stroke();

        // Moonlit ocean ripples
        for (let i = 0; i < 4; i++) {
          c.lineWidth = 1.8;
          c.beginPath();
          c.moveTo(160, 578 + i * 26);
          c.lineTo(CARD_W - 160, 578 + i * 26);
          c.stroke();
        }
        c.restore();
      });
      break;
    }

    case 'sun': {
      const glow = ctx.createRadialGradient(cx, 372, 24, cx, 372, 215);
      glow.addColorStop(0, 'rgba(255, 246, 195, 0.98)');
      glow.addColorStop(0.45, 'rgba(255, 190, 72, 0.5)');
      glow.addColorStop(1, 'rgba(255, 130, 45, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, 372, 215, 0, Math.PI * 2);
      ctx.fill();

      paintBoth((c, isFoil) => {
        c.save();
        c.strokeStyle = isFoil ? '#ffffff' : goldGrad;
        c.fillStyle = isFoil ? '#ffffff' : goldGrad;

        // 16 alternating straight & wavy solar rays
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2;
          c.save();
          c.translate(cx, 372);
          c.rotate(a);
          if (i % 2 === 0) {
            c.beginPath();
            c.moveTo(-12, -92);
            c.lineTo(0, -184);
            c.lineTo(12, -92);
            c.closePath();
            c.fill();
          } else {
            c.lineWidth = 3;
            c.beginPath();
            c.moveTo(0, -94);
            c.bezierCurveTo(16, -122, -16, -148, 0, -172);
            c.stroke();
          }
          c.restore();
        }

        // Sculpted golden solar disc
        c.lineWidth = 4;
        c.beginPath();
        c.arc(cx, 372, 82, 0, Math.PI * 2);
        c.stroke();
        c.lineWidth = 2;
        c.beginPath();
        c.arc(cx, 372, 62, 0, Math.PI * 2);
        c.stroke();
        drawStar(c, cx, 372, 8, 44, 18);
        c.fill();

        // Three blooming sunflowers along lower terrace
        [-95, 0, 95].forEach((dx, idx) => {
          const fy = idx === 1 ? 610 : 626;
          c.lineWidth = 2.2;
          c.beginPath();
          c.moveTo(cx + dx, fy + 24);
          c.lineTo(cx + dx, 692);
          c.stroke();
          drawStar(c, cx + dx, fy, 12, 28, 15);
          c.stroke();
          c.beginPath();
          c.arc(cx + dx, fy, 10, 0, Math.PI * 2);
          c.fill();
        });
        c.restore();
      });
      break;
    }

    case 'world':
    default: {
      const glow = ctx.createRadialGradient(cx, 415, 20, cx, 415, 215);
      glow.addColorStop(0, 'rgba(255, 232, 165, 0.72)');
      glow.addColorStop(0.5, 'rgba(130, 126, 255, 0.3)');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, 415, 215, 0, Math.PI * 2);
      ctx.fill();

      paintBoth((c, isFoil) => {
        c.save();
        c.strokeStyle = isFoil ? '#ffffff' : goldGrad;
        c.fillStyle = isFoil ? '#ffffff' : goldGrad;

        // Grand cosmic oval laurel wreath
        c.lineWidth = 3.2;
        c.beginPath();
        c.ellipse(cx, 420, 126, 178, 0, 0, Math.PI * 2);
        c.stroke();
        c.lineWidth = 1.6;
        c.beginPath();
        c.ellipse(cx, 420, 106, 158, 0, 0, Math.PI * 2);
        c.stroke();

        // Laurel leaves around wreath
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * Math.PI * 2;
          const lx = cx + Math.cos(a) * 116;
          const ly = 420 + Math.sin(a) * 168;
          c.save();
          c.translate(lx, ly);
          c.rotate(a + Math.PI / 2);
          c.beginPath();
          c.ellipse(0, 0, 14, 6, 0.4, 0, Math.PI * 2);
          c.fill();
          c.restore();
        }

        // Inner cosmic astrolabe portal
        c.lineWidth = 2.2;
        c.beginPath();
        c.arc(cx, 420, 68, 0, Math.PI * 2);
        c.stroke();
        c.beginPath();
        c.ellipse(cx, 420, 68, 24, 0.55, 0, Math.PI * 2);
        c.stroke();
        c.beginPath();
        c.ellipse(cx, 420, 68, 24, -0.55, 0, Math.PI * 2);
        c.stroke();
        drawStar(c, cx, 420, 8, 36, 12);
        c.fill();

        // Four corner astral guardians (fixed zodiac emblems)
        const emblems = [
          [104, 215, '♌'],
          [CARD_W - 104, 215, '♏'],
          [104, 635, '♉'],
          [CARD_W - 104, 635, '♒'],
        ];
        c.font = '600 34px "Segoe UI Symbol", serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        emblems.forEach(([ex, ey, ch]) => {
          c.fillText(ch, ex, ey);
        });
        c.restore();
      });
      break;
    }
  }
}

export function createTarotFrontTextures(card, idx = 0) {
  const canvas = document.createElement('canvas');
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext('2d');

  // Matching gold-foil emissive mask so embossed motifs catch light
  const foilCanvas = document.createElement('canvas');
  foilCanvas.width = CARD_W;
  foilCanvas.height = CARD_H;
  const foilCtx = foilCanvas.getContext('2d');
  foilCtx.fillStyle = '#000000';
  foilCtx.fillRect(0, 0, CARD_W, CARD_H);

  // Rich atmospheric background gradient
  const bgGrad = ctx.createLinearGradient(0, 0, 0, CARD_H);
  bgGrad.addColorStop(0, '#090714');
  bgGrad.addColorStop(0.18, card.bgTop);
  bgGrad.addColorStop(0.75, card.bgBottom);
  bgGrad.addColorStop(1, '#0c0818');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  // Fine radial vignette
  const vig = ctx.createRadialGradient(CARD_W / 2, CARD_H * 0.46, 120, CARD_W / 2, CARD_H * 0.5, 520);
  vig.addColorStop(0, 'rgba(255, 255, 255, 0.05)');
  vig.addColorStop(1, 'rgba(4, 2, 10, 0.65)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  scatterBackgroundStars(ctx, idx + 7, 52, CARD_W, CARD_H, card.primaryColor);

  // Metallic gold gradient
  const goldGrad = ctx.createLinearGradient(0, 40, CARD_W, CARD_H - 40);
  goldGrad.addColorStop(0, '#fff0c2');
  goldGrad.addColorStop(0.28, '#e8be66');
  goldGrad.addColorStop(0.55, '#fff4cf');
  goldGrad.addColorStop(0.82, '#c89742');
  goldGrad.addColorStop(1, '#fae09e');

  // Bespoke central artwork
  drawArcanaIllustration(ctx, card, goldGrad, foilCtx);

  // Ornate gilded borders
  drawCornerFiligree(ctx, CARD_W, CARD_H, goldGrad);
  drawCornerFiligree(foilCtx, CARD_W, CARD_H, '#d9b56a');

  // Top Roman numeral medallion
  ctx.save();
  ctx.fillStyle = '#0c081c';
  ctx.strokeStyle = goldGrad;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(CARD_W / 2, 74, 56, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fff0c4';
  ctx.font = '700 30px "Cinzel", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(card.roman, CARD_W / 2, 76);

  foilCtx.fillStyle = '#ffffff';
  foilCtx.font = '700 30px "Cinzel", Georgia, serif';
  foilCtx.textAlign = 'center';
  foilCtx.textBaseline = 'middle';
  foilCtx.fillText(card.roman, CARD_W / 2, 76);
  ctx.restore();

  // Bottom nameplate plaque
  ctx.save();
  const plaqueY = 736;
  ctx.fillStyle = 'rgba(10, 7, 22, 0.88)';
  ctx.strokeStyle = goldGrad;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(58, plaqueY, CARD_W - 116, 98, 10);
  ctx.fill();
  ctx.stroke();

  // Chinese title
  ctx.fillStyle = '#fff2ce';
  ctx.font = '700 38px "Noto Serif SC", "Songti SC", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(card.nameZh, CARD_W / 2, plaqueY + 38);

  // English subtitle
  ctx.fillStyle = card.primaryColor;
  ctx.font = '600 15.5px "Cinzel", Georgia, serif';
  ctx.letterSpacing = '2px';
  ctx.fillText(card.nameEn, CARD_W / 2, plaqueY + 75);

  foilCtx.fillStyle = '#e8c474';
  foilCtx.font = '700 38px "Noto Serif SC", "Songti SC", serif';
  foilCtx.textAlign = 'center';
  foilCtx.textBaseline = 'middle';
  foilCtx.fillText(card.nameZh, CARD_W / 2, plaqueY + 38);
  ctx.restore();

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const foilMap = new THREE.CanvasTexture(foilCanvas);
  foilMap.colorSpace = THREE.SRGBColorSpace;
  foilMap.anisotropy = 2;

  return { map, foilMap, canvas };
}

export function createTarotBackTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext('2d');

  // Deep cosmic velvet indigo-obsidian back
  const bg = ctx.createRadialGradient(CARD_W / 2, CARD_H / 2, 30, CARD_W / 2, CARD_H / 2, 520);
  bg.addColorStop(0, '#1d1545');
  bg.addColorStop(0.5, '#0e0a26');
  bg.addColorStop(1, '#060412');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  scatterBackgroundStars(ctx, 99, 75, CARD_W, CARD_H, '#f5d487');

  const gold = ctx.createLinearGradient(0, 0, CARD_W, CARD_H);
  gold.addColorStop(0, '#ffe8ae');
  gold.addColorStop(0.5, '#d7a64c');
  gold.addColorStop(1, '#fff0c4');

  // Symmetrical double borders
  ctx.strokeStyle = gold;
  ctx.lineWidth = 3.5;
  ctx.strokeRect(24, 24, CARD_W - 48, CARD_H - 48);
  ctx.lineWidth = 1.6;
  ctx.strokeRect(38, 38, CARD_W - 76, CARD_H - 76);

  // Corner crescents & diamond accents
  const cx = CARD_W / 2;
  const cy = CARD_H / 2;

  ctx.save();
  ctx.strokeStyle = gold;
  ctx.fillStyle = gold;

  // Vertical cosmic axis
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx, 62);
  ctx.lineTo(cx, CARD_H - 62);
  ctx.moveTo(64, cy);
  ctx.lineTo(CARD_W - 64, cy);
  ctx.stroke();

  // Upper & lower symmetrical moon-phase triads
  [170, CARD_H - 170].forEach((my, idx) => {
    const flip = idx === 0 ? 1 : -1;
    drawCrescent(ctx, cx, my, 36, 0.42, flip > 0 ? Math.PI / 2 : -Math.PI / 2);
    drawStar(ctx, cx - 78, my, 4, 14, 5);
    ctx.fill();
    drawStar(ctx, cx + 78, my, 4, 14, 5);
    ctx.fill();

    // Diamond trellis connecting to center
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx, my + flip * 55);
    ctx.lineTo(cx + 108, cy);
    ctx.lineTo(cx, CARD_H - (my + flip * 55));
    ctx.lineTo(cx - 108, cy);
    ctx.closePath();
    ctx.stroke();
  });

  // Grand central celestial mandala / astrolabe
  [158, 140, 102, 58].forEach((r, idx) => {
    ctx.lineWidth = idx === 0 ? 3 : 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  // 16 sunburst rays inside mandala
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    ctx.lineWidth = i % 2 === 0 ? 2.2 : 1.1;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 58, cy + Math.sin(a) * 58);
    ctx.lineTo(cx + Math.cos(a) * 140, cy + Math.sin(a) * 140);
    ctx.stroke();
  }

  // Central gleaming 8-point star
  drawStar(ctx, cx, cy, 8, 52, 16);
  ctx.fill();

  // Four corner diamond rosettes
  [
    [66, 66],
    [CARD_W - 66, 66],
    [66, CARD_H - 66],
    [CARD_W - 66, CARD_H - 66],
  ].forEach(([x, y]) => {
    drawStar(ctx, x, y, 4, 18, 6);
    ctx.fill();
  });

  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
