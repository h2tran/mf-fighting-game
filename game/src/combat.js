// Ember Clash — combat resolution.
// One clear job: hitboxes, damage, meter, projectiles, rounds and the timer.
import { ROUND_TIME, ROUNDS_TO_WIN, STAGE_LEFT, STAGE_RIGHT } from './config.js';

export class Combat {
  constructor(game) {
    this.game = game;
    this.projectiles = [];
    this.sparks = []; // {x, y, t, big, color, text}
    this.floaters = []; // damage numbers {x, y, t, text, color}
    this.hitstop = 0;
    this.shake = 0;
    this.flash = 0; // full-screen super flash, frames left
    this.round = 1;
    this.timer = ROUND_TIME * 60;
    this.phase = 'intro'; // intro | fight | roundEnd | matchEnd
    this.phaseT = 0;
    this.announce = '';
    this.announceSub = '';
    this.winner = null;
  }

  resetMatch() {
    this.projectiles = [];
    this.sparks = [];
    this.floaters = [];
    this.hitstop = 0;
    this.shake = 0;
    this.flash = 0;
    this.round = 1;
    this.timer = ROUND_TIME * 60;
    this.phase = 'intro';
    this.phaseT = 0;
    this.winner = null;
  }

  startRound() {
    const g = this.game;
    g.p1.reset(430, 1);
    g.p2.reset(850, -1);
    this.projectiles = [];
    this.sparks = [];
    this.floaters = [];
    this.hitstop = 0;
    this.shake = 0;
    this.flash = 0;
    this.winner = null;
    this.timer = ROUND_TIME * 60;
    this.phase = 'intro';
    this.phaseT = 0;
    this.announce = `ROUND ${this.round}`;
    this.announceSub = 'Get ready…';
  }

  // Distance between the fighters' front edges.
  gap(a, b) {
    const aw = a.width / 2, bw = b.width / 2;
    return Math.abs(a.x - b.x) - aw - bw;
  }

  // Resolve one attacker's active frames against the defender.
  resolveAttack(att, def) {
    if (!att.attackActive || att.attackHasHit) return;
    const m = att.move;
    if (m.projectile) return; // projectiles resolve separately
    const facingGap = (def.x - att.x) * att.facing;
    if (facingGap < 0) return; // defender is behind the attacker
    if (this.gap(att, def) > m.range) return;
    // Height check: a sweep only hits grounded foes; uppercut reaches high.
    if (m.id === 'sweep' && !def.onGround) return;
    const blocked = def.blocking && def.onGround;
    const dealt = def.takeHit(m, att);
    att.attackHasHit = true;
    att.gainMeter(m.meterGain);
    def.gainMeter(blocked ? 2 : 4);
    this.hitstop = Math.max(this.hitstop, m.hitstop);
    this.shake = Math.max(this.shake, m.shake);
    const hx = def.x - def.facing * (def.width / 2 + 6);
    const hy = def.footY - (m.id === 'sweep' ? 30 : def.height * 0.62);
    this.spawnSpark(hx, hy, blocked ? '#7fe7ff' : '#ffd23d', m.id === 'heavy' || m.id === 'uppercut');
    if (blocked) this.floaters.push({ x: hx, y: hy - 34, t: 0, text: 'BLOCK', color: '#7fe7ff' });
    else this.floaters.push({ x: hx, y: hy - 34, t: 0, text: String(dealt), color: '#ffffff' });
    if (dealt > 0) this.game.audio.hit(m.id === 'heavy' || m.id === 'uppercut');
  }

  spawnSpark(x, y, color, big) {
    this.sparks.push({ x, y, t: 0, big: !!big, color });
  }

  spawnProjectile(owner, move) {
    const dir = owner.facing;
    this.projectiles.push({
      owner,
      x: owner.x + dir * (owner.width / 2 + 18),
      y: owner.footY - (move.big ? 108 : 96),
      vx: dir * move.projectileSpeed,
      damage: move.projectileDamage,
      chip: move.projectileChip,
      big: !!move.big,
      color: owner.def.id === 'kai' ? '#ff7a1f' : '#39d5e8',
      t: 0,
    });
    if (move.big) this.flash = 10;
    this.game.audio.special(move.big);
  }

  updateProjectiles() {
    const g = this.game;
    for (const p of this.projectiles) {
      p.x += p.vx;
      p.t++;
      const target = p.owner === g.p1 ? g.p2 : g.p1;
      const hitX = Math.abs(p.x - target.x) < target.width / 2 + 14;
      const hitY = Math.abs(p.y - (target.footY - target.height * 0.55)) < 70;
      if (hitX && hitY && target.state !== 'ko') {
        const blocked = target.blocking && target.onGround;
        const dmg = blocked ? p.chip : p.damage;
        target.health = Math.max(0, target.health - dmg);
        if (!blocked) {
          target.flashT = 6;
          target.vx = p.vx > 0 ? 5 : -5;
          target.state = 'hit';
          target.stateT = 0;
          target.move = null;
        }
        target.gainMeter(2);
        p.owner.gainMeter(8);
        this.hitstop = Math.max(this.hitstop, 4);
        this.shake = Math.max(this.shake, p.big ? 9 : 4);
        this.spawnSpark(p.x, p.y, p.color, p.big);
        this.floaters.push({ x: p.x, y: p.y - 30, t: 0, text: blocked ? 'BLOCK' : String(dmg), color: blocked ? '#7fe7ff' : '#ffffff' });
        this.game.audio.hit(p.big);
        p.dead = true;
      }
      if (p.x < STAGE_LEFT - 40 || p.x > STAGE_RIGHT + 40 || p.t > 240) p.dead = true;
    }
    this.projectiles = this.projectiles.filter((p) => !p.dead);
  }

  // Keep the fighters from walking through each other.
  separateBodies(a, b) {
    const minDist = (a.width + b.width) / 2 - 6;
    const dx = b.x - a.x;
    if (Math.abs(dx) < minDist && Math.abs(a.y - b.y) < 60) {
      const push = (minDist - Math.abs(dx)) / 2;
      const dir = dx >= 0 ? 1 : -1;
      a.x = Math.max(STAGE_LEFT, a.x - dir * push);
      b.x = Math.min(STAGE_RIGHT, b.x + dir * push);
    }
  }

  update() {
    const g = this.game;
    this.phaseT++;
    if (this.hitstop > 0) { this.hitstop--; return; } // freeze the action
    if (this.flash > 0) this.flash--;
    if (this.shake > 0) this.shake--;

    for (const s of this.sparks) s.t++;
    this.sparks = this.sparks.filter((s) => s.t < 10);
    for (const f of this.floaters) { f.t++; f.y -= 1.2; }
    this.floaters = this.floaters.filter((f) => f.t < 40);

    if (this.phase === 'intro') {
      if (this.phaseT === 1) { this.announce = `ROUND ${this.round}`; this.announceSub = ''; }
      if (this.phaseT === 55) { this.announce = 'FIGHT!'; this.announceSub = ''; g.audio.fight(); }
      if (this.phaseT > 90) { this.phase = 'fight'; this.announce = ''; }
      return;
    }

    if (this.phase === 'fight') {
      this.timer--;
      // Spawn projectiles at the end of a special's startup.
      for (const f of [g.p1, g.p2]) {
        if (f.state === 'attack' && f.move && f.move.projectile && !f.projectileSpawned && f.moveT >= f.move.startup) {
          f.projectileSpawned = true;
          this.spawnProjectile(f, f.move);
        }
      }
      this.resolveAttack(g.p1, g.p2);
      this.resolveAttack(g.p2, g.p1);
      this.updateProjectiles();
      this.separateBodies(g.p1, g.p2);

      const p1dead = g.p1.health <= 0;
      const p2dead = g.p2.health <= 0;
      if (p1dead || p2dead) {
        this.endRound(p1dead && p2dead ? null : p1dead ? g.p2 : g.p1, 'K.O.');
      } else if (this.timer <= 0) {
        const w = g.p1.health === g.p2.health ? null : g.p1.health > g.p2.health ? g.p1 : g.p2;
        this.endRound(w, 'TIME UP');
      }
      return;
    }

    if (this.phase === 'roundEnd') {
      if (this.phaseT > 150) {
        if (this.winner && this.winner.wins >= ROUNDS_TO_WIN) {
          this.phase = 'matchEnd';
          this.phaseT = 0;
          this.announce = `${this.winner.def.name} WINS!`;
          this.announceSub = 'Click REMATCH to fight again';
          this.winner.winPose();
        } else {
          this.round++;
          this.startRound();
        }
      }
      return;
    }
  }

  endRound(winner, reason) {
    const g = this.game;
    this.phase = 'roundEnd';
    this.phaseT = 0;
    this.winner = winner;
    this.announce = reason;
    if (winner) {
      winner.wins++;
      winner.winPose();
      const loser = winner === g.p1 ? g.p2 : g.p1;
      if (loser.health <= 0) loser.knockOut();
      this.announceSub = winner.def.name + (reason === 'K.O.' ? ' takes the round!' : ' wins on health!');
      g.audio.ko();
    } else {
      this.announceSub = 'Draw — the round is replayed';
      g.audio.ko();
    }
    this.shake = 10;
  }

  get timerSeconds() {
    return Math.max(0, Math.ceil(this.timer / 60));
  }
}
