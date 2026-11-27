// Game constants and stage definitions for Gobble Run.
// One place for every number the rules use, so tuning never hunts
// through the simulation files.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const STEP = 1 / 60;
export const WALL = 26;

// The turkey: walk is slower than the farmer's chase, the dash is
// faster — escaping is about spending the dash well.
export const TURKEY = {
  radius: 16,
  walk: 230,
  dashSpeed: 430,
  dashTime: 0.18,
  dashCooldown: 0.9,
  lives: 3,
  invulnTime: 2.0,
};

// The farmer: patrols his waypoints, chases when he spots the turkey,
// searches the last place he saw it, then goes back to patrol.
export const FARMER = {
  radius: 20,
  patrolSpeed: 118,
  chaseSpeed: 200,
  visionRange: 290,
  visionCone: 1.25,
  throwEvery: 3.0,
  throwTelegraph: 0.4,
  knifeSpeed: 300,
  searchTime: 2.0,
};

export const KNIFE = { radius: 7, fallTelegraph: 0.6, stickTime: 1.0 };

export const SCORE = {
  corn: 50,
  feather: 25,
  goldCorn: 150,
  nearMiss: 10,
  perMetre: 2,
  stageClear: 500,
  stageTimeBonus: 300,
};

// Three stages, farmyard to kitchen, then the forest gate.
export const STAGES = [
  {
    id: 'farmyard',
    name: 'FARMYARD',
    tag: 'Stage 1 of 3 — slip past the farmer',
    ground: '#c9a35c',
    groundDark: '#b28a45',
    wall: '#7a5230',
    accent: '#e07830',
    corn: 14,
    feathers: 5,
    haystacks: 4,
    crates: 6,
    fences: 4,
    gateCorn: 5,
    oven: false,
    fallingKnives: false,
    goldCorn: 1,
  },
  {
    id: 'barn',
    name: 'BARN',
    tag: 'Stage 2 of 3 — hide in the hay',
    ground: '#a8763e',
    groundDark: '#96682f',
    wall: '#6e3f22',
    accent: '#d8b13a',
    corn: 14,
    feathers: 6,
    haystacks: 5,
    crates: 8,
    fences: 3,
    gateCorn: 6,
    oven: false,
    fallingKnives: false,
    goldCorn: 1,
  },
  {
    id: 'kitchen',
    name: 'KITCHEN',
    tag: 'Stage 3 of 3 — dodge the oven and the knives',
    ground: '#b9b3a4',
    groundDark: '#a39c8a',
    wall: '#4a4640',
    accent: '#ff5a1f',
    corn: 12,
    feathers: 5,
    haystacks: 3,
    crates: 7,
    fences: 2,
    gateCorn: 6,
    oven: true,
    fallingKnives: true,
    goldCorn: 2,
  },
];

export const EXIT = { x: VIEW_W - 34, w: 22, h: 150 };
export const OVEN = { x: 880, y: 470, w: 300, h: 190 };
