// Tiny collision helpers shared by the turkey, the farmer and the
// knives: circle against the arena walls and against rectangles.
export function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

export function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

// Push a circle out of a rectangle. Returns true when they overlapped.
export function pushCircleOutOfRect(circle, rect) {
  const cx = clamp(circle.x, rect.x, rect.x + rect.w);
  const cy = clamp(circle.y, rect.y, rect.y + rect.h);
  const dx = circle.x - cx;
  const dy = circle.y - cy;
  const d2 = dx * dx + dy * dy;
  const r = circle.radius;
  if (d2 >= r * r) return false;
  if (d2 > 0.0001) {
    const d = Math.sqrt(d2);
    circle.x = cx + (dx / d) * r;
    circle.y = cy + (dy / d) * r;
  } else {
    // Centre inside the rectangle: push out along the smallest exit.
    const left = circle.x - rect.x;
    const right = rect.x + rect.w - circle.x;
    const top = circle.y - rect.y;
    const bottom = rect.y + rect.h - circle.y;
    const m = Math.min(left, right, top, bottom);
    if (m === left) circle.x = rect.x - r;
    else if (m === right) circle.x = rect.x + rect.w + r;
    else if (m === top) circle.y = rect.y - r;
    else circle.y = rect.y + rect.h + r;
  }
  return true;
}

export function circleHitsRect(circle, rect) {
  const cx = clamp(circle.x, rect.x, rect.x + rect.w);
  const cy = clamp(circle.y, rect.y, rect.y + rect.h);
  const dx = circle.x - cx;
  const dy = circle.y - cy;
  return dx * dx + dy * dy < circle.radius * circle.radius;
}

export function pointInRect(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

// Keep a circle inside the arena walls.
export function clampToArena(circle, w, h, wall) {
  circle.x = clamp(circle.x, wall + circle.radius, w - wall - circle.radius);
  circle.y = clamp(circle.y, wall + circle.radius, h - wall - circle.radius);
}

// Move a circle by (dx, dy) one axis at a time, resolving collisions
// after each axis: a body pushed diagonally into a crate slides along
// its edge instead of sticking to the corner.
export function moveCircle(body, dx, dy, world, w, h, wall) {
  body.x += dx;
  for (const o of world.obstacles) pushCircleOutOfRect(body, o);
  if (world.oven) pushCircleOutOfRect(body, world.oven);
  clampToArena(body, w, h, wall);
  body.y += dy;
  for (const o of world.obstacles) pushCircleOutOfRect(body, o);
  if (world.oven) pushCircleOutOfRect(body, world.oven);
  clampToArena(body, w, h, wall);
}
