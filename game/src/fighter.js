// Ember Clash — the fighter state machine.
// One clear job: one fighter's body, position and state (idle/walk/jump/
// attack/block/hit/ko/win) plus the timers that drive it.
import { GROUND_Y, GRAVITY, STAGE_LEFT, STAGE_RIGHT } from './config.js';
import { moveFor } from './moves.js';

export class Fighter {
  constructor(def, x, facing, side) {
    this.def = def;
    this.side = side; // 'p1' or 'p2'
    this.x = x;
    this.y = 0; // height above ground (0 = standing on it)
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 faces right, -1 faces left
    this.state = 'idle';
    this.stateT = 0;
    this.move = null; // active move data from moves.js
    this.moveT = 0;
    this.attackHasHit = false;
    this.projectileSpawned = false;
    this.health = def.hp;
    this.meter = 0;
    this.wins = 0;
    this.blocking = false;
    this.crouching = false;
    this.onGround = true;
    this.knockedDown = false;
    this.flashT = 0; // white hit flash timer
    this.walkCycle = 0;
  }

  get height() { return this.def.height; }
  get width() { return this.def.width; }
  get footY() { return GROUND_Y - this.y; }

  reset(x, facing) {
    this.x = x;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.state = 'idle';
    this.stateT = 0;
    this.move = null;
    this.moveT = 0;
    this.health = this.def.hp;
    this.meter = 0;
    this.blocking = false;
    this.crouching = false;
    this.onGround = true;
    this.knockedDown = false;
    this.flashT = 0;
  }

  startAttack(moveId) {
    if (this.state === 'ko' || this.state === 'hit' || this.state === 'attack') return false;
    if (!this.onGround && moveId !== 'special' && moveId !== 'super') return false;
    this.move = moveFor(this.def.id, moveId);
    this.moveT = 0;
    this.attackHasHit = false;
    this.projectileSpawned = false;
    this.state = 'attack';
    this.stateT = 0;
    this.vx = 0;
    return true;
  }

  startJump() {
    if (!this.onGround || this.state === 'ko' || this.state === 'hit') return false;
    this.vy = this.def.jump;
    this.onGround = false;
    this.state = 'jump';
    this.stateT = 0;
    return true;
  }

  dash(dir) {
    if (!this.onGround || this.state === 'ko' || this.state === 'hit' || this.state === 'attack') return false;
    this.vx = dir * 9.5;
    this.state = 'dash';
    this.stateT = 0;
    return true;
  }

  takeHit(move, attacker) {
    if (this.state === 'ko') return 0;
    const blocked = this.blocking && this.onGround && this.state !== 'hit';
    const dmg = blocked ? move.chip : move.damage;
    this.health = Math.max(0, this.health - dmg);
    if (blocked) {
      this.vx = attacker.facing * 1.5;
      this.flashT = 0;
      return dmg;
    }
    this.flashT = 6;
    this.vx = attacker.facing * move.knockback;
    if (move.launcher && this.onGround) {
      this.vy = -9;
      this.onGround = false;
    }
    if (move.knockdown) {
      this.knockedDown = true;
    }
    this.state = 'hit';
    this.stateT = 0;
    this.move = null;
    return dmg;
  }

  knockOut() {
    this.state = 'ko';
    this.stateT = 0;
    this.knockedDown = true;
    this.vx = 0;
  }

  winPose() {
    this.state = 'win';
    this.stateT = 0;
    this.move = null;
  }

  gainMeter(n) {
    this.meter = Math.min(100, this.meter + n);
  }

  // True while the current attack is in its active (hitting) frames.
  get attackActive() {
    if (!this.move || this.state !== 'attack') return false;
    return this.moveT >= this.move.startup && this.moveT < this.move.startup + this.move.active;
  }

  // 0..1 progress through the attack's total length, for pose drawing.
  get attackProgress() {
    if (!this.move) return 0;
    const total = this.move.startup + this.move.active + this.move.recovery;
    return Math.min(1, this.moveT / total);
  }

  update(ctrl, opponent, canAct) {
    this.stateT++;
    if (this.flashT > 0) this.flashT--;

    // Face the opponent while standing.
    if (this.state !== 'ko' && this.state !== 'win') {
      this.facing = opponent.x >= this.x ? 1 : -1;
    }

    if (this.state === 'ko' || this.state === 'win') {
      this.vx *= 0.8;
    } else if (this.state === 'attack') {
      this.moveT++;
      const m = this.move;
      const total = m.startup + m.active + m.recovery;
      // Small forward lunge on heavy / uppercut during startup.
      if ((m.id === 'heavy' || m.id === 'uppercut') && this.moveT < m.startup) {
        this.vx = this.facing * 1.2;
      } else if (this.moveT >= m.startup + m.active) {
        this.vx *= 0.8;
      }
      if (this.moveT >= total) {
        this.state = 'idle';
        this.stateT = 0;
        this.move = null;
      }
    } else if (this.state === 'hit') {
      if (this.stateT > (this.knockedDown ? 34 : 12)) {
        if (this.knockedDown) {
          this.state = 'idle';
          this.knockedDown = false;
        } else {
          this.state = 'idle';
        }
        this.stateT = 0;
      }
    } else if (this.state === 'dash') {
      if (this.stateT > 10) {
        this.state = 'idle';
        this.stateT = 0;
      }
    } else if (canAct && ctrl) {
      // Grounded, actionable states: idle / walk / jump / block.
      this.blocking = !!ctrl.block && this.onGround;
      this.crouching = this.blocking;
      if (this.blocking) {
        this.state = 'block';
        this.vx = 0;
      } else if (ctrl.jump) {
        this.startJump();
      } else if (ctrl.special) {
        const want = this.meter >= 100 ? 'super' : this.meter >= 50 ? 'special' : null;
        if (want) {
          this.meter -= want === 'super' ? 100 : 50;
          this.startAttack(want);
        }
      } else if (ctrl.uppercut) {
        this.startAttack('uppercut');
      } else if (ctrl.sweep) {
        this.startAttack('sweep');
      } else if (ctrl.heavy) {
        this.startAttack('heavy');
      } else if (ctrl.jab) {
        this.startAttack('jab');
      } else if (ctrl.dash) {
        this.dash(ctrl.left ? -1 : ctrl.right ? 1 : this.facing);
      } else if (ctrl.left || ctrl.right) {
        const dir = ctrl.left ? -1 : 1;
        this.vx = dir * this.def.speed;
        this.state = 'walk';
        this.walkCycle += 0.25;
      } else {
        this.vx = 0;
        this.state = this.onGround ? 'idle' : 'jump';
      }
    }

    // Gravity and floor.
    if (!this.onGround) {
      this.vy += GRAVITY;
      this.y -= this.vy;
      if (this.y <= 0) {
        this.y = 0;
        this.vy = 0;
        this.onGround = true;
        if (this.state === 'jump') { this.state = 'idle'; this.stateT = 0; }
      }
      if (this.state !== 'attack' && this.state !== 'hit') this.state = 'jump';
    }

    this.x += this.vx;
    if (this.x < STAGE_LEFT) this.x = STAGE_LEFT;
    if (this.x > STAGE_RIGHT) this.x = STAGE_RIGHT;
    if (this.state === 'walk' || this.state === 'idle') this.vx *= 0.6;
  }
}
