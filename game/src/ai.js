// Ember Clash — the CPU opponent.
// One clear job: a simple, readable AI that approaches, attacks in range,
// blocks sometimes and jumps occasionally, so one person can play alone.
export class CPU {
  constructor() {
    this.thinkT = 0;
    this.plan = 'approach';
    this.planT = 0;
  }

  // Returns a controller shaped exactly like the keyboard ones in input.js.
  controller(me, foe) {
    this.thinkT++;
    this.planT++;
    const gap = Math.abs(me.x - foe.x);
    const foeAttacking = foe.state === 'attack' && foe.moveT < foe.move.startup + foe.move.active;
    const ctrl = {
      left: false, right: false, jump: false, block: false,
      jab: false, heavy: false, sweep: false, uppercut: false,
      special: false, dash: false, anyKey: false,
    };

    // Re-pick a plan every ~20 frames, or when the situation flips.
    if (this.planT > 22 || (foeAttacking && this.plan !== 'block')) {
      this.planT = 0;
      const r = Math.random();
      if (foeAttacking && r < 0.45) this.plan = 'block';
      else if (gap > 150) this.plan = r < 0.12 ? 'jumpIn' : 'approach';
      else if (gap > 95) this.plan = r < 0.5 ? 'approach' : 'poke';
      else this.plan = r < 0.3 ? 'heavy' : r < 0.55 ? 'jab' : r < 0.75 ? 'sweep' : 'uppercut';
      if (me.meter >= 50 && gap > 120 && gap < 520 && r < 0.35) this.plan = 'special';
    }

    const toward = foe.x > me.x;
    if (this.plan === 'approach' || this.plan === 'poke') {
      if (toward) ctrl.right = true; else ctrl.left = true;
      if (this.plan === 'poke' && gap <= 130) ctrl.jab = true;
    } else if (this.plan === 'jumpIn') {
      if (this.thinkT % 3 === 0) ctrl.jump = true;
      if (toward) ctrl.right = true; else ctrl.left = true;
    } else if (this.plan === 'block') {
      ctrl.block = true;
    } else if (this.plan === 'jab') {
      ctrl.jab = true;
    } else if (this.plan === 'heavy') {
      ctrl.heavy = true;
    } else if (this.plan === 'sweep') {
      ctrl.sweep = true;
    } else if (this.plan === 'uppercut') {
      ctrl.uppercut = true;
    } else if (this.plan === 'special') {
      ctrl.special = true;
    }
    return ctrl;
  }
}
