// Ember Clash — all canvas drawing.
// One clear job: the stage, the fighters, the HUD, the effects and the screens.
import { CANVAS_W, CANVAS_H, GROUND_Y } from './config.js';

// ---------- stage ----------

function drawStage(ctx, t) {
  // Dusk sky.
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, '#1d1440');
  sky.addColorStop(0.45, '#5b2a63');
  sky.addColorStop(0.75, '#c65a3a');
  sky.addColorStop(1, '#e08a4a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_W, GROUND_Y + 4);

  // Low sun.
  const sun = ctx.createRadialGradient(960, 430, 10, 960, 430, 150);
  sun.addColorStop(0, 'rgba(255, 214, 130, 0.95)');
  sun.addColorStop(0.4, 'rgba(255, 150, 80, 0.55)');
  sun.addColorStop(1, 'rgba(255, 150, 80, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(780, 260, 360, 340);

  // Far skyline.
  ctx.fillStyle = '#2c1e4e';
  const far = [[0, 300, 90, 260], [80, 340, 70, 220], [150, 280, 110, 280], [270, 350, 60, 210],
    [330, 300, 90, 260], [430, 360, 70, 200], [500, 310, 100, 250], [620, 350, 60, 210],
    [700, 290, 110, 270], [820, 350, 70, 210], [900, 300, 90, 260], [1000, 360, 80, 200],
    [1080, 300, 100, 260], [1190, 350, 90, 210]];
  for (const [x, y, w, h] of far) ctx.fillRect(x, y, w, h);
  // Near skyline with lit windows.
  ctx.fillStyle = '#1a1233';
  const near = [[0, 420, 140, 200], [160, 460, 110, 160], [290, 400, 130, 220], [440, 470, 90, 150],
    [550, 420, 140, 200], [710, 460, 100, 160], [830, 410, 130, 210], [990, 470, 110, 150], [1120, 420, 160, 200]];
  for (const [x, y, w, h] of near) ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(255, 205, 110, 0.75)';
  for (let i = 0; i < 46; i++) {
    const bx = (i * 137) % 1240 + 20;
    const by = 430 + ((i * 89) % 130);
    ctx.fillRect(bx, by, 7, 10);
  }

  // Rooftop floor.
  const floor = ctx.createLinearGradient(0, GROUND_Y, 0, CANVAS_H);
  floor.addColorStop(0, '#4a3550');
  floor.addColorStop(1, '#241a2e');
  ctx.fillStyle = floor;
  ctx.fillRect(0, GROUND_Y, CANVAS_W, CANVAS_H - GROUND_Y);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  for (let x = 0; x < CANVAS_W; x += 80) ctx.fillRect(x, GROUND_Y + 26, 2, CANVAS_H - GROUND_Y - 26);
  ctx.fillStyle = '#6b4a63';
  ctx.fillRect(0, GROUND_Y - 6, CANVAS_W, 6);
  ctx.fillStyle = 'rgba(255, 190, 90, 0.25)';
  ctx.fillRect(0, GROUND_Y - 6, CANVAS_W, 2);

  // Paper lanterns swaying gently on both edges.
  drawLantern(ctx, 84, 96, Math.sin(t * 0.02) * 4, '#ff5a3c');
  drawLantern(ctx, 1196, 96, Math.sin(t * 0.02 + 2) * 4, '#ff8c2e');
  drawLantern(ctx, 170, 60, Math.sin(t * 0.02 + 1) * 3, '#ffb13d');
  drawLantern(ctx, 1110, 60, Math.sin(t * 0.02 + 3) * 3, '#ff5a3c');
}

function drawLantern(ctx, x, y, sway, color) {
  ctx.save();
  ctx.translate(x + sway, y);
  ctx.strokeStyle = 'rgba(30, 16, 30, 0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, -y); ctx.lineTo(0, -14); ctx.stroke();
  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 46);
  glow.addColorStop(0, color);
  glow.addColorStop(1, 'rgba(255, 90, 60, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, 0, 46, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(0, 0, 20, 26, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255, 235, 180, 0.85)';
  ctx.beginPath(); ctx.ellipse(0, 0, 11, 22, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2a1420';
  ctx.fillRect(-8, -30, 16, 6);
  ctx.fillRect(-8, 24, 16, 6);
  ctx.restore();
}

// ---------- fighters ----------

function drawFighter(ctx, f, t) {
  const def = f.def;
  const s = def.height / 170; // scale against the reference body
  const footY = f.footY;
  ctx.save();
  ctx.translate(f.x, footY);

  // Ground shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 46 * s, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  if (f.state === 'ko') {
    drawDowned(ctx, f, s);
    ctx.restore();
    return;
  }

  ctx.scale(f.facing, 1);
  const h = def.height;
  const crouch = (f.crouching || (f.move && f.move.id === 'sweep')) ? 26 : 0;
  const hipY = -h * 0.52 + crouch * 0.5;
  const shoulderY = -h * 0.82 + crouch * 0.7;
  const headY = -h * 0.92 + crouch * 0.7;

  // Pose: how far the front fist / foot reaches, and the body lean.
  let lean = 0, armReach = 0, armY = shoulderY + 6, legReach = 0, legLift = 0, armUp = 0;
  const bob = f.state === 'idle' ? Math.sin(t * 0.08 + (f.side === 'p2' ? 2 : 0)) * 2 : 0;
  if (f.state === 'walk') {
    const w = Math.sin(f.walkCycle * 2.2) * 14;
    legReach = w;
    legLift = Math.abs(Math.cos(f.walkCycle * 2.2)) * 6;
    armReach = -w * 0.4;
  } else if (f.state === 'jump') {
    legReach = 16; legLift = 22; lean = 0.08;
  } else if (f.state === 'block') {
    armReach = 26; armY = shoulderY - 4; lean = -0.06;
  } else if (f.state === 'hit') {
    lean = -0.22; armReach = -18; armUp = 26;
  } else if (f.state === 'win') {
    armReach = 6; armUp = 62; lean = 0.05;
  } else if (f.state === 'attack' && f.move) {
    const p = f.attackProgress;
    const wind = p < 0.3 ? p / 0.3 : 1;
    if (f.move.id === 'jab') { armReach = 58 * wind; lean = 0.1 * wind; }
    else if (f.move.id === 'heavy') { armReach = 88 * wind; lean = 0.2 * wind; armY = shoulderY + 2; }
    else if (f.move.id === 'sweep') { legReach = 92 * wind; legLift = 4; lean = 0.18 * wind; }
    else if (f.move.id === 'uppercut') { armReach = 30 * wind; armUp = 78 * wind; lean = -0.1 * wind; }
    else if (f.move.id === 'special' || f.move.id === 'super') { armReach = 42 * wind; lean = 0.12 * wind; }
  }

  const flash = f.flashT > 0;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Back leg.
  ctx.strokeStyle = def.pants;
  ctx.lineWidth = 13 * s;
  ctx.beginPath();
  ctx.moveTo(-6, hipY);
  ctx.lineTo(-16 - legReach * 0.4, -legLift * 0.4);
  ctx.stroke();
  // Front leg.
  ctx.strokeStyle = def.pants;
  ctx.beginPath();
  ctx.moveTo(6, hipY);
  ctx.lineTo(16 + legReach, -legLift);
  ctx.stroke();
  // Feet.
  ctx.fillStyle = '#241a2e';
  ctx.beginPath(); ctx.ellipse(-16 - legReach * 0.4, -legLift * 0.4, 12 * s, 6 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(16 + legReach, -legLift, 12 * s, 6 * s, 0, 0, Math.PI * 2); ctx.fill();

  // Torso (gi top).
  ctx.fillStyle = flash ? '#ffffff' : def.body;
  ctx.beginPath();
  ctx.moveTo(-20 * s + lean * 30, shoulderY + bob);
  ctx.lineTo(20 * s + lean * 30, shoulderY + bob);
  ctx.lineTo(16 * s + lean * 46, hipY);
  ctx.lineTo(-16 * s + lean * 46, hipY);
  ctx.closePath();
  ctx.fill();
  // Sash belt.
  ctx.fillStyle = flash ? '#ffffff' : def.sash;
  ctx.fillRect(-17 * s + lean * 44, hipY - 7, 34 * s, 8);
  // Trim line down the chest.
  ctx.strokeStyle = flash ? '#ffffff' : def.trim;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(lean * 38, shoulderY + 4 + bob);
  ctx.lineTo(lean * 44, hipY - 6);
  ctx.stroke();

  // Back arm.
  ctx.strokeStyle = flash ? '#ffffff' : def.body;
  ctx.lineWidth = 11 * s;
  ctx.beginPath();
  ctx.moveTo(-8 + lean * 30, shoulderY + 8 + bob);
  ctx.lineTo(-24 - armReach * 0.2, shoulderY + 26 + bob);
  ctx.stroke();
  // Front arm (the striking one).
  const fistX = 22 + armReach;
  const fistY = armY - armUp + bob;
  ctx.strokeStyle = flash ? '#ffffff' : def.body;
  ctx.beginPath();
  ctx.moveTo(10 + lean * 30, shoulderY + 8 + bob);
  ctx.lineTo(fistX, fistY);
  ctx.stroke();
  // Fist.
  ctx.fillStyle = flash ? '#ffffff' : def.skin;
  ctx.beginPath(); ctx.arc(fistX, fistY, 9 * s, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(-24 - armReach * 0.2, shoulderY + 26 + bob, 8 * s, 0, Math.PI * 2); ctx.fill();

  // Head.
  const hx = 6 + lean * 34;
  const hy = headY + bob;
  ctx.fillStyle = flash ? '#ffffff' : def.skin;
  ctx.beginPath(); ctx.arc(hx, hy, 17 * s, 0, Math.PI * 2); ctx.fill();
  // Headband.
  ctx.strokeStyle = flash ? '#ffffff' : def.sash;
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(hx, hy - 2, 17 * s, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
  // Hair.
  ctx.fillStyle = flash ? '#ffffff' : def.hair;
  if (def.id === 'kai') {
    // Flame topknot.
    ctx.beginPath();
    ctx.moveTo(hx - 12, hy - 10);
    ctx.quadraticCurveTo(hx - 16, hy - 34, hx - 2, hy - 26);
    ctx.quadraticCurveTo(hx + 4, hy - 42, hx + 10, hy - 26);
    ctx.quadraticCurveTo(hx + 16, hy - 30, hx + 12, hy - 10);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath(); ctx.arc(hx, hy - 8, 16 * s, Math.PI, Math.PI * 2); ctx.fill();
  } else {
    // Long ponytail flowing behind.
    ctx.beginPath();
    ctx.moveTo(hx - 14, hy - 6);
    ctx.quadraticCurveTo(hx - 44, hy - 4 + Math.sin(t * 0.1) * 5, hx - 58, hy + 26);
    ctx.quadraticCurveTo(hx - 40, hy + 30, hx - 30, hy + 8);
    ctx.quadraticCurveTo(hx - 18, hy + 2, hx - 14, hy - 6);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath(); ctx.arc(hx, hy - 6, 16 * s, Math.PI, Math.PI * 2); ctx.fill();
  }
  // Eye.
  ctx.fillStyle = '#1c1020';
  ctx.beginPath(); ctx.arc(hx + 8, hy - 1, 2.4, 0, Math.PI * 2); ctx.fill();

  // Special charge glow at the fists.
  if (f.state === 'attack' && f.move && f.move.projectile && f.moveT < f.move.startup) {
    const glow = ctx.createRadialGradient(fistX, fistY, 2, fistX, fistY, 42);
    const col = def.id === 'kai' ? '255, 122, 31' : '57, 213, 232';
    glow.addColorStop(0, `rgba(${col}, 0.9)`);
    glow.addColorStop(1, `rgba(${col}, 0)`);
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(fistX, fistY, 42, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawDowned(ctx, f, s) {
  const def = f.def;
  ctx.save();
  ctx.scale(f.facing, 1);
  ctx.translate(0, -14 * s);
  ctx.rotate(0.06);
  // Lying flat: head left, feet right (facing forward).
  ctx.fillStyle = def.body;
  ctx.beginPath();
  ctx.roundRect(-70 * s, -16 * s, 118 * s, 32 * s, 12);
  ctx.fill();
  ctx.fillStyle = def.pants;
  ctx.beginPath();
  ctx.roundRect(38 * s, -13 * s, 52 * s, 26 * s, 10);
  ctx.fill();
  ctx.fillStyle = def.skin;
  ctx.beginPath(); ctx.arc(-82 * s, -6 * s, 16 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = def.hair;
  if (def.id === 'kai') {
    ctx.beginPath(); ctx.arc(-84 * s, -14 * s, 13 * s, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(-96 * s, -8 * s);
    ctx.quadraticCurveTo(-130 * s, -2 * s, -138 * s, 18 * s);
    ctx.quadraticCurveTo(-118 * s, 20 * s, -104 * s, 6 * s);
    ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(-84 * s, -12 * s, 13 * s, 0, Math.PI * 2); ctx.fill();
  }
  // Dizzy stars.
  ctx.fillStyle = '#ffd23d';
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + 0.6;
    const sx = -82 * s + Math.cos(a) * 30;
    const sy = -34 * s + Math.sin(a) * 10;
    ctx.beginPath(); ctx.arc(sx, sy, 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// ---------- effects ----------

function drawProjectile(ctx, p) {
  ctx.save();
  ctx.translate(p.x, p.y);
  const r = p.big ? 30 : 20;
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 2.2);
  glow.addColorStop(0, '#ffffff');
  glow.addColorStop(0.25, p.color);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, 0, r * 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = p.color;
  ctx.beginPath();
  const dir = p.vx > 0 ? 1 : -1;
  ctx.moveTo(dir * r * 1.6, 0);
  ctx.quadraticCurveTo(dir * r * 0.4, -r, -dir * r, 0);
  ctx.quadraticCurveTo(dir * r * 0.4, r, dir * r * 1.6, 0);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(dir * r * 0.5, 0, r * 0.45, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawSpark(ctx, sp) {
  const k = 1 - sp.t / 10;
  const r = (sp.big ? 34 : 20) * (0.6 + 0.4 * k);
  ctx.save();
  ctx.translate(sp.x, sp.y);
  ctx.globalAlpha = Math.max(0, k);
  ctx.fillStyle = sp.color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + sp.t * 0.2;
    const rr = i % 2 === 0 ? r * 1.6 : r * 0.5;
    const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// ---------- HUD ----------

function healthColor(hp) {
  if (hp > 50) return '#ffd23d';
  if (hp > 25) return '#ff8c2e';
  return '#ff3b30';
}

function drawHealthBar(ctx, x, y, w, hp, flip, name, color) {
  ctx.save();
  // Frame.
  ctx.fillStyle = 'rgba(10, 6, 20, 0.75)';
  ctx.fillRect(x - 3, y - 3, w + 6, 30);
  ctx.strokeStyle = '#e8dcc8';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 3, y - 3, w + 6, 30);
  // Damage ghost (the bar drains from the far side).
  ctx.fillStyle = '#3a1520';
  ctx.fillRect(x, y, w, 24);
  const fw = Math.max(0, (w * hp) / 100);
  ctx.fillStyle = healthColor(hp);
  if (flip) ctx.fillRect(x + w - fw, y, fw, 24);
  else ctx.fillRect(x, y, fw, 24);
  // Shine.
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(x, y, w, 7);
  // Name.
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = flip ? 'right' : 'left';
  ctx.fillText(name, flip ? x + w : x, y + 48);
  ctx.restore();
}

function drawMeter(ctx, x, y, w, meter, flip, label) {
  ctx.save();
  ctx.fillStyle = 'rgba(10, 6, 20, 0.75)';
  ctx.fillRect(x - 2, y - 2, w + 4, 16);
  ctx.fillStyle = '#1c2a44';
  ctx.fillRect(x, y, w, 12);
  const fw = (w * meter) / 100;
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#2ec5d3');
  grad.addColorStop(1, '#ffb13d');
  ctx.fillStyle = grad;
  if (flip) ctx.fillRect(x + w - fw, y, fw, 12);
  else ctx.fillRect(x, y, fw, 12);
  // Notch at 50 (special) and full-meter glow.
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillRect(flip ? x + w / 2 - 1 : x + w / 2 - 1, y, 2, 12);
  if (meter >= 100) {
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = flip ? 'right' : 'left';
    ctx.fillText('SUPER READY', flip ? x + w : x, y - 6);
  }
  ctx.fillStyle = '#cfe8ff';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = flip ? 'right' : 'left';
  ctx.fillText(label, flip ? x + w : x, y + 30);
  ctx.restore();
}

function drawPips(ctx, cx, y, wins, flip) {
  ctx.save();
  for (let i = 0; i < 2; i++) {
    const px = flip ? cx - 14 - i * 26 : cx + 14 + i * 26;
    ctx.beginPath();
    ctx.arc(px, y, 9, 0, Math.PI * 2);
    ctx.fillStyle = i < wins ? '#ffd23d' : 'rgba(255,255,255,0.18)';
    ctx.fill();
    ctx.strokeStyle = '#e8dcc8';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

export function drawHUD(ctx, game) {
  const c = game.combat;
  const bw = 470;
  drawHealthBar(ctx, 40, 26, bw, game.p1.health, false, `${game.p1.def.name}  ·  ${game.p1.def.title}`, '#c33d1e');
  drawHealthBar(ctx, CANVAS_W - 40 - bw, 26, bw, game.p2.health, true, `${game.p2.def.name}  ·  ${game.p2.def.title}`, '#0f7d8c');
  // Timer.
  ctx.save();
  ctx.fillStyle = 'rgba(10, 6, 20, 0.75)';
  ctx.beginPath(); ctx.arc(CANVAS_W / 2, 52, 34, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#e8dcc8'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = c.timerSeconds <= 10 ? '#ff5a3c' : '#fff3d6';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(c.timerSeconds), CANVAS_W / 2, 54);
  ctx.restore();
  // Round pips: P1's pair left of centre, P2's pair right of centre.
  drawPips(ctx, CANVAS_W / 2, 104, game.p1.wins, true);
  drawPips(ctx, CANVAS_W / 2, 104, game.p2.wins, false);
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`ROUND ${c.round}  ·  FIRST TO 2`, CANVAS_W / 2, 128);
  // Meters.
  drawMeter(ctx, 40, CANVAS_H - 34, 300, game.p1.meter, false, 'P1 — F jab · G heavy · H special');
  drawMeter(ctx, CANVAS_W - 340, CANVAS_H - 34, 300, game.p2.meter, true, 'P2 — , jab · . heavy · / special');
}

function bigText(ctx, text, y, size, color, sub) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 ${size}px system-ui, sans-serif`;
  ctx.shadowColor = 'rgba(0,0,0,0.7)';
  ctx.shadowBlur = 18;
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(20,8,20,0.9)';
  ctx.strokeText(text, CANVAS_W / 2, y);
  ctx.fillStyle = color;
  ctx.fillText(text, CANVAS_W / 2, y);
  if (sub) {
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.shadowBlur = 8;
    ctx.lineWidth = 5;
    ctx.strokeText(sub, CANVAS_W / 2, y + size * 0.75);
    ctx.fillStyle = '#fff3d6';
    ctx.fillText(sub, CANVAS_W / 2, y + size * 0.75);
  }
  ctx.restore();
}

// ---------- screens ----------

function drawButton(ctx, x, y, w, h, label, hover, sub) {
  ctx.save();
  ctx.fillStyle = hover ? '#ff8c2e' : 'rgba(20, 10, 30, 0.85)';
  ctx.strokeStyle = hover ? '#ffe9a8' : '#e8dcc8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = hover ? '#241024' : '#fff3d6';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 - (sub ? 10 : 0));
  if (sub) {
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillStyle = hover ? '#241024' : '#cfe8ff';
    ctx.fillText(sub, x + w / 2, y + h / 2 + 16);
  }
  ctx.restore();
}

export function drawTitle(ctx, game, t) {
  drawStage(ctx, t);
  // Posed fighters flanking the title.
  const p1 = game.p1, p2 = game.p2;
  p1.x = 250; p1.facing = 1; p1.state = 'idle';
  p2.x = 1030; p2.facing = -1; p2.state = 'idle';
  drawFighter(ctx, p1, t);
  drawFighter(ctx, p2, t);

  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '900 96px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(255, 90, 30, 0.55)';
  ctx.shadowBlur = 34;
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(20,8,20,0.95)';
  ctx.strokeText('EMBER CLASH', CANVAS_W / 2, 190);
  const grad = ctx.createLinearGradient(0, 120, 0, 230);
  grad.addColorStop(0, '#ffe9a8');
  grad.addColorStop(0.5, '#ff8c2e');
  grad.addColorStop(1, '#ff5a3c');
  ctx.fillStyle = grad;
  ctx.fillText('EMBER CLASH', CANVAS_W / 2, 190);
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.shadowBlur = 6;
  ctx.fillStyle = '#fff3d6';
  ctx.fillText('A two-player fighting game on one rooftop', CANVAS_W / 2, 248);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = '#cfe8ff';
  ctx.fillText(`${p1.def.name} the ${p1.def.title.toLowerCase()}  vs  ${p2.def.name} the ${p2.def.title.toLowerCase()}  ·  best of three rounds`, CANVAS_W / 2, 280);
  ctx.restore();

  const m = game.input.mousePos;
  const b1 = { x: 340, y: 470, w: 280, h: 64 };
  const b2 = { x: 660, y: 470, w: 280, h: 64 };
  const b3 = { x: 490, y: 552, w: 300, h: 44 };
  drawButton(ctx, b1.x, b1.y, b1.w, b1.h, 'PLAYER vs PLAYER', m.x > b1.x && m.x < b1.x + b1.w && m.y > b1.y && m.y < b1.y + b1.h, 'two players, one keyboard');
  drawButton(ctx, b2.x, b2.y, b2.w, b2.h, 'PLAYER vs CPU', m.x > b2.x && m.x < b2.x + b2.w && m.y > b2.y && m.y < b2.y + b2.h, 'practice against the CPU');
  drawButton(ctx, b3.x, b3.y, b3.w, b3.h, 'SWAP FIGHTERS', m.x > b3.x && m.x < b3.x + b3.w && m.y > b3.y && m.y < b3.y + b3.h);
  game.buttons = [
    { ...b1, action: 'pvp' },
    { ...b2, action: 'cpu' },
    { ...b3, action: 'swap' },
  ];

  ctx.save();
  ctx.fillStyle = 'rgba(255, 243, 214, 0.9)';
  ctx.font = '15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('P1: A/D move · W jump · S block · F jab · G heavy · V sweep · R uppercut · H special', CANVAS_W / 2, 636);
  ctx.fillText('P2: Arrows move/jump/block · , jab · . heavy · N sweep · M uppercut · / special', CANVAS_W / 2, 660);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('PRESS ENTER OR CLICK A MODE TO PLAY', CANVAS_W / 2, 700);
  ctx.restore();
}

export function drawMatchEnd(ctx, game, t) {
  drawStage(ctx, t);
  const w = game.combat.winner;
  if (w) {
    w.x = CANVAS_W / 2; w.facing = 1; w.state = 'win';
    drawFighter(ctx, w, t);
  }
  bigText(ctx, `${w ? w.def.name : 'DRAW'} WINS THE MATCH!`, 200, 64, '#ffd23d', 'Best of three — a rooftop classic');
  const m = game.input.mousePos;
  const b = { x: 490, y: 470, w: 300, h: 64 };
  drawButton(ctx, b.x, b.y, b.w, b.h, 'REMATCH', m.x > b.x && m.x < b.x + b.w && m.y > b.y && m.y < b.y + b.h, 'same fighters, fresh rounds');
  game.buttons = [{ ...b, action: 'rematch' }];
  ctx.save();
  ctx.fillStyle = 'rgba(255, 243, 214, 0.9)';
  ctx.font = '16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Press R or click REMATCH to fight again', CANVAS_W / 2, 580);
  ctx.restore();
}

// ---------- master draw ----------

export function drawGame(ctx, game, t) {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  const c = game.combat;
  if (game.state === 'title') {
    drawTitle(ctx, game, t);
    return;
  }
  if (game.state === 'matchEnd') {
    drawMatchEnd(ctx, game, t);
    return;
  }

  ctx.save();
  if (c.shake > 0) {
    ctx.translate((Math.random() - 0.5) * c.shake, (Math.random() - 0.5) * c.shake);
  }
  drawStage(ctx, t);
  // Projectiles behind the fighters' fists but above the stage.
  for (const p of c.projectiles) drawProjectile(ctx, p);
  drawFighter(ctx, game.p1, t);
  drawFighter(ctx, game.p2, t);
  for (const sp of c.sparks) drawSpark(ctx, sp);
  ctx.restore();

  drawHUD(ctx, game);

  // Damage numbers.
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 22px system-ui, sans-serif';
  for (const f of c.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.t / 40);
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(20,8,20,0.9)';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.restore();

  // Announcements.
  if (c.announce) {
    const big = c.announce === 'K.O.' || c.announce === 'FIGHT!' || c.announce.endsWith('WINS!');
    bigText(ctx, c.announce, 300, big ? 92 : 64, c.announce === 'K.O.' ? '#ff3b30' : '#ffd23d', c.announceSub || null);
  }

  // Super flash.
  if (c.flash > 0) {
    ctx.fillStyle = `rgba(255, 240, 200, ${c.flash / 10 * 0.55})`;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  }

  // Round-end hint.
  if (c.phase === 'roundEnd' && c.phaseT > 60) {
    ctx.save();
    ctx.fillStyle = 'rgba(255, 243, 214, 0.9)';
    ctx.font = '17px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(c.winner && c.winner.wins >= 2 ? 'Match point decided — get ready' : 'Next round begins shortly…', CANVAS_W / 2, 470);
    ctx.restore();
  }
}
