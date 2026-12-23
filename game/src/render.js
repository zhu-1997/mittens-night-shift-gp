import { W, H, TRACK, RACE, COLORS, ITEM_INFO, ITEM_TYPES, TAU } from './config.js';
import { pointOnTrack, trackHeading, getStandings } from './world.js';

export function render(ctx, world) {
  ctx.save();
  ctx.clearRect(0, 0, W, H);

  const shake = world.cameraShake > 0 ? (Math.random() - 0.5) * world.cameraShake * 8 : 0;
  ctx.translate(shake, shake * 0.6);

  drawBackground(ctx);
  drawParkingLot(ctx);
  drawTrack(ctx);
  drawStoreDecor(ctx);
  drawStartFinish(ctx);
  drawBoxes(ctx, world);
  drawHazards(ctx, world);
  drawKarts(ctx, world);
  drawParticles(ctx, world);
  drawHud(ctx, world);
  drawMessage(ctx, world);
  drawStateOverlay(ctx, world);

  ctx.restore();
}

function drawBackground(ctx) {
  // night sky / ceiling glow
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1b1436');
  g.addColorStop(1, '#120d24');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // soft store lights
  for (const [x, y, r, c] of [
    [220, 120, 180, 'rgba(255, 211, 111, 0.12)'],
    [640, 90, 220, 'rgba(255, 122, 182, 0.10)'],
    [1040, 140, 180, 'rgba(109, 231, 255, 0.10)'],
  ]) {
    const rg = ctx.createRadialGradient(x, y, 10, x, y, r);
    rg.addColorStop(0, c);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
}

function drawParkingLot(ctx) {
  // rainy parking lot outside the lower area
  ctx.fillStyle = '#2b3148';
  roundRect(ctx, 70, 430, 1140, 250, 28);
  ctx.fill();

  // wet sheen
  ctx.fillStyle = 'rgba(120, 180, 255, 0.08)';
  roundRect(ctx, 90, 450, 1100, 210, 22);
  ctx.fill();

  // parking lines
  ctx.strokeStyle = 'rgba(255, 244, 210, 0.55)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 9; i++) {
    const x = 170 + i * 110;
    ctx.beginPath();
    ctx.moveTo(x, 500);
    ctx.lineTo(x + 40, 620);
    ctx.stroke();
  }
  // puddles
  for (const [x, y, rx, ry] of [[260, 585, 70, 18], [860, 560, 90, 22], [1040, 620, 60, 14]]) {
    ctx.fillStyle = 'rgba(120, 200, 255, 0.16)';
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, -0.1, 0, TAU);
    ctx.fill();
  }
  // sign
  ctx.fillStyle = '#1d2540';
  ctx.fillRect(1010, 462, 150, 58);
  ctx.strokeStyle = '#6de7ff';
  ctx.lineWidth = 3;
  ctx.strokeRect(1010, 462, 150, 58);
  ctx.fillStyle = '#d9fbff';
  ctx.font = 'bold 18px Trebuchet MS, sans-serif';
  ctx.fillText('PARKING LOT', 1024, 488);
  ctx.fillStyle = '#9be9ff';
  ctx.font = '12px Trebuchet MS, sans-serif';
  ctx.fillText('watch for puddles', 1028, 507);
}

function drawTrack(ctx) {
  // outer curb
  strokeEllipse(ctx, TRACK.cx, TRACK.cy, TRACK.rx + TRACK.roadWidth * 0.62, TRACK.ry + TRACK.roadWidth * 0.42, TRACK.roadWidth * 0.28, '#3e4358');
  // road
  strokeEllipse(ctx, TRACK.cx, TRACK.cy, TRACK.rx, TRACK.ry, TRACK.roadWidth, COLORS.road);
  // inner edge
  strokeEllipse(ctx, TRACK.cx, TRACK.cy, TRACK.rx - TRACK.roadWidth * 0.5, TRACK.ry - TRACK.roadWidth * 0.32, 6, '#d8dbe6');

  // curbs (dashed two-color)
  drawCurb(ctx, TRACK.rx + TRACK.roadWidth * 0.5, TRACK.ry + TRACK.roadWidth * 0.33, 10);
  drawCurb(ctx, TRACK.rx - TRACK.roadWidth * 0.5, TRACK.ry - TRACK.roadWidth * 0.33, 8);

  // lane markers
  ctx.save();
  ctx.setLineDash([18, 16]);
  ctx.lineDashOffset = 0;
  ctx.strokeStyle = 'rgba(255, 244, 210, 0.55)';
  ctx.lineWidth = 3;
  ellipsePath(ctx, TRACK.cx, TRACK.cy, TRACK.rx, TRACK.ry);
  ctx.stroke();
  ctx.restore();

  // inner floor (store interior)
  ctx.fillStyle = '#f7ecd8';
  ctx.beginPath();
  ellipsePath(ctx, TRACK.cx, TRACK.cy, TRACK.rx - TRACK.roadWidth * 0.56, TRACK.ry - TRACK.roadWidth * 0.38);
  ctx.fill();

  // floor tiles
  ctx.save();
  ctx.beginPath();
  ellipsePath(ctx, TRACK.cx, TRACK.cy, TRACK.rx - TRACK.roadWidth * 0.56, TRACK.ry - TRACK.roadWidth * 0.38);
  ctx.clip();
  ctx.strokeStyle = 'rgba(200, 170, 140, 0.35)';
  ctx.lineWidth = 1;
  for (let x = 180; x < 1100; x += 40) {
    ctx.beginPath(); ctx.moveTo(x, 120); ctx.lineTo(x, 600); ctx.stroke();
  }
  for (let y = 140; y < 600; y += 40) {
    ctx.beginPath(); ctx.moveTo(180, y); ctx.lineTo(1100, y); ctx.stroke();
  }
  ctx.restore();
}

function drawCurb(ctx, rx, ry, width) {
  const segments = 80;
  for (let i = 0; i < segments; i++) {
    const a0 = -Math.PI / 2 + (i / segments) * TAU;
    const a1 = -Math.PI / 2 + ((i + 1) / segments) * TAU;
    ctx.strokeStyle = i % 2 === 0 ? COLORS.curbA : COLORS.curbB;
    ctx.lineWidth = width;
    ctx.beginPath();
    ellipseArc(ctx, TRACK.cx, TRACK.cy, rx, ry, a0, a1);
    ctx.stroke();
  }
}

function drawStoreDecor(ctx) {
  // aisles/shelves
  drawShelf(ctx, 420, 290, 150, 44, '#ff9cc8', 'SNACKS');
  drawShelf(ctx, 700, 290, 150, 44, '#7ee6ff', 'DRINKS');
  drawShelf(ctx, 560, 395, 170, 44, '#b9ff9a', 'NOODLES');

  // cooler
  drawCooler(ctx, 260, 300, 90, 150);
  drawCooler(ctx, 930, 300, 90, 150);

  // checkout counter
  ctx.fillStyle = '#ffcf7a';
  roundRect(ctx, 585, 500, 130, 54, 10);
  ctx.fill();
  ctx.fillStyle = '#8a5a3a';
  ctx.fillRect(600, 512, 100, 8);
  ctx.fillStyle = '#3f2a20';
  ctx.font = 'bold 14px Trebuchet MS, sans-serif';
  ctx.fillText('CHECKOUT', 606, 545);

  // automatic door label at top
  ctx.fillStyle = 'rgba(180, 245, 255, 0.22)';
  roundRect(ctx, 585, 95, 110, 26, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(180,245,255,0.8)';
  ctx.lineWidth = 2;
  ctx.strokeRect(585, 95, 110, 26);
  ctx.fillStyle = '#dffcff';
  ctx.font = 'bold 12px Trebuchet MS, sans-serif';
  ctx.fillText('AUTO DOOR', 604, 113);

  // rain streaks over parking area
  ctx.strokeStyle = 'rgba(160, 210, 255, 0.25)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 40; i++) {
    const x = 100 + i * 28;
    const y = 450 + (i % 5) * 18;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 8, y + 18);
    ctx.stroke();
  }
}

function drawShelf(ctx, x, y, w, h, color, label) {
  ctx.fillStyle = '#ffffff';
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.fillStyle = color;
  roundRect(ctx, x + 5, y + 5, w - 10, h - 10, 6);
  ctx.fill();
  // product dots
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  for (let i = 0; i < 5; i++) {
    ctx.fillRect(x + 12 + i * 26, y + 12, 14, 18);
  }
  ctx.fillStyle = '#3a2a3f';
  ctx.font = 'bold 12px Trebuchet MS, sans-serif';
  ctx.fillText(label, x + 10, y + h + 16);
}

function drawCooler(ctx, x, y, w, h) {
  ctx.fillStyle = '#dff7ff';
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = '#8fd6ea';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = '#9be7ff';
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 2; col++) {
      ctx.fillRect(x + 10 + col * 38, y + 14 + row * 32, 28, 20);
    }
  }
  ctx.fillStyle = '#3d6f86';
  ctx.font = 'bold 11px Trebuchet MS, sans-serif';
  ctx.fillText('COLD', x + 28, y + h + 16);
}

function drawStartFinish(ctx) {
  // start/finish line at top of track
  const x = TRACK.cx;
  const y = TRACK.cy - TRACK.ry;
  const w = TRACK.roadWidth - 10;
  const h = 26;
  ctx.save();
  ctx.translate(x, y);
  // checkerboard
  const cols = 10;
  const rows = 2;
  const cellW = w / cols;
  const cellH = h / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#fffaf0' : '#2d2d35';
      ctx.fillRect(-w / 2 + c * cellW, -h / 2 + r * cellH, cellW, cellH);
    }
  }
  ctx.strokeStyle = '#ffd36f';
  ctx.lineWidth = 2;
  ctx.strokeRect(-w / 2, -h / 2, w, h);
  ctx.restore();

  // banner
  ctx.fillStyle = '#2b1f4f';
  roundRect(ctx, TRACK.cx - 170, 22, 340, 42, 10);
  ctx.fill();
  ctx.strokeStyle = '#ffd36f';
  ctx.lineWidth = 2;
  ctx.strokeRect(TRACK.cx - 170, 22, 340, 42);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 22px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MITTENS NIGHT-SHIFT GP', TRACK.cx, 50);
  ctx.textAlign = 'start';
}

function drawBoxes(ctx, world) {
  for (const box of world.boxes) {
    const bob = Math.sin(world.time * 3 + box.bob) * 4;
    if (box.active) {
      // glow
      ctx.fillStyle = 'rgba(255, 243, 150, 0.25)';
      ctx.beginPath();
      ctx.arc(box.x, box.y + bob, 24, 0, TAU);
      ctx.fill();
      // box
      ctx.save();
      ctx.translate(box.x, box.y + bob);
      ctx.rotate(world.time * 0.8);
      ctx.fillStyle = '#7cf2ff';
      roundRect(ctx, -14, -14, 28, 28, 6);
      ctx.fill();
      ctx.strokeStyle = '#fff6a0';
      ctx.lineWidth = 3;
      ctx.strokeRect(-14, -14, 28, 28);
      ctx.fillStyle = '#ff7ab6';
      ctx.font = 'bold 18px Trebuchet MS, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', 0, 1);
      ctx.restore();
    } else {
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(box.x, box.y, 12, 0, TAU);
      ctx.stroke();
    }
  }
  ctx.textAlign = 'start';
  ctx.textBaseline = 'alphabetic';
}

function drawHazards(ctx, world) {
  for (const h of world.hazards) {
    ctx.save();
    ctx.translate(h.x, h.y);
    ctx.fillStyle = 'rgba(183,255,138,0.25)';
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, TAU);
    ctx.fill();
    // basket
    ctx.fillStyle = '#8fd86a';
    roundRect(ctx, -14, -8, 28, 18, 5);
    ctx.fill();
    ctx.strokeStyle = '#eaffc7';
    ctx.lineWidth = 2;
    ctx.strokeRect(-14, -8, 28, 18);
    ctx.beginPath();
    ctx.moveTo(-10, -8); ctx.lineTo(-6, -16);
    ctx.moveTo(10, -8); ctx.lineTo(6, -16);
    ctx.stroke();
    ctx.restore();
  }
}

function drawKarts(ctx, world) {
  // draw in y order for simple depth
  const karts = [...world.karts].sort((a, b) => a.y - b.y);
  for (const k of karts) {
    drawKart(ctx, k);
  }
}

function drawKart(ctx, k) {
  ctx.save();
  ctx.translate(k.x, k.y);
  ctx.rotate(k.heading);

  // shadow
  ctx.fillStyle = COLORS.shadow;
  ctx.beginPath();
  ctx.ellipse(0, 6, 20, 12, 0, 0, TAU);
  ctx.fill();

  // shield
  if (k.shieldMs > 0) {
    ctx.strokeStyle = 'rgba(143, 231, 255, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = 'rgba(143,231,255,0.12)';
    ctx.fill();
  }

  // boost glow
  if (k.boostMs > 0) {
    ctx.fillStyle = 'rgba(255, 211, 111, 0.35)';
    ctx.beginPath();
    ctx.ellipse(-18, 0, 12, 8, 0, 0, TAU);
    ctx.fill();
  }

  // wheels
  ctx.fillStyle = '#2a2a33';
  roundRect(ctx, -16, -14, 10, 7, 2); ctx.fill();
  roundRect(ctx, 8, -14, 10, 7, 2); ctx.fill();
  roundRect(ctx, -16, 7, 10, 7, 2); ctx.fill();
  roundRect(ctx, 8, 7, 10, 7, 2); ctx.fill();

  // body
  const bodyColor = k.hitFlashMs > 0 ? '#ffffff' : k.color;
  ctx.fillStyle = bodyColor;
  roundRect(ctx, -18, -10, 36, 20, 7);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 2;
  ctx.strokeRect(-18, -10, 36, 20);

  // seat / stripe
  ctx.fillStyle = k.accent;
  roundRect(ctx, -6, -7, 14, 14, 4);
  ctx.fill();

  // head (cat mittens theme for player, helmets for others)
  ctx.fillStyle = '#fff4df';
  ctx.beginPath();
  ctx.arc(2, 0, 6, 0, TAU);
  ctx.fill();
  if (k.isPlayer) {
    // ears
    ctx.fillStyle = '#ffd0e6';
    ctx.beginPath();
    ctx.moveTo(-2, -5); ctx.lineTo(1, -11); ctx.lineTo(4, -4); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(2, -4); ctx.lineTo(7, -10); ctx.lineTo(9, -2); ctx.closePath(); ctx.fill();
  } else {
    ctx.fillStyle = k.accent;
    ctx.beginPath();
    ctx.arc(2, 0, 6, Math.PI, TAU);
    ctx.fill();
  }

  // number plate
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  roundRect(ctx, -12, -4, 8, 8, 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 8px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(k.index + 1), -8, 0);

  ctx.restore();

  // name tag
  ctx.fillStyle = 'rgba(20,14,40,0.7)';
  const label = k.isPlayer ? 'YOU: Mittens' : k.name;
  ctx.font = 'bold 11px Trebuchet MS, sans-serif';
  const tw = ctx.measureText(label).width;
  roundRect(ctx, k.x - tw / 2 - 6, k.y - 34, tw + 12, 16, 8);
  ctx.fill();
  ctx.fillStyle = k.isPlayer ? '#ffe27a' : '#f4f0ff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, k.x, k.y - 26);
  ctx.textAlign = 'start';
  ctx.textBaseline = 'alphabetic';
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    const a = clamp01(p.life / (p.maxLife || 0.8));
    ctx.globalAlpha = a * 0.8;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, world) {
  const p = world.player;
  const standings = getStandings(world);

  // top-left panel
  panel(ctx, 18, 72, 250, 112);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 18px Trebuchet MS, sans-serif';
  ctx.fillText('RACE HUD', 34, 98);
  ctx.fillStyle = '#fff7e6';
  ctx.font = '15px Trebuchet MS, sans-serif';
  ctx.fillText(`Lap: ${Math.min(p.lap, RACE.totalLaps)} / ${RACE.totalLaps}`, 34, 124);
  ctx.fillText(`Place: P${p.place} / ${world.karts.length}`, 34, 146);
  ctx.fillText(`Speed: ${Math.round(Math.max(0, p.speed))} px/s`, 34, 168);

  // item panel
  panel(ctx, 18, 194, 250, 84);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 16px Trebuchet MS, sans-serif';
  ctx.fillText('ITEM', 34, 220);
  ctx.fillStyle = '#fff7e6';
  ctx.font = '14px Trebuchet MS, sans-serif';
  if (p.item) {
    const info = ITEM_INFO[p.item];
    ctx.fillText(`${info.icon} ${info.label}`, 34, 244);
    ctx.fillStyle = '#cfefff';
    ctx.font = '12px Trebuchet MS, sans-serif';
    ctx.fillText('Space or click to use', 34, 264);
  } else {
    ctx.fillStyle = '#d7d0e8';
    ctx.fillText('Empty - hit a ? box', 34, 244);
  }

  // standings
  panel(ctx, 1012, 72, 250, 150);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 18px Trebuchet MS, sans-serif';
  ctx.fillText('STANDINGS', 1030, 98);
  ctx.font = '14px Trebuchet MS, sans-serif';
  standings.forEach((k, i) => {
    const y = 124 + i * 24;
    ctx.fillStyle = k.isPlayer ? '#ffe27a' : '#fff7e6';
    const marker = k.finished ? '🏁' : '•';
    ctx.fillText(`${marker} P${i + 1}  ${k.name}`, 1030, y);
    ctx.fillStyle = '#cfd6ff';
    ctx.fillText(`L${Math.min(k.lap, RACE.totalLaps)}`, 1210, y);
  });

  // controls hint
  panel(ctx, 1012, 232, 250, 62);
  ctx.fillStyle = '#dff7ff';
  ctx.font = '12px Trebuchet MS, sans-serif';
  ctx.fillText('WASD / Arrows drive · Space item', 1026, 255);
  ctx.fillText('Click: use item / start · R restart', 1026, 276);
}

function drawMessage(ctx, world) {
  if (world.messageTimer <= 0 || !world.message) return;
  const text = world.message;
  ctx.font = 'bold 20px Trebuchet MS, sans-serif';
  const tw = Math.min(980, ctx.measureText(text).width);
  const x = W / 2 - tw / 2 - 22;
  panel(ctx, x, 620, tw + 44, 52, 'rgba(35, 20, 60, 0.86)');
  ctx.fillStyle = '#fff6cf';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, W / 2, 646);
  ctx.textAlign = 'start';
  ctx.textBaseline = 'alphabetic';
}

function drawStateOverlay(ctx, world) {
  if (world.state === 'title') {
    ctx.fillStyle = 'rgba(16, 10, 30, 0.28)';
    ctx.fillRect(0, 0, W, H);
    panel(ctx, W / 2 - 330, 170, 660, 260, 'rgba(33, 18, 58, 0.9)');
    ctx.fillStyle = '#ffdff0';
    ctx.textAlign = 'center';
    ctx.font = 'bold 52px Trebuchet MS, sans-serif';
    ctx.fillText('Mittens Night-Shift GP', W / 2, 238);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = '22px Trebuchet MS, sans-serif';
    ctx.fillText('A cozy convenience-store kart racer', W / 2, 276);
    ctx.fillStyle = '#f5f1ff';
    ctx.font = '18px Trebuchet MS, sans-serif';
    ctx.fillText('Race 3 laps around aisles, coolers, checkout, and the rainy parking lot.', W / 2, 318);
    ctx.fillText('Grab ? boxes for Onigiri Boost, Hot Coffee Turbo, Umbrella Shield, Basket Slow.', W / 2, 346);
    ctx.fillStyle = '#8ef0c2';
    ctx.font = 'bold 24px Trebuchet MS, sans-serif';
    ctx.fillText('Click or press W / ↑ to start', W / 2, 392);
    ctx.textAlign = 'start';
  }

  if (world.state === 'countdown') {
    const n = Math.ceil(Math.max(0, world.countdown) / 800);
    const label = n > 0 ? String(n) : 'GO!';
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#2a1848';
    ctx.font = 'bold 130px Trebuchet MS, sans-serif';
    ctx.fillText(label, W / 2 + 4, H / 2 + 4);
    ctx.fillStyle = n > 0 ? '#ffd36f' : '#8ef0c2';
    ctx.fillText(label, W / 2, H / 2);
    ctx.font = 'bold 28px Trebuchet MS, sans-serif';
    ctx.fillStyle = '#fff7e6';
    ctx.fillText('Get ready on the grid!', W / 2, H / 2 + 90);
    ctx.textAlign = 'start';
    ctx.textBaseline = 'alphabetic';
  }

  if (world.state === 'finished') {
    ctx.fillStyle = 'rgba(10, 8, 20, 0.28)';
    ctx.fillRect(0, 0, W, H);
    const standings = getStandings(world);
    panel(ctx, W / 2 - 260, 150, 520, 340, 'rgba(33, 18, 58, 0.93)');
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd36f';
    ctx.font = 'bold 42px Trebuchet MS, sans-serif';
    ctx.fillText('FINISH!', W / 2, 205);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = '20px Trebuchet MS, sans-serif';
    ctx.fillText(`You placed P${world.player.place} — ${placeName(world.player.place)}`, W / 2, 240);
    ctx.textAlign = 'start';
    ctx.font = '18px Trebuchet MS, sans-serif';
    standings.forEach((k, i) => {
      const y = 286 + i * 36;
      ctx.fillStyle = k.isPlayer ? 'rgba(255, 211, 111, 0.22)' : 'rgba(255,255,255,0.06)';
      roundRect(ctx, W / 2 - 180, y - 22, 360, 30, 8);
      ctx.fill();
      ctx.fillStyle = k.isPlayer ? '#ffe27a' : '#fff7e6';
      ctx.fillText(`P${i + 1}`, W / 2 - 160, y);
      ctx.fillText(k.name, W / 2 - 100, y);
      ctx.fillStyle = '#cfefff';
      ctx.fillText(k.isPlayer ? 'Player' : 'AI', W / 2 + 110, y);
    });
    ctx.textAlign = 'center';
    ctx.fillStyle = '#8ef0c2';
    ctx.font = 'bold 20px Trebuchet MS, sans-serif';
    ctx.fillText('Click or press R / Up to race again', W / 2, 462);
    ctx.textAlign = 'start';
  }
}

function placeName(place) {
  if (place === 1) return 'Night-Shift Champion!';
  if (place === 2) return 'Super close!';
  if (place === 3) return 'Podium run!';
  return 'Good hustle!';
}

function panel(ctx, x, y, w, h, fill = 'rgba(35, 20, 60, 0.72)') {
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 211, 111, 0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function strokeEllipse(ctx, cx, cy, rx, ry, lineWidth, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ellipsePath(ctx, cx, cy, rx, ry);
  ctx.stroke();
  ctx.restore();
}

function ellipsePath(ctx, cx, cy, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU);
}

function ellipseArc(ctx, cx, cy, rx, ry, a0, a1) {
  // approximate arc with ellipse param
  const steps = 6;
  for (let i = 0; i <= steps; i++) {
    const t = a0 + (a1 - a0) * (i / steps);
    const x = cx + Math.cos(t) * rx;
    const y = cy + Math.sin(t) * ry;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
}

function clamp01(v) { return Math.max(0, Math.min(1, v)); }
