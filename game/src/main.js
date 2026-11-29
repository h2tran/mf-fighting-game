// Ember Clash — game loop and state wiring.
// One clear job: own the canvas, the screens, the loop and the controllers.
import { CANVAS_W, CANVAS_H, FIGHTERS, ROUNDS_TO_WIN } from './config.js';
import { Fighter } from './fighter.js';
import { Combat } from './combat.js';
import { Input } from './input.js';
import { CPU } from './ai.js';
import { AudioFX } from './audio.js';
import { drawGame } from './render.js';
import { applyShot } from './shots.js';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.input = new Input(canvas);
    this.audio = new AudioFX();
    this.cpu = new CPU();
    this.mode = 'pvp'; // 'pvp' | 'cpu'
    this.state = 'title';
    this.buttons = [];
    this.shotMode = false;
    this.t = 0;
    this.p1 = new Fighter(FIGHTERS.kai, 430, 1, 'p1');
    this.p2 = new Fighter(FIGHTERS.rin, 850, -1, 'p2');
    this.combat = new Combat(this);
    this.combat.resetMatch();
  }

  startMatch(mode) {
    this.mode = mode;
    this.p1.wins = 0;
    this.p2.wins = 0;
    this.combat.resetMatch();
    this.combat.startRound();
    this.state = 'fight';
    this.audio.unlock();
    this.audio.fight();
  }

  swapFighters() {
    const a = this.p1, b = this.p2;
    this.p1 = new Fighter(FIGHTERS.rin, 430, 1, 'p1');
    this.p2 = new Fighter(FIGHTERS.kai, 850, -1, 'p2');
    this.p1.wins = a.wins; this.p2.wins = b.wins;
  }

  handleClick(click) {
    if (!click) return false;
    for (const b of this.buttons) {
      if (click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h) {
        if (b.action === 'pvp') this.startMatch('pvp');
        else if (b.action === 'cpu') this.startMatch('cpu');
        else if (b.action === 'swap') this.swapFighters();
        else if (b.action === 'rematch') this.startMatch(this.mode);
        return true;
      }
    }
    return false;
  }

  update() {
    this.t++;
    const c = this.combat;
    if (this.state === 'title') {
      const click = this.input.takeClick();
      if (click) this.handleClick(click);
      if (this.input._pressed('Enter')) this.startMatch(this.mode);
      if (this.input._pressed('KeyC')) this.mode = this.mode === 'pvp' ? 'cpu' : 'pvp';
      return;
    }
    if (this.state === 'matchEnd') {
      const click = this.input.takeClick();
      if (click) this.handleClick(click);
      if (this.input._pressed('KeyR')) this.startMatch(this.mode);
      return;
    }
    // Fight states.
    const canAct = c.phase === 'fight';
    const ctrl1 = this.input.controllerP1();
    const ctrl2 = this.mode === 'cpu' ? this.cpu.controller(this.p2, this.p1) : this.input.controllerP2();
    if (c.hitstop > 0) {
      // Hit-stop: freeze the fighters completely for a few frames.
    } else if (canAct) {
      this.p1.update(ctrl1, this.p2, true);
      this.p2.update(ctrl2, this.p1, true);
    } else {
      this.p1.update(null, this.p2, false);
      this.p2.update(null, this.p1, false);
    }
    c.update();
    if (c.phase === 'matchEnd') this.state = 'matchEnd';
    if (this.input._pressed('KeyR') && c.phase === 'roundEnd') this.startMatch(this.mode);
  }

  render() {
    drawGame(this.ctx, this, this.t);
  }

  frame() {
    if (!this.shotMode) this.update();
    this.render();
    this.input.endFrame();
  }

  run() {
    const loop = () => {
      this.frame();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
}

// Boot: read ?shot=, stage the frozen frame, or start the live game.
const canvas = document.getElementById('game');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;
const game = new Game(canvas);
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  applyShot(game, shot);
  // One frozen render; no loop, no audio, no input.
  game.render();
} else {
  game.run();
}
