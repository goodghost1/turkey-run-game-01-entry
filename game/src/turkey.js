// The turkey: walk, dash, hide in hay, take hits. Movement only —
// the world decides what a hit means.
import { TURKEY, VIEW_W, VIEW_H, WALL } from './config.js';
import { clampToArena, moveCircle } from './physics.js';

export function createTurkey(x, y) {
  return {
    x,
    y,
    radius: TURKEY.radius,
    faceX: 1,
    faceY: 0,
    moving: false,
    dashing: false,
    dashTime: 0,
    dashCooldown: 0,
    stamina: 1,
    lives: TURKEY.lives,
    invuln: 0,
    hidden: false,
    distancePx: 0,
    stepPhase: 0,
  };
}

// Returns true when a dash started this step (for the sound).
export function stepTurkey(turkey, input, world, dt, sounds) {
  let dashStarted = false;
  turkey.invuln = Math.max(0, turkey.invuln - dt);
  turkey.dashCooldown = Math.max(0, turkey.dashCooldown - dt);
  if (!turkey.dashing) {
    turkey.stamina = Math.min(1, turkey.stamina + dt * 0.25);
  }

  // Dash: a short burst, faster than the farmer's chase.
  if (input.dash && turkey.dashCooldown <= 0 && turkey.stamina > 0.25 && !turkey.dashing) {
    turkey.dashing = true;
    turkey.dashTime = TURKEY.dashTime;
    turkey.dashCooldown = TURKEY.dashCooldown;
    turkey.stamina = Math.max(0, turkey.stamina - 0.35);
    dashStarted = true;
    if (sounds) sounds.dash();
  }
  if (turkey.dashing) {
    turkey.dashTime -= dt;
    if (turkey.dashTime <= 0) turkey.dashing = false;
  }

  // Desired direction: keys first, else the mouse walk target.
  let dx = input.moveX;
  let dy = input.moveY;
  if (dx === 0 && dy === 0 && input.target) {
    const tx = input.target.x - turkey.x;
    const ty = input.target.y - turkey.y;
    const d = Math.hypot(tx, ty);
    if (d > 10) {
      dx = tx / d;
      dy = ty / d;
    } else {
      input.target = null;
    }
  }
  const speed = turkey.dashing ? TURKEY.dashSpeed : TURKEY.walk;
  if (dx !== 0 || dy !== 0) {
    turkey.faceX = dx;
    turkey.faceY = dy;
  }
  const ox = turkey.x;
  const oy = turkey.y;
  moveCircle(turkey, dx * speed * dt, dy * speed * dt, world, VIEW_W, VIEW_H, WALL);
  const moved = Math.hypot(turkey.x - ox, turkey.y - oy);
  turkey.distancePx += moved;
  turkey.moving = moved > 0.01;
  if (turkey.moving) {
    turkey.stepPhase += dt * (turkey.dashing ? 22 : 12);
  }

  // Hidden while buried in a haystack: the farmer cannot see the turkey.
  turkey.hidden = false;
  for (const h of world.haystacks) {
    if (Math.hypot(turkey.x - h.x, turkey.y - h.y) < h.r * 0.75) {
      turkey.hidden = true;
      break;
    }
  }
  return dashStarted;
}

// A hit lands only outside the invulnerability window. Returns true
// when a life was actually lost.
export function damageTurkey(turkey, sounds) {
  if (turkey.invuln > 0) return false;
  turkey.lives -= 1;
  turkey.invuln = TURKEY.invulnTime;
  if (sounds) sounds.thud();
  return true;
}
