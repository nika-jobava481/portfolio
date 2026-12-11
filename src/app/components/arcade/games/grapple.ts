import { Game, H, Input, STEP, Screen, Sfx, W, clamp, rand } from '../engine';

const G = 270;
const REACH = 78;
const REEL = 42;        // rope shortening speed while A is held
const LEDGE = 134;      // world y of the starting ledge
const HUD = 9;

interface Pt { x: number; y: number }

/** One button: hold A to hook the nearest anchor above and reel in, release to fling. Don't fall off the screen. */
export class Grapple implements Game {
  readonly id = 'grapple';
  readonly title = 'Grapple';
  readonly tagline = 'Hook. Swing. Fling.';
  score = 0;

  private p: Pt = { x: 0, y: 0 };
  private v: Pt = { x: 0, y: 0 };
  private hook: Pt | null = null;
  private lastHook: Pt | null = null; // never re-grab the anchor you just let go of
  private rope = 0;
  private onLedge = true;
  private camY = 0;
  private time = 0;
  private best = 0;
  private anchors: Pt[] = [];
  private lastAnchor: Pt = { x: 0, y: 0 };

  start() {
    this.score = 0;
    this.p = { x: W / 2, y: LEDGE - 2 };
    this.v = { x: 0, y: 0 };
    this.hook = null;
    this.lastHook = null;
    this.onLedge = true;
    this.camY = 0;
    this.time = 0;
    this.best = 0;
    this.anchors = [];
    this.lastAnchor = { x: W / 2 + 30, y: 104 };
    this.anchors.push({ ...this.lastAnchor });
    this.fillAnchors();
  }

  private fillAnchors() {
    while (this.lastAnchor.y > this.camY - 40) {
      const gap = rand(24, 34) + Math.min(this.best / 400, 8);
      this.lastAnchor = { x: clamp(this.lastAnchor.x + rand(-62, 62), 14, W - 14), y: this.lastAnchor.y - gap };
      this.anchors.push({ ...this.lastAnchor });
    }
    this.anchors = this.anchors.filter(a => a.y < this.camY + H + 20);
  }

  private target(): Pt | undefined {
    let best: Pt | undefined, bestD = REACH;
    for (const a of this.anchors) {
      const d = Math.hypot(a.x - this.p.x, a.y - this.p.y);
      if (a !== this.lastHook && a.y < this.p.y - 4 && d < bestD) { best = a; bestD = d; }
    }
    return best;
  }

  update(input: Input, sfx: Sfx): boolean {
    const dt = STEP;
    if (input.pressed('a') && !this.hook) {
      const t = this.target();
      if (t) {
        this.hook = this.lastHook = t;
        this.rope = Math.hypot(t.x - this.p.x, t.y - this.p.y);
        this.onLedge = false;
        sfx.tone(700, 0.05, { to: 1100 });
      } else {
        sfx.tone(120, 0.05);
      }
    }
    if (this.hook && !input.isHeld('a')) {
      this.hook = null;
      this.v.y -= 22; // a little release pop feels better than pure physics
      sfx.tone(500, 0.04, { to: 300 });
    }

    if (this.onLedge) return false;
    this.time += dt;

    this.v.y = Math.min(this.v.y + G * dt, 230);
    this.v.x *= 0.998;
    this.p.x += this.v.x * dt;
    this.p.y += this.v.y * dt;

    if (this.hook) {
      this.rope = Math.max(10, this.rope - REEL * dt);
      const dx = this.p.x - this.hook.x, dy = this.p.y - this.hook.y;
      const dist = Math.hypot(dx, dy);
      if (dist > this.rope) {
        const nx = dx / dist, ny = dy / dist;
        this.p.x = this.hook.x + nx * this.rope;
        this.p.y = this.hook.y + ny * this.rope;
        const out = this.v.x * nx + this.v.y * ny;
        if (out > 0) { this.v.x -= nx * out; this.v.y -= ny * out; }
      }
    }

    if (this.p.x < 3 || this.p.x > W - 3) {
      this.p.x = clamp(this.p.x, 3, W - 3);
      this.v.x = -this.v.x * 0.6;
      sfx.tone(200, 0.03);
    }

    // camera follows upward only, and slowly rises on its own to keep the pressure on
    const follow = this.p.y - 64;
    if (follow < this.camY) this.camY += (follow - this.camY) * 0.12;
    this.camY -= Math.min(5 + this.best / 50, 24) * dt * Math.min(1, this.time / 3);

    this.best = Math.max(this.best, LEDGE - this.p.y);
    this.score = Math.floor(this.best / 8);
    this.fillAnchors();

    if (this.p.y - this.camY > H + 6) {
      sfx.tone(400, 0.6, { to: 60, type: 'triangle', vol: 0.08 });
      return true;
    }
    return false;
  }

  draw(s: Screen) {
    s.clear(0);
    const cy = this.camY;

    // parallax dust + height markers
    for (let i = 0; i < 26; i++) {
      const x = (i * 53) % W;
      const y = (((i * 37 - cy * 0.4) % H) + H) % H;
      s.rect(x, y, 1, 1, 1);
    }
    const step = 100 * 8;
    for (let m = Math.ceil((LEDGE - (cy + H)) / step) * step; LEDGE - m > cy - 10; m += step) {
      if (m <= 0) continue;
      const y = LEDGE - m - cy;
      s.line(0, y, W, y, 1, 2);
      s.text(m / 8 + 'M', W - 2, y - 7, 1, { align: 'right' });
    }

    if (LEDGE - cy < H) s.rect(W / 2 - 22, LEDGE - cy, 44, 3, 2);

    const t = this.hook ? null : this.target();
    for (const a of this.anchors) {
      const x = a.x, y = a.y - cy;
      s.frame(x - 1, y - 1, 3, 3, a === this.hook ? 3 : 2);
      if (a === t) {
        const blink = Math.floor(performance.now() / 160) % 2;
        s.frame(x - 3, y - 3, 7, 7, blink ? 3 : 2);
      }
    }

    if (this.hook) s.line(this.p.x, this.p.y - cy, this.hook.x, this.hook.y - cy, 2);
    else if (t && !this.onLedge) s.line(this.p.x, this.p.y - cy, t.x, t.y - cy, 1, 2);

    s.rect(this.p.x - 2, this.p.y - cy - 2, 5, 5, 3);
    s.rect(this.p.x + (this.v.x >= 0 ? 0 : -1), this.p.y - cy - 1, 2, 1, 0);

    s.rect(0, 0, W, HUD, 0);
    s.text(this.score + 'M', 2, 2, 3);
    if (this.onLedge) s.text('HOLD A', W / 2, LEDGE - cy - 14, 3, { align: 'center' });
  }
}
