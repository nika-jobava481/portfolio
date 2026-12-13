import { Game, H, Input, STEP, Screen, Sfx, W, clamp, rand } from '../engine';

type Sign = 1 | -1;
const TOP = 18;
const BOTTOM = H - 8;
const PX = 34;       // the player stays here, the world scrolls
const R = 4;
const PULL = 300;

/** A zone has one charge on the ceiling and the opposite one on the floor; its gate sits at the zone's right end. */
interface Zone { x: number; w: number; ceil: Sign; gapY: number; gap: number; passed: boolean }

/** Opposites attract: A flips your charge, but which way that sends you depends on the zone you're in. */
export class Polar implements Game {
  readonly id = 'polar';
  readonly title = 'Polar';
  readonly help = [
    'Fly through the gates. Walls pull you',
    'if their sign is the opposite of',
    'yours, and push you if it matches.',
  ];
  readonly keys: [string, string][] = [['A', 'FLIP YOUR SIGN']];
  score = 0;

  private y = 0;
  private vy = 0;
  private sign: Sign = 1;
  private time = 0;
  private zones: Zone[] = [];

  start() {
    this.score = 0;
    this.y = (TOP + BOTTOM) / 2;
    this.vy = 0;
    this.sign = 1;
    this.time = 0;
    this.zones = [{ x: 0, w: 260, ceil: -1, gapY: 45, gap: 44, passed: false }];
    this.fill();
  }

  private get speed() { return 48 + Math.min(this.time * 0.7, 52); }

  private fill() {
    let last = this.zones[this.zones.length - 1];
    while (last.x + last.w < W + 20) {
      const gap = Math.max(32, 44 - this.time * 0.15);
      last = {
        x: last.x + last.w,
        w: this.speed * rand(1.5, 1.9), // scales with speed, so there's always time to cross the full height
        ceil: Math.random() < 0.5 ? 1 : -1,
        gapY: rand(TOP + gap / 2, BOTTOM - gap / 2),
        gap,
        passed: false,
      };
      this.zones.push(last);
    }
  }

  update(input: Input, sfx: Sfx): boolean {
    this.time += STEP;
    if (input.pressed('a')) {
      this.sign = this.sign === 1 ? -1 : 1;
      sfx.tone(this.sign === 1 ? 700 : 450, 0.05);
    }
    for (const z of this.zones) z.x -= this.speed * STEP;
    if (this.zones[0].x + this.zones[0].w < -10) this.zones.shift();
    this.fill();

    const zone = this.zones.find(z => PX < z.x + z.w)!;
    this.vy = clamp(this.vy + (zone.ceil === this.sign ? PULL : -PULL) * STEP, -120, 120);
    this.y += this.vy * STEP;
    if (this.y < TOP + R || this.y > BOTTOM - R) {
      this.y = clamp(this.y, TOP + R, BOTTOM - R);
      this.vy = 0;
    }

    for (const z of this.zones) {
      const gate = z.x + z.w;
      if (Math.abs(gate - PX) < R + 2 && Math.abs(this.y - z.gapY) > z.gap / 2 - R + 1) {
        sfx.tone(260, 0.5, { to: 40, type: 'sawtooth' });
        return true;
      }
      if (!z.passed && gate < PX - R - 2) {
        z.passed = true;
        this.score += 10;
        sfx.tone(880, 0.05);
      }
    }
    return false;
  }

  draw(s: Screen) {
    s.clear(0);
    for (const z of this.zones) {
      for (const [y, sign] of [[TOP - 8, z.ceil], [BOTTOM, -z.ceil]]) {
        s.rect(z.x, y, z.w, 8, 1);
        for (let x = z.x + 8; x < z.x + z.w - 6; x += 14) this.symbol(s, x, y + 4, sign, 3);
      }
      const gate = z.x + z.w - 2;
      const top = z.gapY - z.gap / 2, bottom = z.gapY + z.gap / 2;
      s.rect(gate, TOP, 4, top - TOP, 2);
      s.rect(gate, bottom, 4, BOTTOM - bottom, 2);
      s.rect(gate - 1, top - 2, 6, 2, 3);
      s.rect(gate - 1, bottom, 6, 2, 3);
    }
    s.disc(PX, this.y, R + 1, this.sign === 1 ? 3 : 2);
    this.symbol(s, PX, Math.round(this.y), this.sign, 0);

    s.rect(0, 0, W, 10, 0);
    s.text(String(this.score), 2, 2, 3);
    s.text('YOU ' + (this.sign === 1 ? '+' : '-'), W - 2, 2, 3, { align: 'right' });
  }

  private symbol(s: Screen, x: number, y: number, sign: number, c: 0 | 3) {
    s.rect(x - 2, y, 5, 1, c);
    if (sign === 1) s.rect(x, y - 2, 1, 5, c);
  }
}
