// The world: stage layouts, the farmer's hunt, the carving knives,
// the oven, the pickups and the score. One step advances all of it
// by a fixed timestep, so a staged screenshot is reproducible.
import { VIEW_W, VIEW_H, WALL, STEP, STAGES, FARMER, KNIFE, SCORE, EXIT, OVEN } from './config.js';
import { makeRng } from './random.js';
import { clamp, dist, pushCircleOutOfRect, circleHitsRect, pointInRect, clampToArena, moveCircle } from './physics.js';
import { createTurkey, stepTurkey, damageTurkey } from './turkey.js';

export function createWorld(seed) {
  const world = {
    seed,
    stageIndex: 0,
    stage: STAGES[0],
    rng: makeRng(seed),
    turkey: null,
    farmer: null,
    obstacles: [],
    haystacks: [],
    corn: [],
    feathers: [],
    goldCorn: [],
    knives: [],
    falling: [],
    fallTimer: 1.2,
    exit: { x: EXIT.x, y: VIEW_H / 2 - EXIT.h / 2, w: EXIT.w, h: EXIT.h },
    oven: null,
    heat: null,
    score: 0,
    cornCollected: 0,
    stageCorn: 0,
    gateOpen: false,
    nearMisses: 0,
    time: 0,
    stageTime: 0,
    banner: '',
    bannerTime: 0,
    spotted: false,
    escaped: false,
    caught: false,
    stageClears: 0,
  };
  buildStage(world, 0);
  return world;
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function buildStage(world, index) {
  const def = STAGES[index];
  const rng = makeRng(world.seed + index * 7919);
  world.stageIndex = index;
  world.stage = def;
  world.rng = rng;
  world.obstacles = [];
  world.haystacks = [];
  world.corn = [];
  world.feathers = [];
  world.goldCorn = [];
  world.knives = [];
  world.falling = [];
  world.fallTimer = 1.2;
  world.stageTime = 0;
  world.stageCorn = 0;
  world.gateOpen = false;
  world.exit = { x: EXIT.x, y: rng.range(160, VIEW_H - 160 - EXIT.h), w: EXIT.w, h: EXIT.h };

  const startZone = { x: 40, y: 260, w: 220, h: 200 };
  const exitZone = { x: VIEW_W - 180, y: 0, w: 180, h: VIEW_H };
  const clearOf = (r) => !rectsOverlap(r, startZone) && !rectsOverlap(r, exitZone);

  // Crates and fences: solid cover to break the farmer's line of sight.
  let placed = 0;
  let tries = 0;
  while (placed < def.crates + def.fences && tries < 120) {
    tries += 1;
    const fence = placed >= def.crates;
    const w = fence ? (rng.chance(0.5) ? 130 : 16) : rng.range(46, 72);
    const h = fence ? (w === 16 ? 130 : 16) : rng.range(46, 72);
    const r = { x: rng.range(280, VIEW_W - 320), y: rng.range(90, VIEW_H - 90 - h), w, h, fence };
    if (!clearOf(r)) continue;
    if (world.obstacles.some((o) => rectsOverlap({ x: r.x - 24, y: r.y - 24, w: r.w + 48, h: r.h + 48 }, o))) continue;
    world.obstacles.push(r);
    placed += 1;
  }

  // Haystacks: hide in these and the farmer loses you.
  for (let i = 0; i < def.haystacks; i += 1) {
    for (let t = 0; t < 30; t += 1) {
      const h = { x: rng.range(320, VIEW_W - 320), y: rng.range(110, VIEW_H - 110), r: rng.range(42, 56) };
      const r = { x: h.x - h.r, y: h.y - h.r, w: h.r * 2, h: h.r * 2 };
      if (!clearOf(r)) continue;
      if (world.haystacks.some((o) => dist(h.x, h.y, o.x, o.y) < h.r + o.r + 40)) continue;
      if (world.obstacles.some((o) => rectsOverlap(r, o))) continue;
      world.haystacks.push(h);
      break;
    }
  }

  // Pickups, kept out of solid cover.
  function scatter(count, list, radius) {
    for (let i = 0; i < count; i += 1) {
      for (let t = 0; t < 40; t += 1) {
        const p = { x: rng.range(300, VIEW_W - 160), y: rng.range(90, VIEW_H - 90), r: radius, taken: false, bob: rng.range(0, 6.28) };
        if (world.obstacles.some((o) => pointInRect(p.x, p.y, { x: o.x - 14, y: o.y - 14, w: o.w + 28, h: o.h + 28 }))) continue;
        if (world.haystacks.some((h) => dist(p.x, p.y, h.x, h.y) < h.r + 10)) continue;
        list.push(p);
        break;
      }
    }
  }
  scatter(def.corn, world.corn, 12);
  scatter(def.feathers, world.feathers, 10);
  scatter(def.goldCorn, world.goldCorn, 13);

  // The oven (kitchen only): solid, with a heat zone at its door.
  if (def.oven) {
    world.oven = { x: OVEN.x, y: OVEN.y, w: OVEN.w, h: OVEN.h };
    world.heat = { x: OVEN.x - 90, y: OVEN.y + 30, w: 90, h: OVEN.h - 60 };
  } else {
    world.oven = null;
    world.heat = null;
  }

  // The farmer patrols the middle of the stage.
  world.farmer = {
    x: rng.range(760, 940),
    y: rng.range(220, 500),
    radius: FARMER.radius,
    face: Math.PI,
    state: 'patrol',
    waypoint: 0,
    waypoints: [
      { x: 480, y: 170 },
      { x: 880, y: 170 },
      { x: 880, y: 550 },
      { x: 480, y: 550 },
    ].map((w) => ({ x: w.x + rng.range(-50, 50), y: w.y + rng.range(-40, 40) })),
    throwTimer: 1.5,
    loseTimer: 0,
    searchTimer: 0,
    lastSeen: { x: 0, y: 0 },
    telegraph: 0,
    pendingThrow: false,
    calm: 0,
    slideT: 0,
    slideX: 0,
    slideY: 0,
    slideSign: 1,
    heatTick: 0,
  };

  if (!world.turkey) {
    world.turkey = createTurkey(96, VIEW_H / 2);
  } else {
    world.turkey.x = 96;
    world.turkey.y = VIEW_H / 2;
    world.turkey.invuln = 1.0;
  }
  world.banner = index === 0 ? '' : `${def.name} — ${def.tag}`;
  world.bannerTime = index === 0 ? 0 : 2.0;
}

function farmerCanSee(farmer, turkey) {
  if (turkey.hidden) return false;
  const d = dist(farmer.x, farmer.y, turkey.x, turkey.y);
  if (d > FARMER.visionRange) return false;
  const want = Math.atan2(turkey.y - farmer.y, turkey.x - farmer.x);
  let diff = want - farmer.face;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return Math.abs(diff) < FARMER.visionCone / 2 + 0.35;
}

function moveToward(body, tx, ty, speed, dt, world) {
  const dx = tx - body.x;
  const dy = ty - body.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) return true;
  let ux = dx / d;
  let uy = dy / d;
  // Sliding: when a crate blocks the straight line, blend in a
  // perpendicular push for a short while to walk around its corner,
  // alternating sides each time it gets stuck again.
  if (body.slideT > 0) {
    body.slideT -= dt;
    const s = 1.2;
    const len = Math.hypot(ux + body.slideX * s, uy + body.slideY * s) || 1;
    ux = (ux + body.slideX * s) / len;
    uy = (uy + body.slideY * s) / len;
  }
  const step = Math.min(d, speed * dt);
  const ox = body.x;
  const oy = body.y;
  moveCircle(body, ux * step, uy * step, world, VIEW_W, VIEW_H, WALL);
  const moved = Math.hypot(body.x - ox, body.y - oy);
  if (moved < step * 0.4 && body.slideT <= 0) {
    body.slideSign = -(body.slideSign || 1);
    body.slideX = -uy * body.slideSign;
    body.slideY = ux * body.slideSign;
    body.slideT = 0.7;
  }
  return d - step < 4;
}

function stepFarmer(world, dt, sounds) {
  const f = world.farmer;
  const t = world.turkey;
  if (f.calm > 0) f.calm -= dt;
  const sees = f.calm <= 0 && farmerCanSee(f, t);

  if (sees) {
    f.lastSeen = { x: t.x, y: t.y };
    f.loseTimer = 0;
    if (f.state !== 'chase') {
      f.state = 'chase';
      if (sounds) sounds.alarm();
    }
  } else if (f.state === 'chase') {
    f.loseTimer += dt;
    if (f.loseTimer > 1.2) {
      f.state = 'search';
      f.searchTimer = FARMER.searchTime;
    }
  }

  // The throw is telegraphed first: the knife leaves only when the
  // wind-up ends, so the turkey has a fair window to dodge.
  if (f.pendingThrow) {
    f.telegraph -= dt;
    if (f.telegraph <= 0) {
      f.pendingThrow = false;
      if (sounds) sounds.whoosh();
      const aim = Math.atan2(t.y - f.y, t.x - f.x);
      world.knives.push({
        x: f.x + Math.cos(aim) * (f.radius + 10),
        y: f.y + Math.sin(aim) * (f.radius + 10),
        radius: KNIFE.radius,
        vx: Math.cos(aim) * FARMER.knifeSpeed,
        vy: Math.sin(aim) * FARMER.knifeSpeed,
        angle: aim,
        spin: 9,
        nearMissed: false,
        dead: false,
      });
    }
  }

  if (f.state === 'patrol') {
    const wp = f.waypoints[f.waypoint];
    if (moveToward(f, wp.x, wp.y, FARMER.patrolSpeed, dt, world)) {
      f.waypoint = (f.waypoint + 1) % f.waypoints.length;
    }
  } else if (f.state === 'chase') {
    moveToward(f, t.x, t.y, FARMER.chaseSpeed, dt, world);
    // Wind up a knife throw: the blade leaves when the telegraph ends.
    f.throwTimer -= dt;
    if (f.throwTimer <= 0 && !f.pendingThrow) {
      f.throwTimer = FARMER.throwEvery;
      f.telegraph = FARMER.throwTelegraph;
      f.pendingThrow = true;
    }
    // Caught: a touch costs a life and the farmer walks off, giving
    // the turkey a few calm seconds before he can spot it again.
    if (dist(f.x, f.y, t.x, t.y) < f.radius + t.radius - 2) {
      if (damageTurkey(t, sounds)) {
        const a = Math.atan2(t.y - f.y, t.x - f.x);
        t.x += Math.cos(a) * 70;
        t.y += Math.sin(a) * 70;
        clampToArena(t, VIEW_W, VIEW_H, WALL);
        f.state = 'return';
        f.loseTimer = 0;
        f.calm = 3.0;
      }
    }
  } else if (f.state === 'search') {
    f.searchTimer -= dt;
    f.face += dt * 2.4;
    if (moveToward(f, f.lastSeen.x, f.lastSeen.y, FARMER.patrolSpeed, dt, world)) {
      // Stand and look around at the last seen spot.
    }
    if (f.searchTimer <= 0) f.state = 'return';
  } else if (f.state === 'return') {
    let best = 0;
    let bestD = Infinity;
    f.waypoints.forEach((w, i) => {
      const d = dist(f.x, f.y, w.x, w.y);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    if (moveToward(f, f.waypoints[best].x, f.waypoints[best].y, FARMER.patrolSpeed, dt, world)) {
      f.waypoint = best;
      f.state = 'patrol';
    }
  }
  world.spotted = f.state === 'chase';
}

function stepKnives(world, dt, sounds) {
  const t = world.turkey;
  for (const k of world.knives) {
    k.x += k.vx * dt;
    k.y += k.vy * dt;
    k.angle += k.spin * dt;
    // Near miss: a blade that whistles past is worth points.
    const d = dist(k.x, k.y, t.x, t.y);
    if (!k.nearMissed && d < 52 && d > t.radius + KNIFE.radius) {
      k.nearMissed = true;
      world.score += SCORE.nearMiss;
      world.nearMisses += 1;
    }
    if (d < t.radius + KNIFE.radius - 2) {
      if (damageTurkey(t, sounds)) k.dead = true;
    }
    if (k.x < WALL || k.x > VIEW_W - WALL || k.y < WALL || k.y > VIEW_H - WALL) k.dead = true;
    for (const o of world.obstacles) {
      if (circleHitsRect(k, o)) {
        k.dead = true;
        break;
      }
    }
  }
  world.knives = world.knives.filter((k) => !k.dead);

  // Kitchen: knives rain from the ceiling, telegraphed by a shadow.
  if (world.stage.fallingKnives) {
    world.fallTimer -= dt;
    if (world.fallTimer <= 0) {
      world.fallTimer = world.rng.range(1.8, 2.6);
      world.falling.push({
        x: world.rng.range(200, VIEW_W - 200),
        y: 130,
        state: 'telegraph',
        t: KNIFE.fallTelegraph,
        dead: false,
      });
    }
  }
  for (const k of world.falling) {
    if (k.state === 'telegraph') {
      k.t -= dt;
      if (k.t <= 0) {
        k.state = 'falling';
        if (sounds) sounds.whoosh();
      }
    } else if (k.state === 'falling') {
      k.y += 620 * dt;
      if (k.y >= 620) {
        k.y = 620;
        k.state = 'stuck';
        k.t = KNIFE.stickTime;
        if (dist(k.x, k.y, t.x, t.y) < 30) damageTurkey(t, sounds);
      }
    } else {
      k.t -= dt;
      if (k.t <= 0) k.dead = true;
    }
  }
  world.falling = world.falling.filter((k) => !k.dead);
}

function stepPickups(world, sounds) {
  const t = world.turkey;
  function take(list, points, onTake) {
    for (const p of list) {
      if (p.taken) continue;
      if (dist(p.x, p.y, t.x, t.y) < 26) {
        p.taken = true;
        world.score += points;
        onTake();
      }
    }
  }
  take(world.corn, SCORE.corn, () => {
    world.cornCollected += 1;
    world.stageCorn += 1;
    if (sounds) sounds.pickup();
    // The gate opens once the stage's corn quota is met.
    if (!world.gateOpen && world.stageCorn >= world.stage.gateCorn) {
      world.gateOpen = true;
      world.banner = 'GATE OPEN — RUN!';
      world.bannerTime = 1.5;
      if (sounds) sounds.stageClear();
    }
  });
  take(world.feathers, SCORE.feather, () => {
    if (sounds) sounds.pickup();
  });
  take(world.goldCorn, SCORE.goldCorn, () => {
    if (sounds) sounds.goldPickup();
  });
}

export function stepWorld(world, input, dt, sounds) {
  if (world.escaped || world.caught) return;
  if (world.bannerTime > 0) {
    world.bannerTime -= dt;
    return;
  }
  world.time += dt;
  world.stageTime += dt;

  stepTurkey(world.turkey, input, world, dt, sounds);
  stepFarmer(world, dt, sounds);
  stepKnives(world, dt, sounds);
  stepPickups(world, sounds);

  // The oven's heat: standing in front of the open door burns.
  const t = world.turkey;
  if (world.heat && pointInRect(t.x, t.y, world.heat)) {
    world.farmer.heatTick -= dt;
    if (world.farmer.heatTick <= 0) {
      world.farmer.heatTick = 1.0;
      if (damageTurkey(t, sounds)) {
        t.y -= 60;
        clampToArena(t, VIEW_W, VIEW_H, WALL);
      }
    }
  }

  // Distance pays: every metre run is worth points.
  const metres = Math.floor(t.distancePx / 10);
  const earned = metres * SCORE.perMetre;
  const prev = world.distanceScore || 0;
  if (earned > prev) {
    world.score += earned - prev;
    world.distanceScore = earned;
  }

  // Caught: out of lives.
  if (t.lives <= 0) {
    world.caught = true;
    if (sounds) sounds.caught();
    return;
  }

  // Reached the open exit gate: clear the stage, or escape for good.
  if (world.gateOpen && t.x + t.radius > world.exit.x && t.y > world.exit.y && t.y < world.exit.y + world.exit.h) {
    const bonus = SCORE.stageClear + Math.max(0, SCORE.stageTimeBonus - Math.floor(world.stageTime) * 2);
    world.score += bonus;
    world.stageClears += 1;
    if (sounds) sounds.stageClear();
    if (world.stageIndex >= STAGES.length - 1) {
      world.escaped = true;
      if (sounds) sounds.fanfare();
    } else {
      buildStage(world, world.stageIndex + 1);
    }
  }
}
