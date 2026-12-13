import { Game, H, Input, STEP, Screen, Sfx, W, rand } from '../engine';

const CX = W / 2;
const CY = 77;
const ROCKS = 16;
const WIDE = 0.3;    // half angle of the beam, in radians
const FOCUS = 0.13;
const NEEDED = 1;    // seconds of light a ship needs

interface Ship { a: number; r: number; speed: number; lit: number; inBeam: boolean }
interface Puff { x: number; y: number; t: number; text: string }

const angleGap = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

/** You are the lighthouse: keep the beam on ships until they turn away. Focused beam = narrower but 2.5x faster. */
export class Beacon implements Game {
  readonly id = 'beacon';
  readonly title = 'Beacon';
  readonly help = [
    'Light up ships to turn them away',
    'before they hit your rocks.',
    'Lose 3 ships and it is over.',
  ];
  readonly keys: [string, string][] = [['< >', 'TURN THE BEAM'], ['HOLD A', 'NARROW, FASTER BEAM']];
  score = 0;

  private a = 0;
  private focus = false;
  private lives = 3;
  private time = 0;
  private next = 0;
  private ships: Ship[] = [];
  private puffs: Puff[] = [];

  start() {
    this.score = 0;
    this.a = -Math.PI / 2;
    this.focus = false;
    this.lives = 3;
    this.time = 0;
    this.next = 0.5;
    this.ships = [];
    this.puffs = [];
  }

  update(input: Input, sfx: Sfx): boolean {
    this.time += STEP;
    this.focus = input.isHeld('a');
    this.a += (Number(input.isHeld('right')) - Number(input.isHeld('left'))) * (this.focus ? 1.5 : 2.8) * STEP;

    this.next -= STEP;
    if (this.next <= 0) {
      this.ships.push({ a: rand(0, Math.PI * 2), r: 92, speed: 8 + Math.min(this.time * 0.07, 9), lit: 0, inBeam: false });
      this.next = Math.max(0.85, 3 - this.time * 0.025);
    }

    for (const p of this.puffs) p.t -= STEP;
    this.puffs = this.puffs.filter(p => p.t > 0);

    const half = this.focus ? FOCUS : WIDE;
    this.ships = this.ships.filter(sh => {
      const x = CX + Math.cos(sh.a) * sh.r, y = CY + Math.sin(sh.a) * sh.r;
      sh.r -= sh.speed * STEP;
      sh.inBeam = angleGap(sh.a, this.a) < half;
      if (sh.inBeam) sh.lit += STEP * (this.focus ? 2.5 : 1);
      if (sh.lit >= NEEDED) {
        const gain = sh.r > 55 ? 20 : 10; // early saves pay double
        this.score += gain;
        this.puffs.push({ x, y, t: 0.7, text: '+' + gain });
        sfx.tone(gain === 20 ? 880 : 660, 0.08);
        return false;
      }
      if (sh.r <= ROCKS) {
        this.lives--;
        this.puffs.push({ x, y, t: 0.7, text: 'X' });
        sfx.tone(200, 0.35, { to: 60, type: 'sawtooth' });
        return false;
      }
      return true;
    });
    return this.lives <= 0;
  }

  draw(s: Screen) {
    s.clear(0);
    for (let i = 0; i < 40; i++) {
      const drift = (i * 61 + Math.floor(this.time * 3)) % W;
      s.rect(drift, 12 + ((i * 47) % (H - 14)), 2, 1, 1);
    }
    const half = this.focus ? FOCUS : WIDE;
    const rays = this.focus ? 9 : 13;
    for (let i = 0; i < rays; i++) {
      const a = this.a - half + (2 * half * i) / (rays - 1);
      const edge = i === 0 || i === rays - 1;
      s.line(CX + Math.cos(a) * 9, CY + Math.sin(a) * 9, CX + Math.cos(a) * 110, CY + Math.sin(a) * 110, this.focus || edge ? 2 : 1, edge ? 0 : 2);
    }

    s.circle(CX, CY, ROCKS, 2, 3);
    s.disc(CX, CY, 7, 1);
    s.disc(CX, CY, 4, 3);

    const blink = Math.floor(this.time * 4) % 2 === 0;
    for (const sh of this.ships) {
      const x = CX + Math.cos(sh.a) * sh.r, y = CY + Math.sin(sh.a) * sh.r;
      const c = sh.inBeam ? 3 : 2;
      s.rect(x - 3, y, 7, 2, c);
      s.rect(x - 2, y + 2, 5, 1, c);
      s.rect(x, y - 3, 1, 3, c);
      if (sh.r < 40 && blink) s.text('!', x, y - 10, 3, { align: 'center' });
      if (sh.lit > 0) s.rect(x - 3, y + 4, 7 * Math.min(1, sh.lit / NEEDED), 1, 3);
    }
    for (const p of this.puffs) s.text(p.text, p.x, p.y - (0.7 - p.t) * 10, 3, { align: 'center' });

    s.rect(0, 0, W, 9, 0);
    s.text(String(this.score), 2, 2, 3);
    for (let i = 0; i < 3; i++) s.rect(W - 7 - i * 7, 2, 5, 5, i < this.lives ? 3 : 1);
  }
}
