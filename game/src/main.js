// Gobble Run: a turkey escapes becoming Thanksgiving dinner.
// Top-down chase across three stages — Farmyard, Barn, Kitchen —
// chased by the farmer, dodging his carving knives and the oven,
// hiding in haystacks, until the forest gate. Keyboard and mouse,
// offline, deterministic from a seed.
import { VIEW_W, VIEW_H, STEP } from './config.js';
import { createWorld, stepWorld } from './world.js';
import { render } from './render.js';
import { createInput } from './input.js';
import { createSoundBank } from './audio.js';
import { createAutopilot } from './autopilot.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');

const sounds = createSoundBank();
const input = createInput(canvas);
const autopilot = createAutopilot();

const game = {
  screen: 'title',
  world: createWorld(1),
  time: 0,
  best: 0,
  shot: null,
};
try {
  game.best = Number(window.localStorage.getItem('gobble-run-best') || 0) || 0;
} catch {
  game.best = 0;
}

function saveBest() {
  if (game.world.score > game.best) {
    game.best = game.world.score;
    try {
      window.localStorage.setItem('gobble-run-best', String(game.best));
    } catch {
      // Storage unavailable (private mode, sandbox): best is session-only.
    }
  }
}

function startRun() {
  game.world = createWorld(1);
  game.screen = 'playing';
  sounds.unlock();
  sounds.gobble();
}

function backToTitle() {
  game.world = createWorld(1);
  game.screen = 'title';
}

// Screenshot mode: ?shot=cover|chase|kitchen|escaped&seed=1 plays the
// real rules forward to that moment, then holds the frame still.
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
if (shotName === 'title') {
  // Title screen, over the farmyard: no staging, just the frame.
  game.world = createWorld(Number(params.get('seed') || 1));
  game.screen = 'title';
  render(ctx, game);
} else if (shotName) {
  const seed = Number(params.get('seed') || 1);
  game.world = createWorld(seed);
  const staged = stageShot(shotName, game.world);
  game.shot = staged;
  game.time = game.world.time;
  if (staged.screen === 'escaped') {
    game.screen = 'escaped';
    saveBest();
  } else if (staged.screen === 'caught') {
    game.screen = 'caught';
  } else {
    game.screen = 'playing';
  }
  render(ctx, game);
} else {
  // Title screen attract mode: the autopilot plays behind the title.
  let acc = 0;
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    game.time += dt;

    if (input.wasPressed('m') || input.wasPressed('M')) {
      sounds.toggleMute();
    }

    if (game.screen === 'title') {
      // The farm plays itself behind the title.
      acc += dt;
      while (acc >= STEP) {
        acc -= STEP;
        if (game.world.bannerTime <= 0) {
          stepWorld(game.world, autopilot.control(game.world), STEP, null);
        } else {
          stepWorld(game.world, { moveX: 0, moveY: 0, dash: false, target: null }, STEP, null);
        }
        if (game.world.caught || game.world.escaped) {
          game.world = createWorld(1);
        }
      }
      if (input.wasPressed('Enter') || input.consumeClick()) startRun();
    } else if (game.screen === 'playing') {
      if (input.wasPressed('p') || input.wasPressed('P') || input.wasPressed('Escape')) {
        game.screen = 'paused';
      } else {
        acc += dt;
        while (acc >= STEP) {
          acc -= STEP;
          input.poll();
          stepWorld(game.world, input.state, STEP, sounds);
          if (game.world.escaped) {
            game.screen = 'escaped';
            saveBest();
          } else if (game.world.caught) {
            game.screen = 'caught';
            saveBest();
          }
        }
      }
    } else if (game.screen === 'paused') {
      if (input.wasPressed('p') || input.wasPressed('P') || input.wasPressed('Escape')) {
        game.screen = 'playing';
      }
      if (input.wasPressed('r') || input.wasPressed('R')) startRun();
    } else if (game.screen === 'caught' || game.screen === 'escaped') {
      if (input.wasPressed('r') || input.wasPressed('R') || input.consumeClick()) startRun();
      if (input.wasPressed('Enter')) backToTitle();
    }

    render(ctx, game);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
