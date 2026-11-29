// Ember Clash — keyboard and mouse input.
// One clear job: turn raw keys and clicks into per-player controllers.
// P1: A/D move, W jump, S block, F jab, G heavy, H special.
// P2: Arrows move/jump/block, "," jab, "." heavy, "/" special.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.prevKeys = new Set();
    this.mouse = { x: 0, y: 0, clicked: false, down: false };
    this._onKeyDown = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      this.keys.add(e.code);
    };
    this._onKeyUp = (e) => this.keys.delete(e.code);
    this._onMouseMove = (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
      this.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
    };
    this._onMouseDown = (e) => {
      this._onMouseMove(e);
      this.mouse.clicked = true;
      this.mouse.down = true;
    };
    this._onMouseUp = () => { this.mouse.down = false; };
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    canvas.addEventListener('mousemove', this._onMouseMove);
    canvas.addEventListener('mousedown', this._onMouseDown);
    window.addEventListener('mouseup', this._onMouseUp);
  }

  // Call once per frame after the game has read the controllers.
  endFrame() {
    this.prevKeys = new Set(this.keys);
    this.mouse.clicked = false;
  }

  _down(code) { return this.keys.has(code); }
  _pressed(code) { return this.keys.has(code) && !this.prevKeys.has(code); }

  // A controller is a plain object the fighter reads each frame.
  // Edge-triggered actions (attacks, jump) use `pressed`; holds use `held`.
  controllerP1() {
    return {
      left: this._down('KeyA'),
      right: this._down('KeyD'),
      jump: this._pressed('KeyW'),
      block: this._down('KeyS'),
      jab: this._pressed('KeyF'),
      heavy: this._pressed('KeyG'),
      sweep: this._pressed('KeyV'),
      uppercut: this._pressed('KeyR'),
      special: this._pressed('KeyH'),
      dash: this._pressed('KeyQ'),
      anyKey: this.keys.size > 0,
    };
  }

  controllerP2() {
    return {
      left: this._down('ArrowLeft'),
      right: this._down('ArrowRight'),
      jump: this._pressed('ArrowUp'),
      block: this._down('ArrowDown'),
      jab: this._pressed('Comma'),
      heavy: this._pressed('Period'),
      sweep: this._pressed('KeyN'),
      uppercut: this._pressed('KeyM'),
      special: this._pressed('Slash'),
      dash: this._pressed('ShiftRight'),
      anyKey: this.keys.size > 0,
    };
  }

  // Mouse click as a one-shot button press, in canvas coordinates.
  takeClick() {
    const c = this.mouse.clicked;
    this.mouse.clicked = false;
    return c ? { x: this.mouse.x, y: this.mouse.y } : null;
  }

  get mousePos() { return { x: this.mouse.x, y: this.mouse.y }; }
}
