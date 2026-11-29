// Ember Clash — screenshot staging.
// One clear job: given ?shot=<name>, freeze the game in one readable,
// deterministic frame so the screenshots are real renders of the game code.
import { GROUND_Y } from './config.js';

export function applyShot(game, name) {
  const c = game.combat;
  game.state = 'fight';
  game.shotMode = true;
  game.audio.enabled = false;
  c.hitstop = 0;
  c.shake = 0;
  c.flash = 0;
  c.projectiles = [];
  c.sparks = [];
  c.floaters = [];
  c.announce = '';
  c.announceSub = '';
  const p1 = game.p1, p2 = game.p2;

  if (name === 'title') {
    game.state = 'title';
    p1.reset(250, 1);
    p2.reset(1030, -1);
    p1.health = 100; p2.health = 100;
    return;
  }

  if (name === 'fight') {
    // Mid-exchange: Kai's heavy punch connecting on Rin, spark on impact.
    c.phase = 'fight';
    c.round = 1;
    c.timer = 47 * 60;
    p1.reset(560, 1);
    p2.reset(700, -1);
    p1.health = 72; p1.meter = 46;
    p2.health = 58; p2.meter = 62;
    p1.startAttack('heavy');
    p1.moveT = 10; // first active frame
    p2.state = 'hit';
    p2.stateT = 2;
    p2.flashT = 0; // keep Rin's teal colours readable in the frozen frame
    c.spawnSpark(672, GROUND_Y - 105, '#ffd23d', true);
    c.floaters.push({ x: 672, y: GROUND_Y - 165, t: 6, text: '11', color: '#ffffff' });
    return;
  }

  if (name === 'super') {
    // Kai's SUPER firing across the stage; Rin blocking behind a spark.
    c.phase = 'fight';
    c.round = 2;
    c.timer = 33 * 60;
    p1.reset(430, 1);
    p2.reset(920, -1);
    p1.health = 64; p1.meter = 0;
    p2.health = 81; p2.meter = 88;
    p1.wins = 1; p2.wins = 0;
    p1.startAttack('super');
    p1.moveT = 14;
    p1.projectileSpawned = true;
    c.projectiles.push({
      owner: p1, x: 640, y: GROUND_Y - 108, vx: 11,
      damage: 22, chip: 4, big: true, color: '#ff7a1f', t: 8,
    });
    p2.state = 'block';
    p2.blocking = true;
    p2.crouching = true;
    c.spawnSpark(878, GROUND_Y - 100, '#7fe7ff', true);
    c.floaters.push({ x: 878, y: GROUND_Y - 168, t: 6, text: 'BLOCK', color: '#7fe7ff' });
    c.flash = 4;
    return;
  }

  if (name === 'ko') {
    // Round over: Rin down, Kai in victory pose, K.O. banner up, pips 1-0.
    c.phase = 'roundEnd';
    c.phaseT = 40;
    c.round = 1;
    c.timer = 12 * 60;
    p1.reset(600, 1);
    p2.reset(760, -1);
    p1.health = 45; p1.meter = 30;
    p2.health = 0; p2.meter = 55;
    p1.wins = 1; p2.wins = 0;
    p1.state = 'win';
    p1.stateT = 10;
    p2.state = 'ko';
    p2.knockedDown = true;
    c.winner = p1;
    c.announce = 'K.O.';
    c.announceSub = 'KAI takes the round!';
    return;
  }

  // Unknown shot name: plain mid-fight frame.
  c.phase = 'fight';
  c.round = 1;
  c.timer = 55 * 60;
  p1.reset(480, 1);
  p2.reset(800, -1);
}
