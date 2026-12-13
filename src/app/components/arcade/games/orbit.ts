import { Game, H, Input, STEP, Screen, Sfx, W, clamp, rand } from '../engine';

const CX = W / 2;
const CY = 78;
const CORE = 8;          // touching the core ends the run
const R_MIN = CORE + 4;
const R_MAX = 62;

interface Spark { a: number; r: number; t: number }
interface Comet { x: number; y: number; vx: number; vy: number; warn: number }

/** One button: hold A to climb away from the core, release to fall back in. Grab sparks, dodge comets. */
export class Orbit implements Game {
  readonly id = 'orbit';
  readonly title = 'Orbit';
  readonly help = [
    'Circle the core and grab sparks.',
    'Quick grabs in a row score more.',
    'Dodge comets. Never touch the core.',
  ];
  readonly keys: [string, string][] = [['HOLD A', 'FLY OUT'], ['LET GO', 'FALL IN']];
  score = 0;

  private a = 0;
  private r = 0;
  private vr = 0;
  private time = 0;
  private combo = 0;
  private lastGrab = -9;
  private nextComet = 0;
  private sparks: Spark[] = [];
  private comets: Comet[] = [];
  private trail: [number, number][] = [];
  private popup = { text: '', x: 0, y: 0, t: 0 };

  start() {
    this.score = 0;
    this.a = -Math.PI / 2;
    this.r = 36;
    this.vr = 0;
    this.time = 0;
    this.combo = 0;
    this.lastGrab = -9;
    this.nextComet = 2.5;
    this.sparks = [];
    this.comets = [];
    this.trail = [];
    while (this.sparks.length < 3) this.addSpark();
  }

  private get px() { return CX + Math.cos(this.a) * this.r; }
  private get py() { return CY + Math.sin(this.a) * this.r; }

  private addSpark() {
    let a = 0;
    do a = rand(0, Math.PI * 2);
    while (Math.abs(Math.atan2(Math.sin(a - this.a), Math.cos(a - this.a))) < 0.9);
    this.sparks.push({ a, r: rand(R_MIN + 6, R_MAX - 4), t: 0 });
  }

  private addComet() {
    // start just off a random edge, aim near the core so it crosses the rings
    const side = Math.floor(rand(0, 4));
    const x = side === 0 ? -6 : side === 1 ? W + 6 : rand(0, W);
    const y = side === 2 ? 4 : side === 3 ? H + 6 : rand(12, H);
    const tx = CX + rand(-34, 34);
    const ty = CY + rand(-34, 34);
    const len = Math.hypot(tx - x, ty - y);
    const speed = rand(42, 62) + Math.min(this.time * 0.6, 45);
    this.comets.push({ x, y, vx: ((tx - x) / len) * speed, vy: ((ty - y) / len) * speed, warn: 0.8 });
  }

  update(input: Input, sfx: Sfx): boolean {
    const dt = STEP;
    this.time += dt;

    this.vr += (input.isHeld('a') ? 240 : -190) * dt;
    this.vr = clamp(this.vr * 0.985, -95, 95);
    this.r += this.vr * dt;
    if (this.r > R_MAX) { this.r = R_MAX; this.vr = Math.min(0, this.vr); }
    if (this.r < R_MIN) {
      sfx.tone(140, 0.5, { to: 40, type: 'sawtooth' });
      return true;
    }
    // constant ground speed: inner rings spin faster
    const speed = 58 + Math.min(this.time * 0.7, 40);
    this.a += (speed / this.r) * dt;

    const px = this.px, py = this.py;
    this.trail.unshift([px, py]);
    if (this.trail.length > 7) this.trail.length = 7;

    for (const s of this.sparks) s.t += dt;
    const hit = this.sparks.findIndex(s => Math.hypot(CX + Math.cos(s.a) * s.r - px, CY + Math.sin(s.a) * s.r - py) < 6);
    if (hit >= 0) {
      this.combo = this.time - this.lastGrab < 2.2 ? this.combo + 1 : 1;
      this.lastGrab = this.time;
      const gain = 10 * this.combo;
      this.score += gain;
      this.popup = { text: '+' + gain, x: px, y: py - 6, t: 0.6 };
      sfx.tone(600 + this.combo * 90, 0.07);
      this.sparks.splice(hit, 1);
      this.addSpark();
    }

    this.nextComet -= dt;
    if (this.nextComet <= 0) {
      this.addComet();
      this.nextComet = Math.max(0.65, 2.3 - this.time * 0.025);
      sfx.tone(1200, 0.04, { vol: 0.02 });
    }
    for (const c of this.comets) {
      if (c.warn > 0) { c.warn -= dt; continue; }
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      if (Math.hypot(c.x - px, c.y - py) < 4.5) {
        sfx.tone(300, 0.5, { to: 50, type: 'sawtooth' });
        return true;
      }
    }
    this.comets = this.comets.filter(c => c.warn > 0 || (c.x > -20 && c.x < W + 20 && c.y > -20 && c.y < H + 20));
    this.popup.t = Math.max(0, this.popup.t - dt);
    return false;
  }

  draw(s: Screen) {
    s.clear(0);
    for (const r of [22, 36, 50]) s.circle(CX, CY, r, 1, 2);
    s.circle(CX, CY, R_MAX + 2, 1, 1);

    const pulse = Math.sin(this.time * 6) > 0;
    s.disc(CX, CY, CORE, 2);
    s.disc(CX, CY, CORE - 3, pulse ? 3 : 2);
    s.circle(CX, CY, R_MIN, 1, 3);

    for (const sp of this.sparks) {
      const x = CX + Math.cos(sp.a) * sp.r, y = CY + Math.sin(sp.a) * sp.r;
      const big = Math.floor(sp.t * 4) % 2 === 0;
      s.rect(x - 1, y - 1, 3, 3, 2);
      if (big) { s.rect(x - 2, y, 5, 1, 3); s.rect(x, y - 2, 1, 5, 3); }
    }

    for (const c of this.comets) {
      if (c.warn > 0) {
        if (Math.floor(c.warn * 10) % 2) s.rect(clamp(c.x, 1, W - 4), clamp(c.y, 11, H - 4), 3, 3, 3);
        continue;
      }
      const len = Math.hypot(c.vx, c.vy);
      for (let i = 1; i <= 6; i++) s.rect(c.x - (c.vx / len) * i * 2, c.y - (c.vy / len) * i * 2, 1, 1, i < 3 ? 2 : 1);
      s.rect(c.x - 1, c.y - 1, 3, 3, 3);
    }

    this.trail.forEach(([x, y], i) => i > 1 && s.rect(x, y, 1, 1, i < 4 ? 2 : 1));
    s.rect(this.px - 2, this.py - 2, 4, 4, 3);

    if (this.popup.t > 0) s.text(this.popup.text, this.popup.x, this.popup.y - (0.6 - this.popup.t) * 10, 3, { align: 'center' });

    s.rect(0, 0, W, 9, 0);
    s.text(String(this.score), 2, 2, 3);
    if (this.combo > 1 && this.time - this.lastGrab < 2.2) s.text('X' + this.combo, W / 2, 2, 3, { align: 'center' });
    s.text(Math.floor(this.time) + 'S', W - 2, 2, 2, { align: 'right' });
  }
}
