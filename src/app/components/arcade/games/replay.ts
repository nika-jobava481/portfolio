import { Game, H, Input, STEP, Screen, Sfx, W, clamp, rand } from '../engine';

type P = [number, number];
const TOP = 12;
const SPEED = 66;
const HIT = 4.5;
const GRACE = 1.2; // a new ghost is harmless while it blinks in

interface Ghost { path: P[]; i: number; dir: 1 | -1; age: number }

/** Every core you take releases a ghost that walks the path you just took, back and forth, forever. */
export class Replay implements Game {
  readonly id = 'replay';
  readonly title = 'Replay';
  readonly help = [
    'Collect cores, the faster the better.',
    'Each one frees a ghost that repeats',
    'the path you just walked. Dodge them.',
  ];
  readonly keys: [string, string][] = [['D-PAD', 'MOVE']];
  score = 0;

  private x = 0;
  private y = 0;
  private core: P = [0, 0];
  private path: P[] = [];
  private ghosts: Ghost[] = [];
  private time = 0;
  private bonus = 0;

  start() {
    this.score = 0;
    this.x = W / 2;
    this.y = (TOP + H) / 2;
    this.path = [];
    this.ghosts = [];
    this.time = 0;
    this.placeCore();
  }

  private placeCore() {
    this.bonus = 30;
    do this.core = [rand(8, W - 8), rand(TOP + 8, H - 8)];
    while (Math.hypot(this.core[0] - this.x, this.core[1] - this.y) < 45);
  }

  update(input: Input, sfx: Sfx): boolean {
    this.time += STEP;
    this.bonus = Math.max(0, this.bonus - 6 * STEP);
    const dx = Number(input.isHeld('right')) - Number(input.isHeld('left'));
    const dy = Number(input.isHeld('down')) - Number(input.isHeld('up'));
    const step = (SPEED * STEP) / (dx && dy ? Math.SQRT2 : 1);
    this.x = clamp(this.x + dx * step, 4, W - 4);
    this.y = clamp(this.y + dy * step, TOP + 4, H - 4);
    if (dx || dy) this.path.push([this.x, this.y]); // standing still isn't recorded, so ghosts never park

    for (const g of this.ghosts) {
      g.age += STEP;
      if (g.i + g.dir < 0 || g.i + g.dir >= g.path.length) g.dir = g.dir === 1 ? -1 : 1;
      g.i = clamp(g.i + g.dir, 0, g.path.length - 1);
      const [gx, gy] = g.path[g.i];
      if (g.age > GRACE && Math.hypot(gx - this.x, gy - this.y) < HIT) {
        sfx.tone(320, 0.5, { to: 50, type: 'sawtooth' });
        return true;
      }
    }

    if (Math.hypot(this.core[0] - this.x, this.core[1] - this.y) < 6) {
      this.ghosts.push({ path: this.path, i: 0, dir: 1, age: 0 });
      this.path = [];
      this.score += 10 * this.ghosts.length + Math.ceil(this.bonus);
      sfx.melody([[600, 0.05], [900, 0.08]]);
      this.placeCore();
    }
    return false;
  }

  draw(s: Screen) {
    s.clear(0);
    s.frame(0, TOP - 2, W, H - TOP + 2, 1);
    for (let y = TOP + 8; y < H; y += 14) for (let x = 10; x < W; x += 14) s.rect(x, y, 1, 1, 1);
    for (let i = 0; i < this.path.length; i += 6) s.rect(this.path[i][0], this.path[i][1], 1, 1, 1);

    const r = Math.floor(this.time * 5) % 2 ? 4 : 3;
    s.disc(this.core[0], this.core[1], 1, 3);
    s.circle(this.core[0], this.core[1], r, 2);

    for (const g of this.ghosts) {
      if (g.age < GRACE && Math.floor(g.age * 12) % 2) continue;
      const [x, y] = g.path[g.i];
      s.frame(x - 2, y - 2, 5, 5, 2);
    }
    s.rect(this.x - 2, this.y - 2, 5, 5, 3);

    s.text(String(this.score), 2, 2, 3);
    s.rect(W / 2 - 15, 4, this.bonus, 2, 2); // speed bonus ticking down
    s.text('GHOSTS ' + this.ghosts.length, W - 2, 2, 2, { align: 'right' });
  }
}
