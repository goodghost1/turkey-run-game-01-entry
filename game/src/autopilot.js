// The staging pilot: plays the real rules forward so a screenshot
// shows a genuine mid-run state, never a posed frame. It picks a goal
// — the exit, the nearest corn while the gate is locked, away from
// the farmer while chased, a haystack to vanish in — then steers
// around solid cover on the way there, the same decisions a good
// player makes.
import { VIEW_W, VIEW_H } from './config.js';
import { dist } from './physics.js';

function norm(x, y) {
  const d = Math.hypot(x, y) || 1;
  return [x / d, y / d];
}

function segSeg(x1, y1, x2, y2, x3, y3, x4, y4) {
  const d1 = (x4 - x3) * (y1 - y3) - (y4 - y3) * (x1 - x3);
  const d2 = (x4 - x3) * (y2 - y3) - (y4 - y3) * (x2 - x3);
  const d3 = (x2 - x1) * (y3 - y1) - (y2 - y1) * (x3 - x1);
  const d4 = (x2 - x1) * (y4 - y1) - (y2 - y1) * (x4 - x1);
  return (d1 > 0) !== (d2 > 0) && (d3 > 0) !== (d4 > 0);
}

function segmentHitsRect(ax, ay, bx, by, r, margin) {
  const x0 = r.x - margin;
  const y0 = r.y - margin;
  const x1 = r.x + r.w + margin;
  const y1 = r.y + r.h + margin;
  if (ax >= x0 && ax <= x1 && ay >= y0 && ay <= y1) return true;
  if (bx >= x0 && bx <= x1 && by >= y0 && by <= y1) return true;
  return (
    segSeg(ax, ay, bx, by, x0, y0, x1, y0) ||
    segSeg(ax, ay, bx, by, x1, y0, x1, y1) ||
    segSeg(ax, ay, bx, by, x1, y1, x0, y1) ||
    segSeg(ax, ay, bx, by, x0, y1, x0, y0)
  );
}

// Steer around solid cover: if the straight line to the goal crosses
// a crate or the oven, aim at the corner of the first blocker that
// keeps the trip shortest, instead of pushing into its face.
function avoidObstacles(t, goal, world) {
  const solids = [...world.obstacles];
  if (world.oven) solids.push(world.oven);
  for (const r of solids) {
    if (!segmentHitsRect(t.x, t.y, goal.x, goal.y, r, 24)) continue;
    const m = 26;
    const corners = [
      { x: r.x - m, y: r.y - m },
      { x: r.x + r.w + m, y: r.y - m },
      { x: r.x + r.w + m, y: r.y + r.h + m },
      { x: r.x - m, y: r.y + r.h + m },
    ];
    let best = corners[0];
    let bestCost = Infinity;
    for (const c of corners) {
      const cost = dist(t.x, t.y, c.x, c.y) + dist(c.x, c.y, goal.x, goal.y);
      if (cost < bestCost) {
        bestCost = cost;
        best = c;
      }
    }
    return best;
  }
  return goal;
}

export function createAutopilot() {
  let stuckTimer = 0;
  let lastX = 0;
  let lastY = 0;
  let unstickSide = 1;

  return {
    control(world) {
      const t = world.turkey;
      const f = world.farmer;
      const exit = { x: world.exit.x - 10, y: world.exit.y + world.exit.h / 2 };
      const [ex, ey] = norm(exit.x - t.x, exit.y - t.y);

      const farmerD = dist(t.x, t.y, f.x, f.y);
      const chasing = f.state === 'chase';
      let dash = false;
      let goal = { ...exit };
      let holdStill = false;

      // Stuck detection: barely moved in 2 seconds of play — sidestep.
      if (dist(t.x, t.y, lastX, lastY) < 4) {
        stuckTimer += 1 / 60;
        if (stuckTimer > 2) {
          unstickSide = -unstickSide;
          stuckTimer = 0;
        }
      } else {
        stuckTimer = 0;
      }
      lastX = t.x;
      lastY = t.y;

      if (chasing) {
        // Flee: mostly away from the farmer, but slide sideways past
        // him instead of backing straight into a wall, and keep a
        // strong pull toward the exit so the run still makes progress
        // instead of cornering itself.
        const [ax, ay] = norm(t.x - f.x, t.y - f.y);
        let px = -ay;
        let py = ax;
        if (px * ex + py * ey < 0) {
          px = -px;
          py = -py;
        }
        const fx = ax * 0.6 + px * 0.8 + ex * 0.8;
        const fy = ay * 0.6 + py * 0.8 + ey * 0.8;
        goal = { x: t.x + fx * 100, y: t.y + fy * 100 };
        if (farmerD < 280) dash = true;
        // A haystack nearby is the best escape: dive in and vanish.
        // Keep steering until actually inside it — stopping short
        // of the hidden radius leaves the turkey standing in the open.
        let bestHay = null;
        let bestHayD = 190;
        for (const h of world.haystacks) {
          const d = dist(t.x, t.y, h.x, h.y);
          if (d < bestHayD) {
            bestHayD = d;
            bestHay = h;
          }
        }
        if (bestHay && farmerD < 240) {
          if (bestHayD < bestHay.r * 0.7) {
            holdStill = true;
          } else {
            goal = { x: bestHay.x, y: bestHay.y };
          }
        }
      } else if (farmerD < 260) {
        // Not chasing yet, but close: sidestep around him while
        // still making for the exit.
        const [ax, ay] = norm(t.x - f.x, t.y - f.y);
        goal = { x: t.x + (ax * 0.7 + ex * 0.8) * 100, y: t.y + (ay * 0.7 + ey * 0.8) * 100 };
      } else if (!world.gateOpen) {
        // The gate is locked until the stage's corn quota is met:
        // hunt the nearest corn first.
        let best = null;
        let bestD = Infinity;
        for (const c of [...world.corn, ...world.goldCorn]) {
          if (c.taken) continue;
          const d = dist(t.x, t.y, c.x, c.y);
          if (d < bestD) {
            bestD = d;
            best = c;
          }
        }
        if (best) goal = { x: best.x, y: best.y };
      } else {
        // Gate open: corn roughly on the way is worth the detour.
        let bestCorn = null;
        let bestScore = 0;
        for (const c of [...world.corn, ...world.goldCorn]) {
          if (c.taken) continue;
          const d = dist(t.x, t.y, c.x, c.y);
          if (d > 170) continue;
          const toCorn = Math.atan2(c.y - t.y, c.x - t.x);
          const toExit = Math.atan2(exit.y - t.y, exit.x - t.x);
          let diff = Math.abs(toCorn - toExit);
          if (diff > Math.PI) diff = Math.PI * 2 - diff;
          if (diff > 1.1) continue;
          const value = (c.r >= 13 ? 3 : 1) / (d + 20);
          if (value > bestScore) {
            bestScore = value;
            bestCorn = c;
          }
        }
        if (bestCorn) goal = { x: bestCorn.x, y: bestCorn.y };
      }

      if (holdStill) return { moveX: 0, moveY: 0, dash, target: null };

      // Route around solid cover, and out of the oven's heat and the
      // falling-knife shadows. Stay off the walls: a turkey pinned
      // to a wall has nowhere left to run.
      let waypoint = avoidObstacles(t, goal, world);
      let mx = waypoint.x - t.x;
      let my = waypoint.y - t.y;
      if (t.x < 110) mx += 90;
      // Never push off the right wall while running for the exit —
      // the gate is on that wall.
      if (t.x > VIEW_W - 110 && goal.x < 1200) mx -= 90;
      if (t.y < 110) my += 90;
      if (t.y > VIEW_H - 110) my -= 90;
      if (world.heat) {
        const hx = world.heat.x + world.heat.w / 2;
        const hy = world.heat.y + world.heat.h / 2;
        const d = dist(t.x, t.y, hx, hy);
        if (d < 150) {
          mx += ((t.x - hx) / (d || 1)) * 120;
          my += ((t.y - hy) / (d || 1)) * 120;
        }
      }
      for (const k of world.falling) {
        if (k.state !== 'telegraph') continue;
        const d = dist(t.x, t.y, k.x, 620);
        if (d < 70) {
          mx += ((t.x - k.x) / (d || 1)) * 120;
        }
      }
      // Unstick: push sideways when cornered.
      if (stuckTimer > 1) {
        mx += -ey * unstickSide * 80;
        my += ex * unstickSide * 80;
      }

      const len = Math.hypot(mx, my);
      if (len < 0.001) return { moveX: 0, moveY: 0, dash, target: null };
      return { moveX: mx / len, moveY: my / len, dash, target: null };
    },
  };
}
