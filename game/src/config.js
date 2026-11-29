// Ember Clash — tuning constants and fighter definitions.
// One clear job: every number the game balances on lives here.
export const CANVAS_W = 1280;
export const CANVAS_H = 720;
export const GROUND_Y = 620;
export const GRAVITY = 0.55;
export const WALK_SPEED = 3.4;
export const DASH_SPEED = 9.5;
export const JUMP_VEL = -13.5;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const STAGE_LEFT = 70;
export const STAGE_RIGHT = CANVAS_W - 70;
export const METER_MAX = 100;
export const SPECIAL_COST = 50;
export const SUPER_COST = 100;
export const HITSTOP_LIGHT = 3;
export const HITSTOP_HEAVY = 5;

// Fighter definitions: silhouette, colour and body plan per fighter.
// Kai is the broad ember brawler; Rin is the agile storm kicker.
export const FIGHTERS = {
  kai: {
    id: 'kai',
    name: 'KAI',
    title: 'Ember Brawler',
    body: '#c33d1e',
    trim: '#ff8c2e',
    skin: '#f2c79b',
    hair: '#ff5a1f',
    pants: '#5a1f16',
    sash: '#ffc23d',
    height: 168,
    width: 62,
    speed: 3.1,
    jump: -13.0,
    hp: 100,
  },
  rin: {
    id: 'rin',
    name: 'RIN',
    title: 'Storm Kicker',
    body: '#0f7d8c',
    trim: '#4de3d1',
    skin: '#f6d3a8',
    hair: '#123a6b',
    pants: '#0d2f4a',
    sash: '#7fe7ff',
    height: 158,
    width: 50,
    speed: 3.8,
    jump: -14.2,
    hp: 100,
  },
};
