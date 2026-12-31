const INK = "#110d0e";
export function hashStr(str) {
  let h = 2166136261;
  const s = String(str || "gangster");
  for (let i = 0; i < s.length; i++) {h ^= s.charCodeAt(i); h = Math.imul(h, 16777619);}
  return h >>> 0;
}
function clampByte(n) {return Math.max(0, Math.min(255, Math.round(n)));}
function hexToRgb(hex) {
  const clean = String(hex || "#6e4730").replace("#", "").padEnd(6, "0").slice(0, 6);
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function rgbToHex(r, g, b) {return `#${((1 << 24) | (clampByte(r) << 16) | (clampByte(g) << 8) | clampByte(b)).toString(16).slice(1)}`;}
export function shadeHex(hex, factor) {const [r, g, b] = hexToRgb(hex); return rgbToHex(r * factor, g * factor, b * factor);}
export function mixHex(a, b, t) {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  return rgbToHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}
export const BACKDROPS = [
  { bg: "#d99b26", grad: "#b07614", grit: "rgba(32,18,6,0.15)", card: "#e8a838" },     // Hero Golden Ochre (Base Unit Male / Astral Gold)
  { bg: "#e6dec8", grad: "#c7bca0", grit: "rgba(35,28,18,0.12)", card: "#efe8d5" },    // Vintage Paper Cream (Base Unit Female)
  { bg: "#68b694", grad: "#489272", grit: "rgba(14,32,24,0.14)", card: "#7bc6a5" },    // Astral Mint Jade (Reference 1 Mint Panel)
  { bg: "#e07a72", grad: "#bc564e", grit: "rgba(36,12,12,0.15)", card: "#eb8b84" },    // Astral Coral Salmon (Reference 1 Pink/Coral Panel)
  { bg: "#293242", grad: "#151a24", grit: "rgba(255,220,160,0.08)", card: "#344054" }, // Midnight Noir Slate
  { bg: "#7c2229", grad: "#481116", grit: "rgba(18,6,8,0.16)", card: "#992b34" },      // Blood Syndicate Crimson
];
const TONE_TO_BACKDROP = {gold: 0, cream: 1, emerald: 2, velvet: 3, noir: 4, crimson: 5,};
function drawInkPath(ctx, drawFn, fill, strokeWidth = 3.4, stroke = INK) {
  ctx.beginPath();
  drawFn();
  if (fill) {ctx.fillStyle = fill; ctx.fill();}
  if (strokeWidth > 0 && stroke) {
    ctx.lineWidth = strokeWidth;
    ctx.strokeStyle = stroke;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.stroke();
  }
}
function drawHalftoneDots(ctx, x0, y0, w, h, dotColor = INK, spacing = 4.2, radius = 1.25) {
  ctx.save();
  ctx.fillStyle = dotColor;
  let row = 0;
  for (let y = y0; y <= y0 + h; y += spacing) {
    const offset = (row % 2) * (spacing * 0.5);
    for (let x = x0 + offset; x <= x0 + w; x += spacing) {
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    row++;
  }
  ctx.restore();
}
export function drawBackdrop(ctx, w, h, seed, vLook = {}) {
  const toneIdx = vLook.backdropTone && TONE_TO_BACKDROP[vLook.backdropTone] !== undefined ? TONE_TO_BACKDROP[vLook.backdropTone] : vLook.female ? 1 : seed % BACKDROPS.length;
  const pal = BACKDROPS[toneIdx];
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, pal.bg);
  grad.addColorStop(1, pal.grad);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  if (vLook.heatAlert) {
    const sirenLeft = ctx.createRadialGradient(28, 44, 6, 28, 44, 130);
    sirenLeft.addColorStop(0, "rgba(56,152,232,0.42)");
    sirenLeft.addColorStop(1, "rgba(56,152,232,0)");
    ctx.fillStyle = sirenLeft;
    ctx.fillRect(0, 0, w, h);
    const sirenRight = ctx.createRadialGradient(w - 24, 52, 6, w - 24, 52, 130);
    sirenRight.addColorStop(0, "rgba(239,68,68,0.38)");
    sirenRight.addColorStop(1, "rgba(239,68,68,0)");
    ctx.fillStyle = sirenRight;
    ctx.fillRect(0, 0, w, h);
  } else if (vLook.rivalryWar) {
    const warGlow = ctx.createRadialGradient(w * 0.72, h * 0.25, 10, w * 0.72, h * 0.25, 150);
    warGlow.addColorStop(0, "rgba(245,158,11,0.34)");
    warGlow.addColorStop(0.55, "rgba(220,38,38,0.22)");
    warGlow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = warGlow;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.save();
  ctx.strokeStyle = pal.grit;
  ctx.lineWidth = 1.4;
  for (let i = -h; i < w + h; i += 9) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i - 36, 44);
    ctx.stroke();
  }
  let s = (seed ^ 0x9e3779b9) >>> 0;
  ctx.fillStyle = pal.grit;
  for (let i = 0; i < 120; i++) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const gx = s % w;
    s = (s * 1664525 + 1013904223) >>> 0;
    const gy = s % h;
    ctx.fillRect(gx, gy, 1.8, 1.8);
  }
  if (seed % 3 === 0) {
    const sx = 32;
    const sy = 76;
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.beginPath();
    ctx.moveTo(sx, sy - 7);
    ctx.quadraticCurveTo(sx, sy, sx + 7, sy);
    ctx.quadraticCurveTo(sx, sy, sx, sy + 7);
    ctx.quadraticCurveTo(sx, sy, sx - 7, sy);
    ctx.quadraticCurveTo(sx, sy, sx, sy - 7);
    ctx.fill();
  }
  ctx.restore();
}
export function drawBackHair(ctx, hairStyle, hairCol, hairDark, female, hatM) {
  const hasHat = Boolean(hatM);
  if (hairStyle === "dreads" || (female && hairStyle === "braids") || hatM === "bucket") {
    const locs = [{ x: 78, y: 118, dx: -16, len: 88 }, { x: 90, y: 120, dx: -11, len: 94 }, { x: 170, y: 118, dx: 14, len: 90 }, { x: 182, y: 122, dx: 19, len: 82 },];
    locs.forEach((loc, i) => {
      drawInkPath(
        ctx,
        () => {
          ctx.moveTo(loc.x - 6, loc.y);
          ctx.quadraticCurveTo(loc.x + loc.dx * 0.5 - 5, loc.y + loc.len * 0.5, loc.x + loc.dx - 4, loc.y + loc.len);
          ctx.lineTo(loc.x + loc.dx + 5, loc.y + loc.len);
          ctx.quadraticCurveTo(loc.x + loc.dx * 0.5 + 6, loc.y + loc.len * 0.5, loc.x + 6, loc.y);
          ctx.closePath();
        },
        i % 2 === 0 ? hairCol : hairDark,
        2.8
      );
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      for (let t = 0.22; t <= 0.82; t += 0.18) {
        const bx = loc.x + loc.dx * t;
        const by = loc.y + loc.len * t;
        ctx.beginPath();
        ctx.moveTo(bx - 4, by - 2);
        ctx.lineTo(bx + 4, by + 2);
        ctx.stroke();
      }
      if (female || i % 2 === 1) {
        const cx = loc.x + loc.dx * 0.72;
        const cy = loc.y + loc.len * 0.72;
        drawInkPath(ctx, () => {ctx.rect(cx - 5, cy - 3.5, 10, 7);}, "#eab308", 2.0);
      }
    });
  } else if (hairStyle === "long" || (female && hasHat)) {
    drawInkPath(
      ctx,
      () => {
        ctx.moveTo(76, 106);
        ctx.quadraticCurveTo(64, 152, 74, 198);
        ctx.lineTo(106, 192);
        ctx.lineTo(166, 192);
        ctx.lineTo(186, 196);
        ctx.quadraticCurveTo(196, 150, 180, 104);
        ctx.closePath();
      },
      hairDark,
      3.2
    );
  } else if (hairStyle === "afro" && !hasHat && !female) {
    drawInkPath(
      ctx,
      () => {
        ctx.arc(128, 102, 66, Math.PI * 0.82, Math.PI * 2.18);
        ctx.quadraticCurveTo(186, 146, 166, 144);
        ctx.lineTo(90, 144);
        ctx.quadraticCurveTo(70, 146, 68, 118);
        ctx.closePath();
      },
      hairCol,
      3.6
    );
  }
}
export function drawOuterwear(ctx, vLook, female, seed) {
  const topCol = vLook.top || (female ? "#262533" : "#1c191b");
  const topDark = shadeHex(topCol, 0.62);
  const topLight = mixHex(topCol, "#ffffff", 0.16);
  const underCol = vLook.under || "#141215";
  const variantIdx = seed % 10;
  const isTacticalVest = Boolean(vLook.armor || variantIdx === 9);
  const isHoodie = Boolean(vLook.hood || variantIdx === 2);
  const isOvercoat = Boolean(!isHoodie && vLook.jacket && (variantIdx === 3 || variantIdx === 7));
  const isBomber = Boolean(!isHoodie && !isOvercoat && variantIdx === 6);
  const isPuffer = Boolean(!isHoodie && !isOvercoat && variantIdx === 5);
  const isBiker = Boolean(!isHoodie && !isOvercoat && vLook.jacket && !female);
  const isPoppedCollar = Boolean(!isHoodie && !isOvercoat && ((female && (vLook.jacket || variantIdx % 2 === 0)) || (!female && variantIdx === 4)));
  const shL = female ? 56 : 40;
  const shR = female ? 204 : 218;
  const shY = female ? 204 : 196;
  drawInkPath(
    ctx,
    () => {
      ctx.moveTo(shL - 10, 260);
      ctx.quadraticCurveTo(shL, shY + 6, shL + 30, shY - 6);
      ctx.lineTo(106, 182);
      ctx.lineTo(154, 182);
      ctx.lineTo(shR - 30, shY - 6);
      ctx.quadraticCurveTo(shR, shY + 6, shR + 10, 260);
      ctx.closePath();
    },
    isOvercoat ? mixHex(topCol, "#7c5836", 0.5) : isBomber ? mixHex(topCol, "#7f1d1d", 0.55) : isPuffer ? mixHex(topCol, "#c2410c", 0.6) : topCol,
    3.8
  );
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(shL - 10, 260);
  ctx.quadraticCurveTo(shL, shY + 6, shL + 30, shY - 6);
  ctx.lineTo(116, 190);
  ctx.lineTo(102, 260);
  ctx.closePath();
  ctx.fillStyle = isOvercoat ? "#4d341c" : topDark;
  ctx.fill();
  ctx.restore();
  if (isOvercoat) {
    drawInkPath(
      ctx,
      () => {
        ctx.moveTo(108, 184);
        ctx.lineTo(132, 248);
        ctx.lineTo(154, 184);
        ctx.closePath();
      },
      "#e7e2d5",
      2.6
    );
    drawInkPath(
      ctx,
      () => {
        ctx.moveTo(126, 198);
        ctx.lineTo(137, 198);
        ctx.lineTo(140, 256);
        ctx.lineTo(123, 256);
        ctx.closePath();
      },
      "#991b1b",
      2.4
    );
    drawInkPath(
      ctx,
      () => {
        ctx.moveTo(104, 182);
        ctx.lineTo(82, 212);
        ctx.lineTo(102, 218);
        ctx.lineTo(94, 258);
        ctx.lineTo(126, 258);
        ctx.closePath();
      },
      mixHex(topCol, "#a6794c", 0.45),
      3.2
    );
    drawInkPath(
      ctx,
      () => {
        ctx.moveTo(156, 182);
        ctx.lineTo(178, 212);
        ctx.lineTo(158, 218);
        ctx.lineTo(166, 258);
        ctx.lineTo(136, 258);
        ctx.closePath();
      },
      mixHex(topCol, "#8c6239", 0.55),
      3.2
    );
  } else if (isBomber) {
    drawInkPath(
      ctx,
      () => {
        ctx.moveTo(shL - 10, 260);
        ctx.quadraticCurveTo(shL, shY + 6, shL + 26, shY - 2);
        ctx.lineTo(84, 260);
        ctx.closePath();
      },
      "#d6b88e",
      3.2
    );
    drawInkPath(
      ctx,
      () => {
        ctx.moveTo(shR + 10, 260);
        ctx.quadraticCurveTo(shR, shY + 6, shR - 26, shY - 2);
        ctx.lineTo(176, 260);
        ctx.closePath();
      },
      "#c2a276",
      3.2
    );
    drawInkPath(ctx, () => {ctx.rect(146, 224, 20, 18);}, "#eab308", 2.2);
  } else if (isPuffer) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    [214, 234, 250].forEach((qy) => {
      ctx.beginPath();
      ctx.moveTo(76, qy);
      ctx.lineTo(182, qy);
      ctx.stroke();
    });
  } else if (isBiker) {
    drawInkPath(
      ctx,
      () => {
        ctx.moveTo(108, 186);
        ctx.lineTo(134, 258);
        ctx.lineTo(154, 186);
        ctx.closePath();
      },
      underCol,
      2.6
    );
    drawInkPath(
      ctx,
      () => {
        ctx.moveTo(104, 182);
        ctx.lineTo(78, 210);
        ctx.lineTo(98, 224);
        ctx.lineTo(126, 254);
        ctx.closePath();
      },
      topLight,
      3.2
    );
    drawInkPath(
      ctx,
      () => {
        ctx.moveTo(156, 182);
        ctx.lineTo(182, 210);
        ctx.lineTo(162, 224);
        ctx.lineTo(138, 254);
        ctx.closePath();
      },
      topDark,
      3.2
    );
    ctx.fillStyle = "#e4e4e7";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    [[90, 208], [170, 208]].forEach(([sx, sy]) => {
      ctx.beginPath();
      ctx.arc(sx, sy, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
  } else if (isHoodie) {
    drawInkPath(
      ctx,
      () => {
        ctx.moveTo(84, 194);
        ctx.quadraticCurveTo(96, 174, 114, 178);
        ctx.lineTo(148, 178);
        ctx.quadraticCurveTo(168, 174, 178, 194);
        ctx.quadraticCurveTo(154, 214, 130, 214);
        ctx.quadraticCurveTo(106, 214, 84, 194);
        ctx.closePath();
      },
      topDark,
      3.4
    );
    ctx.strokeStyle = "#e4e4e7";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(120, 210);
    ctx.lineTo(117, 248);
    ctx.moveTo(142, 210);
    ctx.lineTo(145, 246);
    ctx.stroke();
  } else if (isPoppedCollar) {
    drawInkPath(
      ctx,
      () => {
        ctx.moveTo(110, 184);
        ctx.lineTo(134, 244);
        ctx.lineTo(154, 184);
        ctx.closePath();
      },
      underCol,
      2.6
    );
    drawInkPath(
      ctx,
      () => {
        ctx.moveTo(78, 168);
        ctx.lineTo(110, 188);
        ctx.lineTo(128, 256);
        ctx.lineTo(94, 256);
        ctx.lineTo(84, 208);
        ctx.closePath();
      },
      topLight,
      3.4
    );
    drawInkPath(
      ctx,
      () => {
        ctx.moveTo(178, 168);
        ctx.lineTo(150, 188);
        ctx.lineTo(136, 256);
        ctx.lineTo(168, 256);
        ctx.lineTo(174, 208);
        ctx.closePath();
      },
      topCol,
      3.4
    );
  } else {
    drawInkPath(
      ctx,
      () => {
        ctx.moveTo(94, 170);
        ctx.lineTo(164, 170);
        ctx.lineTo(168, 206);
        ctx.quadraticCurveTo(130, 218, 90, 206);
        ctx.closePath();
      },
      "#151316",
      3.4
    );
    ctx.strokeStyle = seed % 3 === 0 ? "#e07a72" : "rgba(255,255,255,0.28)";
    ctx.lineWidth = 2.0;
    for (let rx = 104; rx <= 156; rx += 10) {
      ctx.beginPath();
      ctx.moveTo(rx, 174);
      ctx.lineTo(rx, 206);
      ctx.stroke();
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(130, 208);
    ctx.lineTo(130, 258);
    ctx.stroke();
  }
  if (isTacticalVest) {
    const vestCol = "#2e342f";
    drawInkPath(
      ctx,
      () => {
        ctx.moveTo(84, 192);
        ctx.lineTo(106, 190);
        ctx.lineTo(116, 214);
        ctx.lineTo(146, 214);
        ctx.lineTo(156, 190);
        ctx.lineTo(178, 192);
        ctx.lineTo(182, 258);
        ctx.lineTo(80, 258);
        ctx.closePath();
      },
      vestCol,
      3.2
    );
    [94, 118, 142].forEach((px) => {drawInkPath(ctx, () => {ctx.rect(px, 224, 20, 24);}, "#3d453f", 2.2);});
  }
  if (vLook.stripes) {
    ctx.fillStyle = vLook.stripeColor || "#eab308";
    ctx.fillRect(shL + 16, 232, shR - shL - 32, 8);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.strokeRect(shL + 16, 232, shR - shL - 32, 8);
  }
}
export function drawNeckAndAccessories(ctx, skin, skinDark, vLook, female, seed) {
  const neckW = female ? 20 : 25;
  drawInkPath(
    ctx,
    () => {
      ctx.moveTo(128 - neckW, 152);
      ctx.lineTo(128 - neckW - 3, 198);
      ctx.quadraticCurveTo(128, 210, 128 + neckW + 3, 198);
      ctx.lineTo(128 + neckW, 152);
      ctx.closePath();
    },
    skin,
    3.4
  );
  ctx.beginPath();
  ctx.moveTo(128 - neckW + 1, 154);
  ctx.lineTo(128 + neckW - 1, 154);
  ctx.lineTo(128 + neckW - 2, 178);
  ctx.quadraticCurveTo(128, 190, 128 - neckW + 2, 176);
  ctx.closePath();
  ctx.fillStyle = skinDark;
  ctx.fill();
  if (vLook.marks === "warpaint" || (vLook.marks === "scar" && seed % 2 === 0)) {
    ctx.save();
    ctx.strokeStyle = "rgba(18,16,22,0.78)";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(114, 184);
    ctx.quadraticCurveTo(128, 174, 144, 184);
    ctx.moveTo(120, 192);
    ctx.lineTo(130, 178);
    ctx.lineTo(140, 192);
    ctx.stroke();
    ctx.restore();
  }
  const hasBandanaNeck = Boolean(!vLook.chain && (vLook.hood || seed % 7 === 0) && !vLook.jacket);
  if (hasBandanaNeck) {
    const bCol = seed % 2 === 0 ? "#991b1b" : "#1c1e26";
    drawInkPath(
      ctx,
      () => {
        ctx.moveTo(98, 186);
        ctx.quadraticCurveTo(130, 198, 162, 186);
        ctx.lineTo(156, 214);
        ctx.lineTo(130, 236);
        ctx.lineTo(104, 214);
        ctx.closePath();
      },
      bCol,
      3.2
    );
    ctx.fillStyle = "rgba(255,255,255,0.48)";
    [[116, 202], [130, 212], [144, 202], [130, 222]].forEach(([px, py]) => {
      ctx.beginPath();
      ctx.arc(px, py, 2.0, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  if (vLook.chain || seed % 2 === 0) {
    const isGold = female || seed % 2 === 0;
    const chainFill = isGold ? "#facc15" : "#e2e8f0";
    const chainHi = isGold ? "#fef9c3" : "#ffffff";
    const drawChainStrand = (yDip, linkW) => {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(100, 194);
      ctx.quadraticCurveTo(130, yDip, 160, 194);
      ctx.lineWidth = linkW + 3.4;
      ctx.strokeStyle = INK;
      ctx.lineCap = "round";
      ctx.stroke();
      ctx.lineWidth = linkW;
      ctx.strokeStyle = chainFill;
      ctx.stroke();
      ctx.setLineDash([4, 5]);
      ctx.lineWidth = Math.max(1.6, linkW * 0.48);
      ctx.strokeStyle = chainHi;
      ctx.stroke();
      ctx.restore();
    };
    drawChainStrand(226, 4.6);
    drawChainStrand(242, 3.4);
    if (seed % 4 === 1) {drawInkPath(ctx, () => {ctx.rect(124, 236, 12, 16);}, "#cbd5e1", 2.2);}
  }
}
export function drawHeadAndFace(ctx, vLook, skin, skinDark, skinHi, hairCol, female, seed) {
  const face = vLook.face || "oval";
  const jawWide = face === "heavy_jaw" || face === "square" ? 7 : face === "narrow" ? -5 : 0;
  const chinY = female ? 172 : 178;
  drawInkPath(ctx, () => {ctx.ellipse(82, 126, 9.5, 15.5, -0.18, 0, Math.PI * 2);}, skinDark, 3.2);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(83, 126, 4.6, -0.8, 1.8);
  ctx.stroke();
  if (female) {
    if (seed % 2 === 0 || vLook.chain) {drawInkPath(ctx, () => { ctx.arc(79, 145, 11.0, 0, Math.PI * 2); }, null, 5.4, INK); drawInkPath(ctx, () => { ctx.arc(79, 145, 11.0, 0, Math.PI * 2); }, null, 2.8, "#facc15");} else {drawInkPath(ctx, () => { ctx.arc(82, 138, 3.8, 0, Math.PI * 2); }, "#facc15", 2.2);}
  } else {drawInkPath(ctx, () => { ctx.arc(82, 139, 3.8, 0, Math.PI * 2); }, "#facc15", 2.2);}
  drawInkPath(
    ctx,
    () => {
      ctx.moveTo(86, 108);
      ctx.quadraticCurveTo(86, 70, 132, 68);
      ctx.quadraticCurveTo(176, 70, 175, 112);
      ctx.lineTo(171 + jawWide * 0.35, 138);
      ctx.quadraticCurveTo(166 + jawWide * 0.45, 162, 140, chinY);
      ctx.quadraticCurveTo(124, chinY + 3, 103 - jawWide * 0.3, 162);
      ctx.lineTo(88 - jawWide * 0.25, 138);
      ctx.closePath();
    },
    skin,
    3.6
  );
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(88, 108);
  ctx.quadraticCurveTo(96, 136, 114, 148);
  ctx.quadraticCurveTo(126, 166, 142, chinY - 2);
  ctx.quadraticCurveTo(118, chinY + 2, 103 - jawWide * 0.3, 160);
  ctx.lineTo(88 - jawWide * 0.25, 138);
  ctx.closePath();
  ctx.fillStyle = skinDark;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(148, 104);
  ctx.lineTo(162, 112);
  ctx.lineTo(156, 136);
  ctx.lineTo(144, 128);
  ctx.closePath();
  ctx.fillStyle = skinHi;
  ctx.globalAlpha = 0.48;
  ctx.fill();
  ctx.restore();
  if (!female && (vLook.beard && vLook.beard !== "none" || seed % 2 === 0)) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(90, 132);
    ctx.quadraticCurveTo(116, 138, 168, 136);
    ctx.lineTo(164, 164);
    ctx.quadraticCurveTo(136, chinY + 2, 102, 162);
    ctx.closePath();
    ctx.clip();
    drawHalftoneDots(ctx, 88, 132, 84, 48, "rgba(17,13,14,0.42)", 3.8, 1.15);
    ctx.restore();
  }
  if (female && (vLook.marks === "warpaint" || seed % 3 === 0)) {
    ctx.save();
    ctx.fillStyle = "#db2777";
    ctx.globalAlpha = 0.68;
    ctx.beginPath();
    ctx.ellipse(115, 112, 13, 6, -0.08, Math.PI, Math.PI * 2);
    ctx.ellipse(154, 112, 12, 6, 0.08, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  const expr = vLook.expression || "neutral";
  const eyeScale = expr === "fierce" ? 0.84 : expr === "tense" ? 1.12 : 1.0;
  const pupilShiftX = expr === "tense" ? 2.6 : expr === "smirk" ? 2.0 : 1.5;
  const drawEye = (cx, cy, w, rawH, flip) => {
    const h = rawH * eyeScale;
    drawInkPath(
      ctx,
      () => {
        ctx.moveTo(cx - w, cy + 1);
        ctx.quadraticCurveTo(cx, cy - h, cx + w, cy);
        ctx.quadraticCurveTo(cx, cy + h * 0.85, cx - w, cy + 1);
        ctx.closePath();
      },
      "#f5f2eb",
      2.5
    );
    ctx.fillStyle = expr === "fierce" && vLook.rivalryWar ? "#2a0e0d" : "#1c120d";
    ctx.beginPath();
    ctx.arc(cx + pupilShiftX, cy, h * 0.56, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = vLook.heatAlert ? "#bae6fd" : "#ffffff";
    ctx.beginPath();
    ctx.arc(cx + pupilShiftX + 1.7, cy - 2.0, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = female ? 3.4 : 3.0;
    ctx.beginPath();
    ctx.moveTo(cx - w - (female && flip < 0 ? 4 : 1), cy);
    ctx.quadraticCurveTo(cx, cy - h - 1.5, cx + w + (female && flip > 0 ? 4 : 1), cy - (female ? 2 : 0));
    ctx.stroke();
  };
  drawEye(116, 118, 11, female ? 6.2 : 5.2, -1);
  drawEye(153, 118, 10, female ? 6.0 : 5.0, 1);
  const browThk = vLook.brows === "bushy" ? 5.8 : vLook.brows === "thin" || female ? 3.4 : 4.8;
  const hasBrowSlit = vLook.marks === "scar" || vLook.marks === "wrinkles" || seed % 4 === 0;
  const leftInnerDrop = expr === "fierce" ? 5 : expr === "tense" ? 2 : 0;
  const rightInnerDrop = expr === "fierce" ? 5 : expr === "tense" ? 3 : 0;
  const rightOuterLift = expr === "smirk" || expr === "triumphant" ? -4 : expr === "tense" ? -3 : 0;
  ctx.strokeStyle = INK;
  ctx.lineWidth = browThk;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(101, 107 - (expr === "fierce" ? 2 : 0));
  ctx.quadraticCurveTo(116, (female ? 100 : 103) + leftInnerDrop * 0.4, 129, 108 + leftInnerDrop);
  ctx.moveTo(143, 108 + rightInnerDrop);
  ctx.quadraticCurveTo(155, (female ? 100 : 103) + rightOuterLift * 0.5, 168, 106 + rightOuterLift);
  ctx.stroke();
  if (hasBrowSlit) {
    ctx.strokeStyle = skin;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(109, 100);
    ctx.lineTo(107, 110);
    ctx.stroke();
  }
  ctx.fillStyle = skinDark;
  ctx.beginPath();
  ctx.moveTo(136, 112);
  ctx.lineTo(129, 134);
  ctx.lineTo(139, 139);
  ctx.lineTo(141, 132);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(138, 112);
  ctx.lineTo(144, 133);
  ctx.quadraticCurveTo(140, 139, 131, 137);
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(132, 135, 2.6, 1.5, 0.2, 0, Math.PI * 2);
  ctx.ellipse(142, 135, 2.4, 1.4, -0.2, 0, Math.PI * 2);
  ctx.fill();
  if (!female || vLook.chain || seed % 3 === 0) {
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(137, 139, 4.0, 0.05, Math.PI - 0.05);
    ctx.stroke();
  }
  if (!female && vLook.beard && vLook.beard !== "none") {
    const bCol = hairCol;
    if (vLook.beard === "full") {
      drawInkPath(
        ctx,
        () => {
          ctx.moveTo(90, 132);
          ctx.quadraticCurveTo(96, 152, 114, 150);
          ctx.quadraticCurveTo(136, 146, 156, 148);
          ctx.lineTo(171, 132);
          ctx.quadraticCurveTo(172, 170, 140, 190);
          ctx.quadraticCurveTo(116, 192, 95, 170);
          ctx.closePath();
        },
        bCol,
        3.2
      );
    } else if (vLook.beard === "stubble") {
      ctx.save();
      ctx.strokeStyle = bCol;
      ctx.lineWidth = 6.8;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(91, 136);
      ctx.lineTo(104, 162);
      ctx.quadraticCurveTo(132, 180, 161, 158);
      ctx.lineTo(170, 136);
      ctx.stroke();
      ctx.restore();
      drawInkPath(
        ctx,
        () => {
          ctx.moveTo(118, 147);
          ctx.quadraticCurveTo(136, 142, 154, 147);
          ctx.lineTo(152, 150);
          ctx.quadraticCurveTo(136, 146, 120, 150);
          ctx.closePath();
        },
        bCol,
        1.8
      );
    } else if (vLook.beard === "goatee") {
      drawInkPath(
        ctx,
        () => {
          ctx.moveTo(120, 147);
          ctx.quadraticCurveTo(136, 142, 152, 147);
          ctx.lineTo(154, 182);
          ctx.lineTo(122, 182);
          ctx.closePath();
        },
        bCol,
        2.8
      );
    } else if (vLook.beard === "moustache") {
      drawInkPath(
        ctx,
        () => {
          ctx.moveTo(118, 148);
          ctx.quadraticCurveTo(136, 141, 155, 148);
          ctx.lineTo(152, 152);
          ctx.quadraticCurveTo(136, 147, 121, 152);
          ctx.closePath();
        },
        bCol,
        2.2
      );
    }
  }
  const lipCol = female ? mixHex(skinDark, "#881337", 0.52) : shadeHex(skin, 0.56);
  const showGoldTooth = Boolean((!female && vLook.marks === "scar") || expr === "fierce");
  if (showGoldTooth) {
    drawInkPath(
      ctx,
      () => {
        ctx.moveTo(120, 152);
        ctx.quadraticCurveTo(136, 148, 152, 152);
        ctx.quadraticCurveTo(136, expr === "fierce" ? 164 : 162, 120, 152);
        ctx.closePath();
      },
      "#f5f5f4",
      2.6
    );
    ctx.fillStyle = "#facc15";
    ctx.fillRect(137, 152, 5.5, 5.5);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.strokeRect(137, 152, 5.5, 5.5);
  } else {
    const rightSmileLift = expr === "smirk" || expr === "triumphant" ? -3.5 : expr === "tense" ? 2.0 : -1.5;
    drawInkPath(
      ctx,
      () => {
        ctx.moveTo(121, 153);
        ctx.quadraticCurveTo(131, 146, 136, 149);
        ctx.quadraticCurveTo(142, 146, 151, 153 + rightSmileLift);
        ctx.quadraticCurveTo(136, female ? 163 : 160, 121, 153);
        ctx.closePath();
      },
      lipCol,
      2.4
    );
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(122, 153);
    ctx.quadraticCurveTo(136, 155, 151, 153 + rightSmileLift);
    ctx.stroke();
    if (!female && seed % 7 === 3) {
      ctx.strokeStyle = "#fde68a";
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(148, 154);
      ctx.lineTo(164, 162);
      ctx.stroke();
    }
  }
  if (vLook.marks === "scar") {
    ctx.save();
    ctx.strokeStyle = "#5c1722";
    ctx.lineWidth = 3.0;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(146, 102);
    ctx.lineTo(157, 136);
    ctx.stroke();
    ctx.lineWidth = 1.6;
    [[148, 112, 154, 110], [150, 122, 156, 120]].forEach(([x1, y1, x2, y2]) => {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    });
    ctx.restore();
  } else if (vLook.marks === "mole") {
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(114, 142, 2.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (vLook.marks === "freckles") {
    ctx.fillStyle = shadeHex(skin, 0.52);
    [[111, 133], [118, 136], [114, 139], [154, 134], [160, 137]].forEach(([fx, fy]) => {
      ctx.beginPath();
      ctx.arc(fx, fy, 1.5, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (vLook.marks === "wrinkles") {
    ctx.strokeStyle = skinDark;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(116, 92);
    ctx.lineTo(150, 92);
    ctx.moveTo(120, 97);
    ctx.lineTo(146, 97);
    ctx.stroke();
  }
}
export function drawEyewear(ctx, glassesStyle, female, seed) {
  if (!glassesStyle || glassesStyle === "none") return;
  if (glassesStyle === "square") {
    const palette = ["#e14a56", "#f472b6", "#facc15", "#6ee7b7"];
    const frameCol = seed % 5 === 3 ? palette[2] : seed % 5 === 4 ? palette[3] : female && seed % 2 === 1 ? palette[1] : palette[0];
    drawInkPath(
      ctx,
      () => {
        ctx.moveTo(80, 113);
        ctx.lineTo(99, 112);
        ctx.lineTo(99, 119);
        ctx.lineTo(80, 120);
        ctx.closePath();
      },
      frameCol,
      2.6
    );
    const drawSqLens = (x, y, w, h) => {
      ctx.fillStyle = "rgba(18,22,32,0.34)";
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = "rgba(255,255,255,0.58)";
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(x + 5, y + h - 4);
      ctx.lineTo(x + 13, y + 4);
      ctx.stroke();
      ctx.lineWidth = 6.8;
      ctx.strokeStyle = INK;
      ctx.strokeRect(x, y, w, h);
      ctx.lineWidth = 3.8;
      ctx.strokeStyle = frameCol;
      ctx.strokeRect(x, y, w, h);
    };
    drawSqLens(98, 107, 31, 22);
    drawSqLens(141, 107, 29, 22);
    drawInkPath(ctx, () => {ctx.rect(129, 111, 12, 6);}, frameCol, 2.4);
  } else if (glassesStyle === "round") {
    if (female && seed % 2 === 0) {
      const frameCol = "#881337";
      const drawRound = (cx, cy, r) => {
        ctx.fillStyle = "rgba(190,24,93,0.42)";
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 5.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.lineWidth = 2.8;
        ctx.strokeStyle = frameCol;
        ctx.stroke();
      };
      drawRound(114, 118, 13.5);
      drawRound(154, 118, 13.0);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.moveTo(128, 116);
      ctx.lineTo(141, 116);
      ctx.stroke();
    } else {
      const drawAviator = (cx, cy, rx, ry) => {
        ctx.beginPath();
        ctx.moveTo(cx - rx, cy - ry * 0.55);
        ctx.quadraticCurveTo(cx, cy - ry * 0.85, cx + rx, cy - ry * 0.55);
        ctx.quadraticCurveTo(cx + rx * 1.05, cy + ry * 0.95, cx, cy + ry);
        ctx.quadraticCurveTo(cx - rx * 1.05, cy + ry * 0.95, cx - rx, cy - ry * 0.55);
        ctx.closePath();
        ctx.fillStyle = "rgba(36,24,12,0.74)";
        ctx.fill();
        ctx.lineWidth = 4.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = "#facc15";
        ctx.stroke();
      };
      drawAviator(115, 119, 15, 13);
      drawAviator(154, 119, 14, 13);
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(126, 110);
      ctx.lineTo(143, 110);
      ctx.moveTo(129, 115);
      ctx.lineTo(140, 115);
      ctx.stroke();
    }
  } else if (glassesStyle === "shades") {
    if (!female && seed % 5 === 2) {
      drawInkPath(
        ctx,
        () => {
          ctx.moveTo(82, 110);
          ctx.lineTo(174, 108);
          ctx.lineTo(172, 128);
          ctx.lineTo(96, 128);
          ctx.lineTo(82, 120);
          ctx.closePath();
        },
        "#334155",
        3.4
      );
      drawInkPath(ctx, () => {ctx.rect(98, 115, 72, 6);}, "#ef4444", 1.8);
    } else {
      const lensCol = female ? "rgba(157,23,77,0.8)" : "#12151e";
      drawInkPath(
        ctx,
        () => {
          ctx.moveTo(81, 112);
          ctx.lineTo(100, 108);
          ctx.lineTo(171, 108);
          ctx.lineTo(173, 118);
          ctx.quadraticCurveTo(168, 131, 152, 131);
          ctx.lineTo(142, 128);
          ctx.lineTo(136, 120);
          ctx.lineTo(130, 128);
          ctx.lineTo(116, 131);
          ctx.quadraticCurveTo(100, 131, 98, 117);
          ctx.lineTo(81, 118);
          ctx.closePath();
        },
        lensCol,
        3.6
      );
      ctx.strokeStyle = "rgba(255,255,255,0.52)";
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(106, 126);
      ctx.lineTo(118, 111);
      ctx.moveTo(148, 126);
      ctx.lineTo(160, 111);
      ctx.stroke();
    }
  }
}
export function drawFrontHairAndHeadwear(ctx, hairStyle, hairCol, hairDark, hairHi, hatC, hatM, female, seed) {
  if (hatC) {
    if (hatM === "beanie") {
      drawInkPath(
        ctx,
        () => {
          ctx.moveTo(82, 98);
          ctx.quadraticCurveTo(84, 48, 130, 44);
          ctx.quadraticCurveTo(178, 48, 178, 96);
          ctx.closePath();
        },
        hatC,
        3.4
      );
      drawInkPath(
        ctx,
        () => {
          ctx.moveTo(80, 92);
          ctx.quadraticCurveTo(130, 82, 180, 92);
          ctx.lineTo(178, 107);
          ctx.quadraticCurveTo(130, 98, 82, 107);
          ctx.closePath();
        },
        shadeHex(hatC, 0.78),
        3.2
      );
      return;
    }
    if (hatM === "kufi" || hatM === "cap") {
      drawInkPath(
        ctx,
        () => {
          ctx.moveTo(78, 96);
          ctx.quadraticCurveTo(82, 54, 138, 56);
          ctx.quadraticCurveTo(182, 60, 184, 92);
          ctx.quadraticCurveTo(134, 88, 78, 96);
          ctx.closePath();
        },
        hatC,
        3.4
      );
      drawInkPath(
        ctx,
        () => {
          ctx.moveTo(96, 92);
          ctx.quadraticCurveTo(146, 84, 192, 94);
          ctx.quadraticCurveTo(150, 102, 96, 92);
          ctx.closePath();
        },
        shadeHex(hatC, 0.7),
        3.0
      );
      return;
    }
    const brimCol = shadeHex(hatC, 0.78);
    const bandCol = "#991b1b";
    drawInkPath(
      ctx,
      () => {
        ctx.moveTo(54, 96);
        ctx.quadraticCurveTo(130, 76, 206, 94);
        ctx.quadraticCurveTo(192, 108, 130, 102);
        ctx.quadraticCurveTo(68, 108, 54, 96);
        ctx.closePath();
      },
      brimCol,
      3.4
    );
    drawInkPath(
      ctx,
      () => {
        ctx.moveTo(84, 90);
        ctx.lineTo(96, 48);
        ctx.quadraticCurveTo(130, 56, 162, 48);
        ctx.lineTo(174, 90);
        ctx.closePath();
      },
      hatC,
      3.4
    );
    drawInkPath(
      ctx,
      () => {
        ctx.moveTo(86, 80);
        ctx.quadraticCurveTo(130, 86, 172, 80);
        ctx.lineTo(174, 91);
        ctx.quadraticCurveTo(130, 96, 84, 91);
        ctx.closePath();
      },
      bandCol,
      2.4
    );
    return;
  }
  if (hairStyle === "bald") {
    ctx.strokeStyle = "rgba(255,255,255,0.34)";
    ctx.lineWidth = 3.0;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(140, 86, 18, Math.PI * 1.15, Math.PI * 1.55);
    ctx.stroke();
    return;
  }
  if (hairStyle === "afro" && (female || seed % 2 === 1)) {
    const bandCol = female ? "#a32837" : "#27272a";
    drawInkPath(
      ctx,
      () => {
        ctx.moveTo(80, 106);
        ctx.quadraticCurveTo(84, 54, 132, 54);
        ctx.quadraticCurveTo(178, 56, 178, 104);
        ctx.quadraticCurveTo(132, 86, 80, 106);
        ctx.closePath();
      },
      bandCol,
      3.4
    );
    drawInkPath(ctx, () => {ctx.ellipse(76, 102, 9, 7, -0.3, 0, Math.PI * 2);}, shadeHex(bandCol, 0.8), 2.8);
    ctx.fillStyle = "rgba(255,255,255,0.48)";
    [[110, 74], [134, 68], [156, 76], [124, 82]].forEach(([px, py]) => {
      ctx.beginPath();
      ctx.arc(px, py, 2.2, 0, Math.PI * 2);
      ctx.fill();
    });
    return;
  }
  if (female && hairStyle === "ponytail") {
    drawInkPath(ctx, () => { ctx.arc(92, 62, 23, 0, Math.PI * 2); }, hairCol, 3.4);
    drawInkPath(ctx, () => { ctx.arc(166, 62, 23, 0, Math.PI * 2); }, hairDark, 3.4);
    drawInkPath(
      ctx,
      () => {
        ctx.moveTo(82, 110);
        ctx.quadraticCurveTo(86, 66, 132, 66);
        ctx.quadraticCurveTo(176, 66, 176, 108);
        ctx.quadraticCurveTo(132, 88, 82, 110);
        ctx.closePath();
      },
      hairCol,
      3.2
    );
    ctx.strokeStyle = "#eab308";
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(84, 78);
    ctx.lineTo(106, 72);
    ctx.moveTo(154, 72);
    ctx.lineTo(174, 78);
    ctx.stroke();
    return;
  }
  if (hairStyle === "fade" || hairStyle === "spiky") {
    if (female || hairStyle === "spiky") {
      drawInkPath(
        ctx,
        () => {
          ctx.moveTo(82, 108);
          ctx.lineTo(78, 76);
          ctx.lineTo(96, 60);
          ctx.lineTo(108, 70);
          ctx.lineTo(126, 48);
          ctx.lineTo(142, 64);
          ctx.lineTo(160, 50);
          ctx.lineTo(174, 70);
          ctx.lineTo(178, 104);
          ctx.quadraticCurveTo(156, 88, 132, 92);
          ctx.quadraticCurveTo(104, 88, 82, 108);
          ctx.closePath();
        },
        hairCol,
        3.4
      );
    } else {
      const topY = 24;
      drawInkPath(
        ctx,
        () => {
          ctx.moveTo(82, 106);
          ctx.lineTo(70, topY + 6);
          ctx.quadraticCurveTo(126, topY - 4, 180, topY + 4);
          ctx.lineTo(175, 96);
          ctx.lineTo(102, 94);
          ctx.lineTo(94, 114);
          ctx.lineTo(84, 116);
          ctx.closePath();
        },
        hairCol,
        3.8
      );
      drawHalftoneDots(ctx, 83, 94, 18, 22, hairCol, 3.2, 1.1);
      ctx.fillStyle = hairHi;
      ctx.globalAlpha = 0.22;
      ctx.fillRect(148, topY + 8, 22, 74);
      ctx.globalAlpha = 1;
    }
    return;
  }
  if (hairStyle === "dreads" && !female) {drawInkPath(ctx, () => { ctx.arc(118, 48, 22, 0, Math.PI * 2); }, hairDark, 3.4);}
  drawInkPath(
    ctx,
    () => {
      ctx.moveTo(82, 112);
      ctx.quadraticCurveTo(84, 62, 132, 62);
      ctx.quadraticCurveTo(178, 64, 177, 106);
      ctx.quadraticCurveTo(154, 88, 132, 90);
      ctx.quadraticCurveTo(106, 88, 82, 112);
      ctx.closePath();
    },
    hairCol,
    3.4
  );
  ctx.strokeStyle = hairHi;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 2.0;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(92 + i * 18, 88 - i * 3);
    ctx.quadraticCurveTo(118 + i * 10, 68, 166, 78 + i * 4);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  if (hairStyle === "dreads" || hairStyle === "braids") {
    const fronts = [{ x: 96, y: 88, dx: -16, len: 64 }, { x: 168, y: 86, dx: 14, len: 62 },];
    fronts.forEach((f) => {
      drawInkPath(
        ctx,
        () => {
          ctx.moveTo(f.x - 5, f.y);
          ctx.quadraticCurveTo(f.x + f.dx * 0.6 - 5, f.y + f.len * 0.5, f.x + f.dx - 4, f.y + f.len);
          ctx.lineTo(f.x + f.dx + 4, f.y + f.len);
          ctx.quadraticCurveTo(f.x + f.dx * 0.6 + 5, f.y + f.len * 0.5, f.x + 5, f.y);
          ctx.closePath();
        },
        hairCol,
        2.6
      );
    });
  }
}
export function drawCharacter25DLayers(ctx, vLook = {}, seed = 0, { includeBackdrop = true, includeFrame = true } = {}) {
  const size = 256;
  const female = Boolean(vLook.female);
  const skin = vLook.skin || "#7a4b2f";
  const skinDark = shadeHex(skin, 0.72);
  const skinHi = mixHex(skin, "#ffedd5", 0.28);
  const hairCol = vLook.hair && String(vLook.hair).startsWith("#") ? vLook.hair : "#181416";
  const hairDark = shadeHex(hairCol, 0.65);
  const hairHi = mixHex(hairCol, "#ffffff", 0.28);
  const hairStyle = vLook.hairStyle || (vLook.bald ? "bald" : female ? "braids" : "fade");
  const glassesStyle = vLook.glasses && vLook.glasses !== "none" ? vLook.glasses : vLook.shades ? "shades" : "none";
  const hatC = vLook.hat ? (typeof vLook.hat === "object" ? vLook.hat.color : "#3b2c25") : null;
  const hatM = vLook.hat && typeof vLook.hat === "object" ? vLook.hat.model || "fedora" : hatC ? "fedora" : null;
  if (includeBackdrop) {drawBackdrop(ctx, size, size, seed, vLook);}
  drawBackHair(ctx, hairStyle, hairCol, hairDark, female, hatM);
  drawOuterwear(ctx, vLook, female, seed);
  drawNeckAndAccessories(ctx, skin, skinDark, vLook, female, seed);
  drawHeadAndFace(ctx, vLook, skin, skinDark, skinHi, hairCol, female, seed);
  drawEyewear(ctx, glassesStyle, female, seed);
  drawFrontHairAndHeadwear(ctx, hairStyle, hairCol, hairDark, hairHi, hatC, hatM, female, seed);
  if (includeFrame) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, size - 6, size - 6);
  }
}
const _layerCache = new Map();
export function renderCharacter25DSpriteLayers(vLook = {}, cacheKey = "") {
  if (typeof document === "undefined") return null;
  const key = `25d_${cacheKey || JSON.stringify(vLook)}`;
  if (_layerCache.has(key)) return _layerCache.get(key);
  try {
    const size = 256;
    const seed = hashStr(key);
    const female = Boolean(vLook.female);
    const skin = vLook.skin || "#7a4b2f";
    const skinDark = shadeHex(skin, 0.72);
    const skinHi = mixHex(skin, "#ffedd5", 0.28);
    const hairCol = vLook.hair && String(vLook.hair).startsWith("#") ? vLook.hair : "#181416";
    const hairDark = shadeHex(hairCol, 0.65);
    const hairHi = mixHex(hairCol, "#ffffff", 0.28);
    const hairStyle = vLook.hairStyle || (vLook.bald ? "bald" : female ? "braids" : "fade");
    const glassesStyle = vLook.glasses && vLook.glasses !== "none" ? vLook.glasses : vLook.shades ? "shades" : "none";
    const hatC = vLook.hat ? (typeof vLook.hat === "object" ? vLook.hat.color : "#3b2c25") : null;
    const hatM = vLook.hat && typeof vLook.hat === "object" ? vLook.hat.model || "fedora" : hatC ? "fedora" : null;
    const makeLayer = (fn) => {
      const c = getPortraitScratchCanvas(size);
      const cx = c.getContext("2d");
      if (cx) {cx.clearRect(0, 0, size, size); fn(cx);}
      return c.toDataURL("image/png");
    };
    const torsoUrl = makeLayer((ctx) => {
      drawBackHair(ctx, hairStyle, hairCol, hairDark, female, hatM);
      drawOuterwear(ctx, vLook, female, seed);
      drawNeckAndAccessories(ctx, skin, skinDark, vLook, female, seed);
    });
    const headUrl = makeLayer((ctx) => {drawHeadAndFace(ctx, vLook, skin, skinDark, skinHi, hairCol, female, seed); drawFrontHairAndHeadwear(ctx, hairStyle, hairCol, hairDark, hairHi, hatC, hatM, female, seed);});
    const glassesUrl = glassesStyle && glassesStyle !== "none" ? makeLayer((ctx) => {drawEyewear(ctx, glassesStyle, female, seed);}) : null;
    const fullBustUrl = makeLayer((ctx) => {drawCharacter25DLayers(ctx, vLook, seed, { includeBackdrop: false, includeFrame: false });});
    const out = { torsoUrl, headUrl, glassesUrl, fullBustUrl, seed };
    if (_layerCache.size >= 48) {_layerCache.delete(_layerCache.keys().next().value);}
    _layerCache.set(key, out);
    return out;
  } catch {return null;}
}
let _portraitScratchCanvas = null;
function getPortraitScratchCanvas(size) {
  if (!_portraitScratchCanvas) {_portraitScratchCanvas = document.createElement("canvas");}
  if (_portraitScratchCanvas.width !== size || _portraitScratchCanvas.height !== size) {_portraitScratchCanvas.width = size; _portraitScratchCanvas.height = size;}
  return _portraitScratchCanvas;
}
const _portraitCache = new Map();
export function renderIllustrativePortrait(vLook = {}, cacheKey = "") {
  if (typeof document === "undefined") return null;
  try {
    const key = cacheKey || JSON.stringify(vLook);
    if (_portraitCache.has(key)) {
      const hit = _portraitCache.get(key);
      _portraitCache.delete(key);
      _portraitCache.set(key, hit);
      return hit;
    }
    const size = 256;
    const canvas = getPortraitScratchCanvas(size);
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.clearRect(0, 0, size, size);
    const seed = hashStr(key);
    drawCharacter25DLayers(ctx, vLook, seed, { includeBackdrop: true, includeFrame: true });
    const dataUrl = canvas.toDataURL("image/png");
    if (_portraitCache.size >= 48) {_portraitCache.delete(_portraitCache.keys().next().value);}
    _portraitCache.set(key, dataUrl);
    return dataUrl;
  } catch {return null;}
}
