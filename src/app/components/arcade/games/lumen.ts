import { Game, Input, STEP, Screen, Sfx, W, randInt } from '../engine';

export const COLS = 19;
export const ROWS = 15;
const T = 8;
const OX = 4;
const OY = 13;
const SHARDS = 3;
const PULSE_MAX = 8.5;   // tiles
const LIGHT = 1.6;       // always-on radius around the player, in tiles

type P = { x: number; y: number };
export type Maze = number[][]; // 1 = wall

/** Depth-first maze on odd cells, then knocks out a few extra walls so there are loops to escape through. */
export function generateMaze(cols = COLS, rows = ROWS): Maze {
  const m: Maze = Array.from({ length: rows }, () => Array<number>(cols).fill(1));
  const stack: P[] = [{ x: 1, y: 1 }];
  m[1][1] = 0;
  while (stack.length) {
    const c = stack[stack.length - 1];
    const next = [[2, 0], [-2, 0], [0, 2], [0, -2]]
      .map(([dx, dy]) => ({ x: c.x + dx, y: c.y + dy }))
      .filter(n => n.x > 0 && n.y > 0 && n.x < cols - 1 && n.y < rows - 1 && m[n.y][n.x]);
    if (!next.length) { stack.pop(); continue; }
    const n = next[randInt(0, next.length - 1)];
    m[(c.y + n.y) / 2][(c.x + n.x) / 2] = 0;
    m[n.y][n.x] = 0;
    stack.push(n);
  }
  for (let i = 0; i < (cols * rows) / 12; i++) {
    const x = randInt(1, cols - 2), y = randInt(1, rows - 2);
    const horizontal = x % 2 === 0 && y % 2 === 1;
    const vertical = x % 2 === 1 && y % 2 === 0;
    if (horizontal || vertical) m[y][x] = 0;
  }
  return m;
}

/** Breadth-first distances from `from` (Infinity = unreachable). */
export function distances(m: Maze, from: P): number[][] {
  const d = m.map(row => row.map(() => Infinity));
  d[from.y][from.x] = 0;
  const queue = [from];
  for (let i = 0; i < queue.length; i++) {
    const c = queue[i];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = c.x + dx, y = c.y + dy;
      if (!m[y]?.[x] && m[y]?.[x] !== undefined && d[y][x] === Infinity) {
        d[y][x] = d[c.y][c.x] + 1;
        queue.push({ x, y });
      }
    }
  }
  return d;
}

interface Shade { x: number; y: number; target: P | null; timer: number }

/** Dark maze. A sends a sonar pulse that shows the walls, but every pulse wakes the shades nearby. */
export class Lumen implements Game {
  readonly id = 'lumen';
  readonly title = 'Lumen';
  readonly help = [
    'Find 3 shards in the dark,',
    'then reach the exit.',
    'Pulses show walls but wake shades.',
  ];
  readonly keys: [string, string][] = [['D-PAD', 'MOVE'], ['A', 'PULSE']];
  score = 0;

  private maze: Maze = [];
  private seen: number[][] = [];
  private p: P = { x: 1, y: 1 };
  private exit: P = { x: 1, y: 1 };
  private shards: P[] = [];
  private shades: Shade[] = [];
  private level = 1;
  private moveTimer = 0;
  private cooldown = 0;
  private pulse: { x: number; y: number; r: number } | null = null;
  private banner = 0;
  private time = 0;

  start() {
    this.score = 0;
    this.level = 1;
    this.build();
  }

  private build() {
    this.maze = generateMaze();
    this.seen = this.maze.map(row => row.map(() => 0));
    this.p = { x: 1, y: 1 };
    const d = distances(this.maze, this.p);
    const open: (P & { d: number })[] = [];
    d.forEach((row, y) => row.forEach((v, x) => v < Infinity && open.push({ x, y, d: v })));
    open.sort((a, b) => b.d - a.d);
    this.exit = open[0];
    const pick = (minD: number) => {
      const free = open.filter(o => o.d > 2 && !(o.x === this.exit.x && o.y === this.exit.y) && !this.taken(o));
      const pool = free.filter(o => o.d >= minD);
      return (pool.length ? pool : free)[randInt(0, (pool.length || free.length) - 1)];
    };
    this.shards = [];
    for (let i = 0; i < SHARDS; i++) this.shards.push(pick(6));
    this.shades = [];
    for (let i = 0; i < Math.min(1 + this.level, 5); i++) {
      const o = pick(12);
      this.shades.push({ x: o.x, y: o.y, target: null, timer: Math.random() });
    }
    this.pulse = null;
    this.cooldown = 0;
    this.banner = 1.4;
  }

  private taken(o: P) {
    return this.shards.some(s => s.x === o.x && s.y === o.y) || this.shades.some(s => s.x === o.x && s.y === o.y);
  }

  private get exitOpen() { return this.shards.length === 0; }

  update(input: Input, sfx: Sfx): boolean {
    const dt = STEP;
    this.time += dt;
    this.banner = Math.max(0, this.banner - dt);
    this.cooldown = Math.max(0, this.cooldown - dt);
    for (const row of this.seen) for (let x = 0; x < row.length; x++) row[x] = Math.max(0, row[x] - dt / 1.8);

    // movement: one tile per step, repeats while held
    const dirs: [keyof typeof DIR, P][] = (['up', 'down', 'left', 'right'] as const).map(k => [k, DIR[k]]);
    const fresh = dirs.find(([k]) => input.pressed(k));
    const held = dirs.find(([k]) => input.isHeld(k));
    this.moveTimer -= dt;
    const dir = fresh ?? (this.moveTimer <= 0 ? held : undefined);
    if (dir) {
      const nx = this.p.x + dir[1].x, ny = this.p.y + dir[1].y;
      if (!this.maze[ny][nx]) {
        this.p = { x: nx, y: ny };
        sfx.tone(90, 0.02, { vol: 0.03 });
      }
      this.moveTimer = 0.11;
    }

    if (input.pressed('a') && this.cooldown === 0) {
      this.pulse = { x: this.p.x, y: this.p.y, r: 0 };
      this.cooldown = 1.1;
      sfx.tone(1400, 0.4, { to: 200, type: 'sine', vol: 0.06 });
      for (const sh of this.shades) {
        if (Math.hypot(sh.x - this.p.x, sh.y - this.p.y) < 10) sh.target = { ...this.p };
      }
    }
    if (this.pulse) {
      this.pulse.r += 18 * dt;
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        if (Math.hypot(x - this.pulse.x, y - this.pulse.y) <= this.pulse.r) this.seen[y][x] = 1;
      }
      if (this.pulse.r > PULSE_MAX) this.pulse = null;
    }

    const shard = this.shards.findIndex(s => s.x === this.p.x && s.y === this.p.y);
    if (shard >= 0) {
      this.shards.splice(shard, 1);
      this.score += 50 * this.level;
      if (this.exitOpen) sfx.melody([[523, 0.07], [784, 0.07], [1046, 0.14]]);
      else sfx.tone(880, 0.08);
    }
    if (this.exitOpen && this.p.x === this.exit.x && this.p.y === this.exit.y) {
      this.score += 200 * this.level;
      this.level++;
      sfx.melody([[392, 0.08], [523, 0.08], [659, 0.08], [784, 0.18]]);
      this.build();
      return false;
    }

    if (this.caught()) return this.die(sfx);
    this.moveShades(dt);
    return this.caught() ? this.die(sfx) : false;
  }

  private caught() { return this.shades.some(s => s.x === this.p.x && s.y === this.p.y); }

  private die(sfx: Sfx) {
    sfx.tone(220, 0.7, { to: 40, type: 'sawtooth', vol: 0.05 });
    return true;
  }

  private moveShades(dt: number) {
    let toPlayer: number[][] | undefined;
    for (const sh of this.shades) {
      sh.timer -= dt;
      if (sh.timer > 0) continue;
      toPlayer ??= distances(this.maze, this.p);
      // close enough to sense you without a pulse
      if (toPlayer[sh.y][sh.x] <= 3) sh.target = { ...this.p };
      if (sh.target) {
        const d = distances(this.maze, sh.target);
        const opts = NEIGHBORS.map(([dx, dy]) => ({ x: sh.x + dx, y: sh.y + dy })).filter(n => !this.maze[n.y][n.x]);
        const best = opts.sort((a, b) => d[a.y][a.x] - d[b.y][b.x])[0];
        if (best && d[best.y][best.x] < d[sh.y][sh.x]) { sh.x = best.x; sh.y = best.y; }
        if (sh.x === sh.target.x && sh.y === sh.target.y) sh.target = null;
        sh.timer = Math.max(0.17, 0.27 - this.level * 0.015);
      } else {
        const opts = NEIGHBORS.map(([dx, dy]) => ({ x: sh.x + dx, y: sh.y + dy })).filter(n => !this.maze[n.y][n.x]);
        const n = opts[randInt(0, opts.length - 1)];
        if (n) { sh.x = n.x; sh.y = n.y; }
        sh.timer = 0.7;
      }
    }
  }

  private light(x: number, y: number) {
    const near = Math.hypot(x - this.p.x, y - this.p.y) <= LIGHT ? 0.7 : 0;
    return Math.max(near, this.seen[y][x]);
  }

  draw(s: Screen) {
    s.clear(0);
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if (!this.maze[y][x]) continue;
      const b = this.light(x, y);
      if (b > 0.55) s.rect(OX + x * T, OY + y * T, T, T, 2);
      else if (b > 0.12) s.rect(OX + x * T, OY + y * T, T, T, 1);
    }

    const blink = Math.floor(this.time * 4) % 2 === 0;
    const ex = OX + this.exit.x * T, ey = OY + this.exit.y * T;
    if (this.exitOpen) {
      s.frame(ex, ey, T, T, blink ? 3 : 2);
      s.rect(ex + 3, ey + 3, 2, 2, 3);
    } else if (this.light(this.exit.x, this.exit.y) > 0.12) {
      s.frame(ex + 1, ey + 1, T - 2, T - 2, 1);
    }

    for (const sh of this.shards) {
      if (this.light(sh.x, sh.y) <= 0.12) continue;
      const x = OX + sh.x * T + 4, y = OY + sh.y * T + 1;
      s.rect(x - 1, y, 2, 6, 3);
      s.rect(x - 2, y + 2, 4, 2, 3);
    }

    for (const sh of this.shades) {
      const x = OX + sh.x * T, y = OY + sh.y * T;
      if (this.light(sh.x, sh.y) > 0.12) {
        s.rect(x + 1, y + 1, 6, 6, 3);
        s.rect(x + 1, y + 6, 1, 1, 0);
        s.rect(x + 4, y + 6, 1, 1, 0);
        s.rect(x + 2, y + 3, 1, 1, 0);
        s.rect(x + 5, y + 3, 1, 1, 0);
      } else if (sh.target && blink) {
        // hunting shades give themselves away with their eyes
        s.rect(x + 2, y + 3, 1, 1, 2);
        s.rect(x + 5, y + 3, 1, 1, 2);
      }
    }

    if (this.pulse) s.circle(OX + this.pulse.x * T + 4, OY + this.pulse.y * T + 4, this.pulse.r * T, 3, 1);

    const px = OX + this.p.x * T, py = OY + this.p.y * T;
    s.rect(px + 2, py + 2, 4, 4, 3);
    s.circle(px + 4, py + 4, 5, 1, 1);

    s.text(String(this.score), 2, 2, 3);
    s.text('LV' + this.level, 52, 2, 2);
    for (let i = 0; i < SHARDS; i++) s.rect(82 + i * 6, 2, 4, 5, i < SHARDS - this.shards.length ? 3 : 1);
    s.text('PULSE', 106, 2, this.cooldown ? 1 : 3);
    s.rect(127, 4, Math.round(30 * (1 - this.cooldown / 1.1)), 1, this.cooldown ? 1 : 3);

    if (this.banner > 0) {
      s.rect(30, 60, 100, 22, 0);
      s.frame(30, 60, 100, 22, 3);
      s.text('LEVEL ' + this.level, W / 2, 64, 3, { align: 'center' });
      s.text('FIND 3 SHARDS', W / 2, 73, 2, { align: 'center' });
    }
  }
}

const DIR = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } } as const;
const NEIGHBORS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
