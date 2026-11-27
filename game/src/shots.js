// Screenshot staging: each named shot plays the real rules forward
// from a fresh world, steered by the autopilot, so the frame is what
// a real run looks like at that moment and the same seed always gives
// the same frame. The cover is a busy mid-chase state — farmer on
// the turkey's tail, knives in the air, score on the board — never
// minute zero.
import { STEP } from './config.js';
import { createAutopilot } from './autopilot.js';
import { stepWorld } from './world.js';

// Play forward until the shot's moment, or the safety cap.
export function stageShot(name, world) {
  const pilot = createAutopilot();
  const idle = { moveX: 0, moveY: 0, dash: false, target: null };
  let steps = 0;
  const maxSteps = name === 'escaped' ? 60 * 240 : 60 * 150;
  while (steps < maxSteps) {
    const ctl = world.bannerTime > 0 ? idle : pilot.control(world);
    stepWorld(world, ctl, STEP, null);
    steps += 1;
    if (world.caught) break;
    if (name === 'cover' && world.stageIndex === 1 && world.stageTime > 6) break;
    if (name === 'chase' && ((world.spotted && world.time > 3) || world.time > 12)) break;
    if (name === 'kitchen' && world.stageIndex === 2 && world.stageTime > 8) break;
    if (name === 'escaped' && world.escaped) break;
  }
  if (world.escaped) return { screen: 'escaped', steps };
  if (world.caught) return { screen: 'caught', steps };
  return { screen: 'playing', steps };
}
