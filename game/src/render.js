// All canvas drawing: the farm, the kitchen, the turkey, the farmer,
// the HUD and every screen. Nothing here changes the simulation —
// it only paints the world the rules built.
import { VIEW_W, VIEW_H, WALL } from './config.js';
import { mulberry32 } from './random.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawGround(ctx, world) {
  const def = world.stage;
  ctx.fillStyle = def.ground;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const rng = mulberry32(world.seed + world.stageIndex * 131 + 7);
  if (def.id === 'kitchen') {
    // Tile floor.
    ctx.strokeStyle = 'rgba(0,0,0,0.12)';
    ctx.lineWidth = 2;
    for (let x = WALL; x < VIEW_W - WALL; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, WALL);
      ctx.lineTo(x, VIEW_H - WALL);
      ctx.stroke();
    }
    for (let y = WALL; y < VIEW_H - WALL; y += 64) {
      ctx.beginPath();
      ctx.moveTo(WALL, y);
      ctx.lineTo(VIEW_W - WALL, y);
      ctx.stroke();
    }
  } else {
    // Grass tufts and dirt speckles.
    for (let i = 0; i < 150; i += 1) {
      const x = WALL + rng() * (VIEW_W - WALL * 2);
      const y = WALL + rng() * (VIEW_H - WALL * 2);
      ctx.strokeStyle = rng() < 0.5 ? 'rgba(90,60,20,0.35)' : 'rgba(60,90,30,0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 3, y - 6);
      ctx.moveTo(x + 4, y);
      ctx.lineTo(x + 7, y - 5);
      ctx.stroke();
    }
  }
  // Walls.
  ctx.fillStyle = def.wall;
  ctx.fillRect(0, 0, VIEW_W, WALL);
  ctx.fillRect(0, VIEW_H - WALL, VIEW_W, WALL);
  ctx.fillRect(0, 0, WALL, VIEW_H);
  ctx.fillRect(VIEW_W - WALL, 0, WALL, VIEW_H);
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  ctx.strokeRect(WALL, WALL, VIEW_W - WALL * 2, VIEW_H - WALL * 2);
}

function drawExit(ctx, world) {
  const e = world.exit;
  const last = world.stageIndex >= 2;
  if (!world.gateOpen) {
    // Locked: a red door with a padlock and the corn quota.
    ctx.fillStyle = '#5a1f1f';
    ctx.fillRect(e.x, e.y, e.w, e.h);
    ctx.fillStyle = '#c81e1e';
    ctx.fillRect(e.x + 5, e.y + e.h / 2 - 8, 12, 12);
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(e.x + 11, e.y + e.h / 2 - 8, 6, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#ff6b6b';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`LOCKED ${world.stageCorn}/${world.stage.gateCorn} CORN`, e.x - 8, e.y + e.h / 2 + 5);
    ctx.textAlign = 'left';
    return;
  }
  const glow = ctx.createLinearGradient(e.x - 60, 0, e.x + e.w, 0);
  glow.addColorStop(0, 'rgba(80,200,90,0)');
  glow.addColorStop(1, 'rgba(80,200,90,0.55)');
  ctx.fillStyle = glow;
  ctx.fillRect(e.x - 60, e.y, 60 + e.w, e.h);
  ctx.fillStyle = '#2f7d32';
  ctx.fillRect(e.x, e.y, e.w, e.h);
  ctx.fillStyle = '#7ee787';
  ctx.fillRect(e.x + 4, e.y + 4, e.w - 8, e.h - 8);
  ctx.fillStyle = '#123f16';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.save();
  ctx.translate(e.x + e.w / 2, e.y + e.h / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText(last ? 'FOREST' : 'EXIT', 0, 5);
  ctx.restore();
}

function drawObstacles(ctx, world) {
  for (const o of world.obstacles) {
    if (o.fence) {
      ctx.fillStyle = '#8a5a2b';
      ctx.fillRect(o.x, o.y, o.w, o.h);
      ctx.fillStyle = '#6e4520';
      for (let i = 0; i < Math.max(o.w, o.h) / 22; i += 1) {
        if (o.w > o.h) ctx.fillRect(o.x + i * 22 + 4, o.y, 3, o.h);
        else ctx.fillRect(o.x, o.y + i * 22 + 4, o.w, 3);
      }
    } else {
      ctx.fillStyle = '#a4713a';
      ctx.fillRect(o.x, o.y, o.w, o.h);
      ctx.strokeStyle = '#7a5230';
      ctx.lineWidth = 3;
      ctx.strokeRect(o.x + 2, o.y + 2, o.w - 4, o.h - 4);
      ctx.beginPath();
      ctx.moveTo(o.x, o.y);
      ctx.lineTo(o.x + o.w, o.y + o.h);
      ctx.moveTo(o.x + o.w, o.y);
      ctx.lineTo(o.x, o.y + o.h);
      ctx.stroke();
    }
  }
}

function drawHaystacks(ctx, world) {
  for (const h of world.haystacks) {
    ctx.fillStyle = '#e8c33a';
    ctx.beginPath();
    ctx.arc(h.x, h.y, h.r, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#c9a227';
    ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(h.x + i * (h.r / 3), h.y - 4);
      ctx.lineTo(h.x + i * (h.r / 3) + 5, h.y - h.r + 8);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.beginPath();
    ctx.ellipse(h.x, h.y + 2, h.r, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPickups(ctx, world, time) {
  for (const p of world.corn) {
    if (p.taken) continue;
    const bob = Math.sin(time * 3 + p.bob) * 2;
    ctx.save();
    ctx.translate(p.x, p.y + bob);
    ctx.rotate(-0.5);
    ctx.fillStyle = '#f7c948';
    roundRect(ctx, -5, -11, 10, 22, 5);
    ctx.fill();
    ctx.fillStyle = '#3f7d2c';
    ctx.beginPath();
    ctx.moveTo(-5, -11);
    ctx.lineTo(-11, -18);
    ctx.lineTo(-2, -12);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(5, -11);
    ctx.lineTo(11, -18);
    ctx.lineTo(2, -12);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  for (const p of world.feathers) {
    if (p.taken) continue;
    const bob = Math.sin(time * 3 + p.bob) * 2;
    ctx.save();
    ctx.translate(p.x, p.y + bob);
    ctx.rotate(0.6);
    ctx.fillStyle = '#f5efe0';
    ctx.beginPath();
    ctx.ellipse(0, 0, 4, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b09a6a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(0, 10);
    ctx.stroke();
    ctx.restore();
  }
  for (const p of world.goldCorn) {
    if (p.taken) continue;
    const pulse = 0.5 + 0.5 * Math.sin(time * 5 + p.bob);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.fillStyle = `rgba(255, 215, 0, ${0.25 + pulse * 0.3})`;
    ctx.beginPath();
    ctx.arc(0, 0, 20 + pulse * 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd700';
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a6d00';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('★', 0, 5);
    ctx.restore();
  }
}

function drawOven(ctx, world, time) {
  if (!world.oven) return;
  const o = world.oven;
  // Heat zone in front of the door.
  if (world.heat) {
    const flick = 0.10 + 0.05 * Math.sin(time * 9);
    ctx.fillStyle = `rgba(255, 90, 31, ${flick})`;
    ctx.fillRect(world.heat.x, world.heat.y, world.heat.w, world.heat.h);
    ctx.strokeStyle = 'rgba(255,120,40,0.7)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.strokeRect(world.heat.x, world.heat.y, world.heat.w, world.heat.h);
    ctx.setLineDash([]);
  }
  ctx.fillStyle = '#2b2b2b';
  roundRect(ctx, o.x, o.y, o.w, o.h, 12);
  ctx.fill();
  ctx.fillStyle = '#1a1a1a';
  roundRect(ctx, o.x + 18, o.y + 26, o.w - 36, o.h - 52, 8);
  ctx.fill();
  const flick = 0.55 + 0.25 * Math.sin(time * 11) + 0.15 * Math.sin(time * 23);
  const fire = ctx.createLinearGradient(o.x, o.y + o.h, o.x, o.y);
  fire.addColorStop(0, `rgba(255, ${Math.floor(90 + flick * 60)}, 20, 0.95)`);
  fire.addColorStop(1, 'rgba(255, 200, 60, 0.9)');
  ctx.fillStyle = fire;
  roundRect(ctx, o.x + 30, o.y + 44, o.w - 60, o.h - 84, 6);
  ctx.fill();
  ctx.fillStyle = '#ff5a1f';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('OVEN', o.x + o.w / 2, o.y + 20);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('HOT! STAY OUT', o.x + o.w / 2, o.y + o.h - 8);
}

function drawKnives(ctx, world) {
  // Telegraph shadows first, then the falling blades.
  for (const k of world.falling) {
    if (k.state === 'telegraph') {
      const a = 0.25 + 0.2 * Math.sin(world.time * 14);
      ctx.fillStyle = `rgba(200, 30, 30, ${a})`;
      ctx.beginPath();
      ctx.ellipse(k.x, 620, 16, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c81e1e';
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', k.x, 600);
    }
  }
  for (const k of world.falling) {
    if (k.state === 'telegraph') continue;
    drawBlade(ctx, k.x, k.y, k.state === 'falling' ? Math.PI / 2 : 0.5);
  }
  for (const k of world.knives) {
    drawBlade(ctx, k.x, k.y, k.angle);
  }
}

function drawBlade(ctx, x, y, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = '#d7dde3';
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-6, -5);
  ctx.lineTo(-12, -3);
  ctx.lineTo(-12, 3);
  ctx.lineTo(-6, 5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#8a939c';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#5a3a1a';
  ctx.fillRect(-18, -3, 7, 6);
  ctx.restore();
}

function drawFarmer(ctx, world) {
  const f = world.farmer;
  // Vision cone: faint, so the player reads where it is safe.
  ctx.save();
  ctx.fillStyle = f.state === 'chase' ? 'rgba(255,60,40,0.10)' : 'rgba(255,220,90,0.10)';
  ctx.beginPath();
  ctx.moveTo(f.x, f.y);
  ctx.arc(f.x, f.y, 330, f.face - 0.62, f.face + 0.62);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Telegraph: knife raised above the head before a throw.
  if (f.telegraph > 0) {
    drawBlade(ctx, f.x, f.y - 34, -Math.PI / 2 + 0.4);
    ctx.fillStyle = '#c81e1e';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', f.x, f.y - 44);
  }

  // Body: blue overalls, red shirt, straw hat.
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.rotate(f.face);
  ctx.fillStyle = '#3a5a8a';
  ctx.beginPath();
  ctx.ellipse(0, 0, 20, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(-6, -13, 12, 26);
  // Pitchfork in hand.
  ctx.strokeStyle = '#8a6d3b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(14, 12);
  ctx.lineTo(30, 26);
  ctx.stroke();
  ctx.strokeStyle = '#d7dde3';
  ctx.lineWidth = 2;
  for (const off of [-4, 0, 4]) {
    ctx.beginPath();
    ctx.moveTo(30, 26 + off);
    ctx.lineTo(38, 26 + off);
    ctx.stroke();
  }
  ctx.restore();

  // Head and straw hat (screen-aligned, so the face reads).
  ctx.fillStyle = '#f0c08a';
  ctx.beginPath();
  ctx.arc(f.x + Math.cos(f.face) * 10, f.y + Math.sin(f.face) * 10, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c33a';
  ctx.beginPath();
  ctx.ellipse(f.x, f.y - 6, 17, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d8b13a';
  ctx.beginPath();
  ctx.arc(f.x, f.y - 8, 9, Math.PI, 0);
  ctx.fill();
  if (f.state === 'chase') {
    ctx.fillStyle = '#c81e1e';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', f.x, f.y - 30);
  }
}

function drawTurkey(ctx, world, time) {
  const t = world.turkey;
  if (t.invuln > 0 && Math.floor(time * 12) % 2 === 0) return; // blink while invulnerable
  const legSwing = t.moving ? Math.sin(t.stepPhase) * 5 : 0;
  // Legs, screen-aligned.
  ctx.strokeStyle = '#e07830';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(t.x - 5, t.y + 10);
  ctx.lineTo(t.x - 5 + legSwing * 0.4, t.y + 18);
  ctx.moveTo(t.x + 5, t.y + 10);
  ctx.lineTo(t.x + 5 - legSwing * 0.4, t.y + 18);
  ctx.stroke();

  ctx.save();
  ctx.translate(t.x, t.y);
  ctx.rotate(Math.atan2(t.faceY, t.faceX));
  if (t.dashing) ctx.scale(1.18, 0.88);
  // Tail fan.
  const tailColors = ['#c0392b', '#e07830', '#d8b13a', '#8a5a2b', '#a04000'];
  for (let i = 0; i < 5; i += 1) {
    const a = -0.9 + i * 0.45;
    ctx.fillStyle = tailColors[i];
    ctx.save();
    ctx.rotate(a);
    ctx.beginPath();
    ctx.ellipse(-22, 0, 13, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Body.
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.ellipse(0, 0, 20, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wing.
  ctx.fillStyle = '#6e4520';
  ctx.beginPath();
  ctx.ellipse(-3, 2, 11, 7, -0.3, 0, Math.PI * 2);
  ctx.fill();
  // Head, beak, wattle, eye.
  ctx.fillStyle = '#7a4a22';
  ctx.beginPath();
  ctx.arc(15, -4, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e07830';
  ctx.beginPath();
  ctx.moveTo(22, -5);
  ctx.lineTo(30, -2);
  ctx.lineTo(22, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.ellipse(20, 3, 3, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#111';
  ctx.beginPath();
  ctx.arc(17, -6, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Dash motion lines.
  if (t.dashing) {
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i += 1) {
      const bx = t.x - t.faceX * (24 + i * 10);
      const by = t.y - t.faceY * (24 + i * 10) + (i - 1) * 8;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx - t.faceX * 14, by - t.faceY * 14);
      ctx.stroke();
    }
  }

  // Hidden in the hay: the mound covers the body, only the head shows.
  if (t.hidden) {
    ctx.fillStyle = '#e8c33a';
    ctx.beginPath();
    ctx.arc(t.x, t.y + 8, 20, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#123f16';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HIDDEN', t.x, t.y - 30);
  }
}

function drawHud(ctx, world, game) {
  const t = world.turkey;
  // Top bar.
  ctx.fillStyle = 'rgba(20,16,10,0.82)';
  ctx.fillRect(0, 0, VIEW_W, 54);
  // Hearts.
  for (let i = 0; i < 3; i += 1) {
    ctx.fillStyle = i < t.lives ? '#e63946' : 'rgba(255,255,255,0.25)';
    ctx.font = '22px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('♥', 18 + i * 28, 36);
  }
  // Score.
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(`SCORE ${world.score.toLocaleString('en-US')}`, 120, 37);
  // Stage + progress dots.
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${world.stage.name}  •  ${world.stage.tag.split('—')[1]?.trim() || ''}`, VIEW_W / 2, 24);
  for (let i = 0; i < 3; i += 1) {
    ctx.fillStyle = i < world.stageIndex ? '#7ee787' : i === world.stageIndex ? '#ffd166' : 'rgba(255,255,255,0.3)';
    ctx.beginPath();
    ctx.arc(VIEW_W / 2 - 24 + i * 24, 42, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  // Distance, time, corn.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 17px system-ui, sans-serif';
  const metres = Math.floor(t.distancePx / 10);
  const mm = String(Math.floor(world.time / 60)).padStart(2, '0');
  const ss = String(Math.floor(world.time % 60)).padStart(2, '0');
  const gate = world.gateOpen ? 'GATE OPEN' : `GATE ${world.stageCorn}/${world.stage.gateCorn}`;
  ctx.fillText(`${metres} m   ${mm}:${ss}   CORN ${world.cornCollected}   ${gate}`, VIEW_W - 18, 37);
  ctx.textAlign = 'left';

  // Dash stamina.
  ctx.fillStyle = 'rgba(20,16,10,0.7)';
  roundRect(ctx, 18, VIEW_H - 40, 180, 22, 6);
  ctx.fill();
  ctx.fillStyle = t.stamina > 0.25 ? '#7ee787' : '#e63946';
  roundRect(ctx, 22, VIEW_H - 36, 172 * t.stamina, 14, 4);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText('DASH [SPACE]', 22, VIEW_H - 45);

  // Spotted banner.
  if (world.spotted) {
    const blink = Math.floor(game.time * 6) % 2 === 0;
    ctx.fillStyle = blink ? '#c81e1e' : '#8f1414';
    roundRect(ctx, VIEW_W / 2 - 130, 66, 260, 34, 8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SPOTTED! RUN!', VIEW_W / 2, 90);
    ctx.textAlign = 'left';
  }

  // Stage banner.
  if (world.bannerTime > 0) {
    ctx.fillStyle = `rgba(20,16,10,${Math.min(0.85, world.bannerTime)})`;
    ctx.fillRect(0, VIEW_H / 2 - 46, VIEW_W, 92);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 40px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(world.stage.name, VIEW_W / 2, VIEW_H / 2 - 4);
    ctx.fillStyle = '#fff';
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText(world.stage.tag, VIEW_W / 2, VIEW_H / 2 + 26);
    ctx.textAlign = 'left';
  }

  // Controls hint.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('WASD / arrows move  •  SPACE dash  •  hide in hay  •  P pause  •  M mute', VIEW_W - 18, VIEW_H - 16);
  ctx.textAlign = 'left';
}

function drawTitle(ctx, game) {
  const { world } = game;
  drawWorld(ctx, world, game);
  ctx.fillStyle = 'rgba(20,12,6,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.fillText('GOBBLE RUN', VIEW_W / 2, 190);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('Escape the Thanksgiving Table', VIEW_W / 2, 232);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9b0';
  const lines = [
    'You are the turkey. The farmer is coming for you.',
    'Dodge his carving knives, slip past the oven, and reach the forest gate.',
    'Hide in the haystacks when he looks your way. Corn opens the exit gate. Dashing is life.',
    '',
    'WASD / arrows to move  •  SPACE to dash  •  click to walk there',
    '3 stages: Farmyard → Barn → Kitchen. 3 lives. No dinner for you.',
  ];
  lines.forEach((l, i) => ctx.fillText(l, VIEW_W / 2, 300 + i * 30));
  const pulse = 0.6 + 0.4 * Math.sin(game.time * 4);
  ctx.fillStyle = `rgba(126, 231, 135, ${pulse})`;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('PRESS ENTER OR CLICK TO PLAY', VIEW_W / 2, 540);
  if (game.best > 0) {
    ctx.fillStyle = '#fff';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText(`Best score: ${game.best.toLocaleString('en-US')}`, VIEW_W / 2, 580);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('A Thanksgiving escape • keyboard + mouse • sound on for the full gobble', VIEW_W / 2, 660);
  ctx.textAlign = 'left';
}

function drawEnd(ctx, game, escaped) {
  const { world } = game;
  drawWorld(ctx, world, game);
  ctx.fillStyle = escaped ? 'rgba(10,40,14,0.78)' : 'rgba(60,8,8,0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = escaped ? '#7ee787' : '#ff6b6b';
  ctx.font = 'bold 76px system-ui, sans-serif';
  ctx.fillText(escaped ? 'ESCAPED!' : 'CAUGHT!', VIEW_W / 2, 200);
  ctx.fillStyle = '#fff';
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText(
    escaped
      ? 'You made it to the forest. No Thanksgiving dinner this year.'
      : 'The farmer got you... Thanksgiving dinner is served.',
    VIEW_W / 2,
    248,
  );
  const t = world.turkey;
  const metres = Math.floor(t.distancePx / 10);
  const mm = String(Math.floor(world.time / 60)).padStart(2, '0');
  const ss = String(Math.floor(world.time % 60)).padStart(2, '0');
  const rows = [
    ['FINAL SCORE', world.score.toLocaleString('en-US')],
    ['DISTANCE RUN', `${metres} m`],
    ['TIME', `${mm}:${ss}`],
    ['CORN COLLECTED', `${world.cornCollected}`],
    ['NEAR MISSES', `${world.nearMisses}`],
    ['STAGES CLEARED', `${world.stageClears} / 3`],
  ];
  ctx.font = 'bold 20px system-ui, sans-serif';
  rows.forEach(([label, value], i) => {
    const y = 310 + i * 38;
    ctx.fillStyle = '#ffd166';
    ctx.textAlign = 'right';
    ctx.fillText(label, VIEW_W / 2 - 20, y);
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'left';
    ctx.fillText(value, VIEW_W / 2 + 20, y);
  });
  const pulse = 0.6 + 0.4 * Math.sin(game.time * 4);
  ctx.fillStyle = `rgba(126, 231, 135, ${pulse})`;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PRESS R TO PLAY AGAIN', VIEW_W / 2, 580);
  ctx.textAlign = 'left';
}

export function drawWorld(ctx, world, game) {
  drawGround(ctx, world);
  drawExit(ctx, world);
  drawObstacles(ctx, world);
  drawHaystacks(ctx, world);
  drawPickups(ctx, world, game.time);
  drawOven(ctx, world, game.time);
  drawKnives(ctx, world);
  drawFarmer(ctx, world);
  drawTurkey(ctx, world, game.time);
}

export function render(ctx, game) {
  const { screen, world } = game;
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (screen === 'title') {
    drawTitle(ctx, game);
    return;
  }
  if (screen === 'escaped') {
    drawEnd(ctx, game, true);
    return;
  }
  if (screen === 'caught') {
    drawEnd(ctx, game, false);
    return;
  }
  drawWorld(ctx, world, game);
  drawHud(ctx, world, game);
  if (screen === 'paused') {
    ctx.fillStyle = 'rgba(20,16,10,0.7)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 48px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2 - 8);
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('Press P to resume', VIEW_W / 2, VIEW_H / 2 + 30);
    ctx.textAlign = 'left';
  }
}
