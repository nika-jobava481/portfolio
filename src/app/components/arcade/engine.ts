// Tiny fantasy-console engine: 160x144 screen, 4-shade palette, 3x5 pixel font, input, beeps.

export const W = 160;
export const H = 144;
export const STEP = 1 / 60;

/** 0 = background … 3 = brightest. Lime LCD tint; the top shade is paler than the site accent so text stands apart from artwork. */
export const PALETTE = ['#090f05', '#2c4216', '#93c52a', '#e2ff9a'];
export type Shade = 0 | 1 | 2 | 3;

export type Button = 'up' | 'down' | 'left' | 'right' | 'a' | 'b' | 'start' | 'select';

/** Game contract: the console runtime owns menus, pause and game-over screens. */
export interface Game {
  readonly id: string;
  readonly title: string;
  /** Shown before the game starts. Max 37 characters a line, 4 lines. */
  readonly help: string[];
  /** [button, what it does] */
  readonly keys: [string, string][];
  score: number;
  start(): void;
  /** Fixed 1/60 s step. Return true when the game is over. */
  update(input: Input, sfx: Sfx): boolean;
  draw(s: Screen): void;
}

// ---------- input ----------

export class Input {
  private held = new Set<Button>();
  private hits = new Set<Button>(); // presses since the last tick, so quick taps aren't lost

  set(b: Button, down: boolean) {
    if (down) {
      if (!this.held.has(b)) this.hits.add(b);
      this.held.add(b);
    } else {
      this.held.delete(b);
    }
  }
  isHeld(b: Button) { return this.held.has(b); }
  pressed(b: Button) { return this.hits.has(b); }
  endTick() { this.hits.clear(); }
  reset() { this.held.clear(); this.hits.clear(); }
}

// ---------- screen ----------

// 3x5 glyphs, rows top to bottom
const GLYPHS: Record<string, string> = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110',
  E: '111100110100111', F: '111100110100100', G: '011100101101011', H: '101101111101101',
  I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111',
  M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100',
  Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
  U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101',
  Y: '101101010010010', Z: '111001010100111',
  0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110',
  4: '101101111001001', 5: '111100110001110', 6: '011100111101111', 7: '111001010010010',
  8: '111101111101111', 9: '111101111001110',
  ' ': '000000000000000', '.': '000000000000010', ':': '000010000010000', '-': '000000111000000',
  '!': '010010010000010', '>': '100010001010100', '<': '001010100010001', '/': '001001010100100',
  '?': '110001010000010', '+': '000010111010000', "'": '010010000000000', '*': '000101010101000',
  ',': '000000000010100', '(': '010100100100010', ')': '010001001001010', '&': '010101010101011',
  '_': '000000000000111', '=': '000111000111000', '#': '101111101111101', '%': '101001010100101',
};

export class Screen {
  constructor(readonly ctx: CanvasRenderingContext2D) {
    ctx.imageSmoothingEnabled = false;
  }

  clear(c: Shade = 0) { this.rect(0, 0, W, H, c); }

  rect(x: number, y: number, w: number, h: number, c: Shade) {
    this.ctx.fillStyle = PALETTE[c];
    this.ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  frame(x: number, y: number, w: number, h: number, c: Shade) {
    this.rect(x, y, w, 1, c);
    this.rect(x, y + h - 1, w, 1, c);
    this.rect(x, y, 1, h, c);
    this.rect(x + w - 1, y, 1, h, c);
  }

  line(x0: number, y0: number, x1: number, y1: number, c: Shade, dash = 0) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= steps; i++) {
      if (dash && Math.floor(i / dash) % 2) continue;
      this.rect(x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps, 1, 1, c);
    }
  }

  /** Outline circle; `gap` > 0 makes it dotted. */
  circle(cx: number, cy: number, r: number, c: Shade, gap = 0) {
    const n = Math.max(8, Math.round(r * 6.3));
    for (let i = 0; i < n; i++) {
      if (gap && i % (gap + 1)) continue;
      const a = (i / n) * Math.PI * 2;
      this.rect(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 1, 1, c);
    }
  }

  disc(cx: number, cy: number, r: number, c: Shade) {
    for (let y = -r; y <= r; y++) {
      const w = Math.round(Math.sqrt(r * r - y * y));
      this.rect(cx - w, cy + y, w * 2 + 1, 1, c);
    }
  }

  textWidth(str: string, scale = 1) { return Math.max(0, str.length * 4 - 1) * scale; }

  text(str: string, x: number, y: number, c: Shade = 3, opts: { scale?: number; align?: 'left' | 'center' | 'right' } = {}) {
    const scale = opts.scale ?? 1;
    const upper = str.toUpperCase();
    if (opts.align === 'center') x -= this.textWidth(upper, scale) / 2;
    else if (opts.align === 'right') x -= this.textWidth(upper, scale);
    x = Math.round(x);
    this.ctx.fillStyle = PALETTE[c];
    for (const ch of upper) {
      const g = GLYPHS[ch] ?? GLYPHS[' '];
      for (let i = 0; i < 15; i++) {
        if (g[i] === '1') this.ctx.fillRect(x + (i % 3) * scale, Math.round(y) + Math.floor(i / 3) * scale, scale, scale);
      }
      x += 4 * scale;
    }
  }
}

// ---------- sound ----------

export class Sfx {
  muted = true;
  private ac?: AudioContext;

  /** Must be called from a user gesture (browsers block audio otherwise). */
  enable() {
    this.muted = false;
    this.ac ??= new AudioContext();
    void this.ac.resume();
  }

  tone(freq: number, dur = 0.08, opts: { type?: OscillatorType; vol?: number; to?: number; delay?: number } = {}) {
    if (this.muted || !this.ac) return;
    const t = this.ac.currentTime + (opts.delay ?? 0);
    const osc = this.ac.createOscillator();
    const gain = this.ac.createGain();
    osc.type = opts.type ?? 'square';
    osc.frequency.setValueAtTime(freq, t);
    if (opts.to) osc.frequency.exponentialRampToValueAtTime(opts.to, t + dur);
    gain.gain.setValueAtTime(opts.vol ?? 0.05, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(this.ac.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  melody(notes: [number, number][], type: OscillatorType = 'square') {
    let delay = 0;
    for (const [f, d] of notes) {
      this.tone(f, d, { type, delay });
      delay += d;
    }
  }
}

// ---------- high scores ----------

export const hiScore = {
  get(id: string): number {
    try { return Number(localStorage.getItem('njp-hi-' + id)) || 0; } catch { return 0; }
  },
  submit(id: string, score: number): boolean {
    if (score <= hiScore.get(id)) return false;
    try { localStorage.setItem('njp-hi-' + id, String(score)); } catch { /* private mode */ }
    return true;
  },
};

export const rand = (min: number, max: number) => min + Math.random() * (max - min);
export const randInt = (min: number, max: number) => Math.floor(rand(min, max + 1));
export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Greedy word wrap for the 4px-wide pixel font. */
export function wrap(text: string, maxChars: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    if (!word) continue;
    const next = line ? line + ' ' + word : word;
    if (next.length <= maxChars) { line = next; continue; }
    if (line) lines.push(line);
    line = word.length > maxChars ? word.slice(0, maxChars - 1) + '-' : word;
  }
  if (line) lines.push(line);
  return lines;
}
