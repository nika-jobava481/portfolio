import { Game, Input, STEP, Screen, Sfx, W, randInt } from '../engine';

export const SIZE = 5;
export const CRITICAL = 10;
export const LEAD = 99;
export type Board = number[]; // SIZE x SIZE, 0 = empty
export type Dir = 'up' | 'down' | 'left' | 'right';
interface Move { from: number; to: number; value: number }

const DIRS: Dir[] = ['up', 'down', 'left', 'right'];
const CELL = 24;
const OX = 4;
const OY = 11;
const SLIDE = 0.1;
const BLAST = 0.35;

/** Slides everything one way. Atoms that meet add up (once per move); past critical they turn to lead, which never merges. */
export function slide(board: Board, dir: Dir): { board: Board; moves: Move[]; changed: boolean } {
  const out: Board = Array(SIZE * SIZE).fill(0);
  const moves: Move[] = [];
  for (let line = 0; line < SIZE; line++) {
    const at = (n: number) => {
      const i = dir === 'left' || dir === 'up' ? n : SIZE - 1 - n;
      return dir === 'left' || dir === 'right' ? line * SIZE + i : i * SIZE + line;
    };
    let slot = -1;
    let canMerge = false;
    for (let n = 0; n < SIZE; n++) {
      const value = board[at(n)];
      if (!value) continue;
      if (canMerge && value !== LEAD) {
        const sum = out[at(slot)] + value;
        out[at(slot)] = sum > CRITICAL ? LEAD : sum;
        canMerge = false;
      } else {
        out[at(++slot)] = value;
        canMerge = value !== LEAD;
      }
      moves.push({ from: at(n), to: at(slot), value });
    }
  }
  return { board: out, moves, changed: moves.some(m => m.from !== m.to) };
}

/** Every critical atom clears itself and the 4 cells beside it, lead included. */
export function explode(board: Board): { board: Board; blasts: number; hit: number[] } {
  const hit = new Set<number>();
  let blasts = 0;
  board.forEach((v, i) => {
    if (v !== CRITICAL) return;
    blasts++;
    const x = i % SIZE, y = Math.floor(i / SIZE);
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < SIZE && ny < SIZE) hit.add(ny * SIZE + nx);
    }
  });
  return { board: board.map((v, i) => (hit.has(i) ? 0 : v)), blasts, hit: [...hit] };
}

/** Slide atoms together to hit exactly 10. Overshoot and you're stuck with lead until something explodes beside it. Lead also drops on a countdown that keeps getting shorter. */
export class Fission implements Game {
  readonly id = 'fission';
  readonly title = 'Fission';
  readonly help = [
    'Atoms that meet add up. Exactly 10',
    'explodes and clears the cells beside',
    'it. Over 10 turns to lead, and lead',
    'never merges. Do not fill the board.',
  ];
  readonly keys: [string, string][] = [['D-PAD', 'SLIDE ALL ATOMS']];
  score = 0;

  private board: Board = [];
  private next = 1;
  private turns = 0;
  private leadIn = 0;
  private moves: Move[] = [];
  private slideT = 0;
  private blastT = 0;
  private hit: number[] = [];
  private gain = 0;
  private queued: Dir | null = null;

  start() {
    this.score = 0;
    this.board = Array(SIZE * SIZE).fill(0);
    this.slideT = this.blastT = this.gain = 0;
    this.queued = null;
    this.hit = [];
    this.turns = 0;
    this.leadIn = 6;
    for (let i = 0; i < 4; i++) this.spawn(randInt(1, 4));
    this.next = randInt(1, 5);
  }

  private spawn(value: number) {
    const empty = this.board.flatMap((v, i) => (v ? [] : [i]));
    if (!empty.length) return;
    this.board[empty[randInt(0, empty.length - 1)]] = value;
  }

  update(input: Input, sfx: Sfx): boolean {
    this.queued = DIRS.find(d => input.pressed(d)) ?? this.queued; // keeps quick presses made during an animation

    if (this.slideT > 0) {
      this.slideT -= STEP;
      if (this.slideT > 0) return false;
      const { blasts, hit } = explode(this.board);
      if (blasts) {
        const leads = hit.filter(i => this.board[i] === LEAD).length;
        this.gain = (10 * hit.filter(i => this.board[i]).length + 20 * leads) * blasts;
        this.score += this.gain;
        this.hit = hit;
        this.blastT = BLAST;
        sfx.tone(160, 0.4, { to: 40, type: 'sawtooth', vol: 0.07 });
        sfx.tone(900, 0.2, { to: 1600 });
        return false;
      }
      return this.endTurn();
    }
    if (this.blastT > 0) {
      this.blastT -= STEP;
      if (this.blastT > 0) return false;
      this.board = explode(this.board).board;
      this.hit = [];
      return this.endTurn();
    }

    if (!this.queued) return false;
    const res = slide(this.board, this.queued);
    this.queued = null;
    if (!res.changed) return false;
    const madeLead = res.board.filter(v => v === LEAD).length > this.board.filter(v => v === LEAD).length;
    sfx.tone(madeLead ? 110 : 320, madeLead ? 0.2 : 0.04);
    this.board = res.board;
    this.moves = res.moves;
    this.slideT = SLIDE;
    return false;
  }

  private endTurn(): boolean {
    this.turns++;
    this.spawn(this.next);
    this.next = randInt(1, 5);
    if (--this.leadIn <= 0) {
      this.spawn(LEAD);
      this.leadIn = Math.max(2, 6 - Math.floor(this.turns / 40));
    }
    return DIRS.every(d => !slide(this.board, d).changed);
  }

  draw(s: Screen) {
    s.clear(0);
    s.text(String(this.score), OX, 3, 3);
    for (let i = 0; i < SIZE * SIZE; i++) {
      const [x, y] = this.pos(i);
      s.rect(x + 11, y + 11, 1, 1, 1);
    }
    s.frame(OX - 2, OY - 2, SIZE * CELL + 3, SIZE * CELL + 3, 1);

    if (this.slideT > 0) {
      const p = 1 - this.slideT / SLIDE;
      for (const m of this.moves) {
        const [ax, ay] = this.pos(m.from), [bx, by] = this.pos(m.to);
        this.atom(s, ax + (bx - ax) * p, ay + (by - ay) * p, m.value);
      }
    } else {
      const flash = Math.floor(this.blastT * 16) % 2 === 0;
      this.board.forEach((v, i) => {
        const [x, y] = this.pos(i);
        if (this.hit.includes(i)) s.rect(x, y, CELL - 1, CELL - 1, flash ? 3 : 2);
        if (v && !(this.hit.includes(i) && flash)) this.atom(s, x, y, v);
      });
      if (this.blastT > 0) {
        const cx = OX + (SIZE * CELL) / 2, w = s.textWidth('+' + this.gain, 2) + 8;
        s.rect(cx - w / 2, 63, w, 16, 0);
        s.text('+' + this.gain, cx, 66, 3, { scale: 2, align: 'center' });
      }
    }

    const px = (OX + SIZE * CELL + W) / 2 + 1;
    s.text('NEXT', px, 14, 2, { align: 'center' });
    this.atom(s, px - 12, 22, this.next);
    s.text('MAKE', px, 62, 2, { align: 'center' });
    s.text('10', px, 71, 3, { scale: 2, align: 'center' });
    s.text('LEAD IN', px, 98, 2, { align: 'center' });
    s.text(String(this.leadIn), px, 107, this.leadIn === 1 ? 3 : 2, { scale: 2, align: 'center' });
  }

  private pos(i: number): [number, number] {
    return [OX + (i % SIZE) * CELL, OY + Math.floor(i / SIZE) * CELL];
  }

  private atom(s: Screen, x: number, y: number, v: number) {
    const n = CELL - 1;
    if (v === LEAD) {
      s.rect(x + 1, y + 1, n - 2, n - 2, 1);
      s.line(x + 6, y + 6, x + 16, y + 16, 0);
      s.line(x + 16, y + 6, x + 6, y + 16, 0);
      return;
    }
    const fill = v <= 3 ? 1 : v <= 6 ? 2 : 3;
    s.rect(x + 2, y + 1, n - 4, n - 2, fill);
    s.rect(x + 1, y + 2, n - 2, n - 4, fill);
    s.text(String(v), x + n / 2 + 0.5, y + 7, fill === 1 ? 3 : 0, { scale: 2, align: 'center' });
  }
}
