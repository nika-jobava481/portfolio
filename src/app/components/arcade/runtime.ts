import { Game, H, Input, STEP, Screen, Sfx, Shade, W, hiScore, wrap } from './engine';
import type { Project } from '../../projects';

export type State = 'boot' | 'home' | 'folder' | 'project' | 'intro' | 'play' | 'pause' | 'over';

type Rect = { x: number; y: number; w: number; h: number };
type App = { kind: 'game'; game: Game } | { kind: 'folder' };

// home grid
const HOME_COLS = 4;
const TILE = 24;
// projects folder panel
const FX = 10, FY = 16, FW = 140, FH = 114;
const ROW_H = 22;
const ROWS_VISIBLE = 4;

/** "NJ OS": a tiny launcher (home screen + Projects folder) around the games, plus pause and game-over. */
export class PocketRuntime {
  state: State = 'boot';
  private t = 0;
  private homeSel = 0;
  private folderSel = 0;
  private wheel = 0;
  private game?: Game;
  private newBest = false;
  private readonly apps: App[];
  private wallpaper?: HTMLCanvasElement;
  private dimmed?: HTMLCanvasElement;

  constructor(readonly games: Game[], readonly projects: Project[]) {
    this.apps = [{ kind: 'folder' }, ...games.map(game => ({ kind: 'game' as const, game }))];
  }

  pause() {
    if (this.state === 'play') this.state = 'pause';
  }

  /** The link A would open right now. Called from the input handler so the new tab counts as a user gesture. */
  linkForA(): string | undefined {
    if (this.state !== 'project') return undefined;
    const p = this.projects[this.folderSel];
    return p?.live ?? p?.repo;
  }

  tick(input: Input, sfx: Sfx) {
    this.t += STEP;
    const go = input.pressed('a') || input.pressed('start');
    const back = input.pressed('b') || input.pressed('select');

    switch (this.state) {
      case 'boot':
        if (this.t > 0.85 && this.t - STEP <= 0.85) sfx.melody([[784, 0.07], [1175, 0.16]]);
        if (this.t > 1.8 || (this.t > 0.3 && go)) this.to('home');
        break;

      case 'home': {
        this.homeSel = this.move(input, this.homeSel, this.apps.length, HOME_COLS, sfx, true);
        if (go) this.openApp(sfx);
        break;
      }

      case 'folder':
        if (this.projects.length) {
          this.folderSel = this.move(input, this.folderSel, this.projects.length, 1, sfx, false);
          if (go) this.openProject(sfx);
        }
        if (back) { this.to('home'); sfx.tone(330, 0.05); }
        break;

      case 'project':
        // A is handled by linkForA() in the input handler
        if (back) { this.to('folder'); sfx.tone(330, 0.05); }
        break;

      case 'intro':
        if (go) { this.game!.start(); this.to('play'); sfx.tone(660, 0.06, { to: 990 }); }
        else if (back) { this.to('home'); sfx.tone(330, 0.05); }
        break;

      case 'play':
        if (input.pressed('start')) { this.to('pause'); sfx.tone(330, 0.05); break; }
        if (this.game!.update(input, sfx)) {
          this.newBest = hiScore.submit(this.game!.id, this.game!.score);
          this.to('over');
        }
        break;

      case 'pause':
        if (input.pressed('start') || input.pressed('a')) this.to('play');
        else if (back) this.to('home');
        break;

      case 'over':
        if (this.t < 0.6) break;
        if (go) { this.game!.start(); this.to('play'); }
        else if (back) this.to('home');
        break;
    }
    input.endTick();
  }

  private openApp(sfx: Sfx) {
    const app = this.apps[this.homeSel];
    sfx.tone(660, 0.06, { to: 990 });
    if (app.kind === 'folder') { this.folderSel = 0; this.to('folder'); }
    else { this.game = app.game; this.to('intro'); }
  }

  private openProject(sfx: Sfx) {
    this.to('project');
    sfx.tone(660, 0.05);
  }

  /**
   * Mouse/touch on the screen, in screen pixels. On menus it hovers, selects and opens things directly;
   * elsewhere (boot, games, pause, game over) the press acts as the A button.
   */
  pointer(type: 'move' | 'down', x: number, y: number, sfx: Sfx): { a?: boolean; url?: string } {
    const inside = (c: Rect) => x >= c.x && x < c.x + c.w && y >= c.y && y < c.y + c.h;
    const bottomBar = y >= H - 10;
    switch (this.state) {
      case 'home': {
        const i = this.apps.findIndex((_, i) => inside(this.homeCell(i)));
        if (i < 0) return {};
        if (i !== this.homeSel) { this.homeSel = i; if (type === 'move') sfx.tone(440, 0.02); }
        if (type === 'down') this.openApp(sfx);
        return {};
      }
      case 'folder': {
        if (type === 'move') {
          const i = this.projects.findIndex((_, i) => this.folderVisible(i) && inside(this.folderCell(i)));
          if (i >= 0 && i !== this.folderSel) { this.folderSel = i; sfx.tone(440, 0.02); }
          return {};
        }
        const i = this.projects.findIndex((_, i) => this.folderVisible(i) && inside(this.folderCell(i)));
        if (i >= 0) { this.folderSel = i; this.openProject(sfx); }
        else if (bottomBar || !inside({ x: FX, y: FY, w: FW, h: FH })) { this.to('home'); sfx.tone(330, 0.05); }
        return {};
      }
      case 'project':
        if (type !== 'down') return {};
        if (y < 12) { this.to('folder'); sfx.tone(330, 0.05); return {}; }
        if (bottomBar && x >= W / 2) { this.to('folder'); sfx.tone(330, 0.05); return {}; }
        if (bottomBar) return { url: this.linkForA() };
        return {};
      default:
        return type === 'down' ? { a: true } : {};
    }
  }

  /** Mouse wheel over the project list. Returns false when there is nothing to scroll, so the page can scroll instead. */
  scroll(deltaY: number, sfx: Sfx): boolean {
    const next = this.folderSel + Math.sign(deltaY);
    if (this.state !== 'folder' || !deltaY || next < 0 || next >= this.projects.length) {
      this.wheel = 0;
      return false;
    }
    this.wheel += deltaY; // trackpads send many tiny deltas, a mouse notch is ~100
    if (Math.abs(this.wheel) >= 60) {
      this.wheel = 0;
      this.folderSel = next;
      sfx.tone(440, 0.02);
    }
    return true;
  }

  private homeCell(i: number): Rect {
    return { x: (i % HOME_COLS) * 40, y: 16 + Math.floor(i / HOME_COLS) * 42, w: 40, h: 40 };
  }

  private get firstRow() {
    return Math.max(0, this.folderSel - ROWS_VISIBLE + 1);
  }

  private folderVisible(i: number) {
    return i >= this.firstRow && i < this.firstRow + ROWS_VISIBLE;
  }

  private folderCell(i: number): Rect {
    return { x: FX + 3, y: FY + 17 + (i - this.firstRow) * ROW_H, w: FW - 10, h: ROW_H };
  }

  /** Grid cursor movement. Left/right step (wrapping on the home screen), up/down jump a row. */
  private move(input: Input, sel: number, count: number, cols: number, sfx: Sfx, wrapAround: boolean) {
    let next = sel;
    if (input.pressed('right')) next = wrapAround ? (sel + 1) % count : Math.min(count - 1, sel + 1);
    if (input.pressed('left')) next = wrapAround ? (sel - 1 + count) % count : Math.max(0, sel - 1);
    if (input.pressed('down') && sel + cols < count) next = sel + cols;
    if (input.pressed('up') && sel - cols >= 0) next = sel - cols;
    if (next !== sel) sfx.tone(440, 0.03);
    return next;
  }

  private to(state: State) {
    this.state = state;
    this.t = 0;
  }

  // ---------------- drawing ----------------

  draw(s: Screen) {
    switch (this.state) {
      case 'boot': return this.drawBoot(s);
      case 'home': return this.drawHome(s);
      case 'folder': return this.drawFolder(s);
      case 'project': return this.drawProject(s);
      case 'intro': return this.drawIntro(s);
    }
    this.game!.draw(s);
    if (this.state === 'pause') {
      this.box(s, 42, 'PAUSED', ['START: RESUME', 'SELECT: HOME']);
    } else if (this.state === 'over') {
      const blink = Math.floor(this.t * 4) % 2 === 0;
      const best = this.newBest ? (blink ? 'NEW BEST!' : '') : 'BEST ' + hiScore.get(this.game!.id);
      const lines = ['SCORE ' + this.game!.score, best];
      if (this.t > 0.6) lines.push('', 'A: AGAIN  B: HOME');
      this.box(s, 38, 'GAME OVER', lines);
    }
  }

  private box(s: Screen, y: number, title: string, lines: string[]) {
    const h = 22 + lines.length * 8;
    s.rect(16, y, W - 32, h, 0);
    s.frame(16, y, W - 32, h, 3);
    s.frame(18, y + 2, W - 36, h - 4, 1);
    s.text(title, W / 2, y + 6, 3, { scale: 2, align: 'center' });
    lines.forEach((l, i) => s.text(l, W / 2, y + 20 + i * 8, i ? 2 : 3, { align: 'center' }));
  }

  private drawBoot(s: Screen) {
    s.clear(0);
    const p = Math.min(1, this.t / 0.8);
    const y = -24 + (1 - Math.pow(1 - p, 3)) * 66;
    s.text('NJ', W / 2, y, 3, { scale: 5, align: 'center' });
    if (this.t > 0.85) {
      s.text('OS', W / 2, 78, 2, { scale: 2, align: 'center' });
      const w = Math.min(1, (this.t - 0.85) / 0.4) * 70;
      s.rect(W / 2 - w / 2, 96, w, 1, 3);
    }
    if (this.t > 1.2) s.text('POCKET EDITION', W / 2, 120, 2, { align: 'center' });
  }

  private drawHome(s: Screen) {
    this.blitWallpaper(s, false);
    this.statusBar(s);
    this.apps.forEach((app, i) => {
      const col = i % HOME_COLS, row = Math.floor(i / HOME_COLS);
      const cx = col * 40 + 20;
      const y = 18 + row * 42;
      const on = i === this.homeSel;
      const label = app.kind === 'folder' ? 'PROJECTS' : app.game.title;
      this.tile(s, cx - TILE / 2, y - (on ? 1 : 0), on);
      this.icon(s, app.kind === 'folder' ? 'folder' : app.game.id, cx, y + 12 - (on ? 1 : 0), on);
      this.label(s, label, cx, y + TILE + 4, on);
    });
    this.hintBar(s, 'A OPEN', '<> MOVE');
  }

  private drawFolder(s: Screen) {
    this.blitWallpaper(s, true);
    this.statusBar(s);
    s.rect(FX, FY, FW, FH, 0);
    s.frame(FX, FY, FW, FH, 2);
    s.text('PROJECTS', FX + 6, FY + 5, 3);
    s.text(this.projects.length + (this.projects.length === 1 ? ' ITEM' : ' ITEMS'), FX + FW - 6, FY + 5, 2, { align: 'right' });
    s.rect(FX + 4, FY + 13, FW - 8, 1, 1);

    if (!this.projects.length) {
      this.icon(s, 'folder', W / 2, FY + 40, false);
      s.text('NOTHING HERE YET', W / 2, FY + 60, 2, { align: 'center' });
      s.text('PROJECTS ARE ON', W / 2, FY + 72, 2, { align: 'center' });
      s.text('THEIR WAY', W / 2, FY + 80, 2, { align: 'center' });
    } else {
      this.projects.forEach((p, i) => {
        if (!this.folderVisible(i)) return;
        const { x, y, w, h } = this.folderCell(i);
        const on = i === this.folderSel;
        if (on) { s.rect(x, y, w, h, 1); s.rect(x, y, 2, h, 3); }
        this.projectIcon(s, p, x + 6, y + 3);
        s.text(p.title.slice(0, 25), x + 27, y + 5, 3);
        if (p.tech.length) s.text(p.tech[0].slice(0, 25), x + 27, y + 13, 2);
      });
      const rows = this.projects.length;
      if (rows > ROWS_VISIBLE) {
        // scrollbar
        const trackH = ROWS_VISIBLE * ROW_H;
        const thumbH = (trackH * ROWS_VISIBLE) / rows;
        s.rect(FX + FW - 4, FY + 17, 1, trackH, 1);
        s.rect(FX + FW - 5, FY + 17 + ((trackH - thumbH) * this.firstRow) / (rows - ROWS_VISIBLE), 3, thumbH, 3);
      }
    }
    this.hintBar(s, this.projects.length ? 'A OPEN' : '', 'B BACK');
  }

  private drawIntro(s: Screen) {
    const g = this.game!;
    s.clear(0);
    this.tile(s, 6, 8, false);
    this.icon(s, g.id, 6 + TILE / 2, 8 + TILE / 2, false);
    s.text(g.title, 38, 10, 3, { scale: 2 });
    const best = hiScore.get(g.id);
    s.text(best ? 'BEST ' + best : 'HOW TO PLAY', 38, 25, 2);
    s.rect(6, 39, W - 12, 1, 1);

    g.help.forEach((line, i) => s.text(line, 6, 46 + i * 9, 3));
    g.keys.forEach(([key, does], i) => {
      const y = 92 + i * 14;
      const w = s.textWidth(key) + 6;
      s.rect(6, y - 3, w, 11, 2);
      s.text(key, 9, y, 0);
      s.text(does, 6 + w + 6, y, 3);
    });
    this.hintBar(s, Math.floor(this.t * 2) % 2 ? '' : 'A START', 'B BACK');
  }

  private drawProject(s: Screen) {
    const p = this.projects[this.folderSel];
    s.clear(0);
    s.rect(0, 0, W, 11, 1);
    s.text('< PROJECTS', 4, 3, 3);
    s.text((this.folderSel + 1) + '/' + this.projects.length, W - 4, 3, 2, { align: 'right' });

    const title = p.title.length > 18 ? p.title.slice(0, 17) + '.' : p.title;
    s.text(title, 6, 17, 3, { scale: 2 });
    s.rect(6, 30, 24, 1, 3);

    let y = 36;
    for (const line of wrap(p.description, 37).slice(0, 8)) { s.text(line, 6, y, 2); y += 7; }
    if (p.tech.length) {
      y += 3;
      for (const line of wrap(p.tech.join(' / '), 37).slice(0, 3)) { s.text(line, 6, y, 2); y += 7; }
    }

    const link = p.live ? 'A OPEN LIVE' : p.repo ? 'A OPEN CODE' : 'NO LINK YET';
    this.hintBar(s, link, 'B BACK');
  }

  // ---------------- pieces ----------------

  private statusBar(s: Screen) {
    s.rect(0, 0, W, 9, 0);
    s.text('NJ OS', 3, 2, 2);
    const d = new Date();
    const clock = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    s.text(clock, W / 2, 2, 3, { align: 'center' });
    // battery
    s.frame(W - 15, 2, 11, 5, 2);
    s.rect(W - 4, 3, 1, 3, 2);
    s.rect(W - 13, 4, 7, 1, 3);
  }

  private hintBar(s: Screen, left: string, right: string) {
    s.rect(0, H - 9, W, 9, 0);
    s.rect(0, H - 10, W, 1, 1);
    s.text(left, 4, H - 7, 2);
    s.text(right, W - 4, H - 7, 2, { align: 'right' });
  }

  private tile(s: Screen, x: number, y: number, on: boolean) {
    const bg = on ? 1 : 0, edge = on ? 3 : 2;
    s.rect(x + 1, y, TILE - 2, TILE, bg);
    s.rect(x, y + 1, TILE, TILE - 2, bg);
    s.rect(x + 2, y, TILE - 4, 1, edge);
    s.rect(x + 2, y + TILE - 1, TILE - 4, 1, edge);
    s.rect(x, y + 2, 1, TILE - 4, edge);
    s.rect(x + TILE - 1, y + 2, 1, TILE - 4, edge);
    for (const [dx, dy] of [[1, 1], [TILE - 2, 1], [1, TILE - 2], [TILE - 2, TILE - 2]]) s.rect(x + dx, y + dy, 1, 1, edge);
  }

  private label(s: Screen, text: string, cx: number, y: number, on: boolean) {
    const t = text.length > 9 ? text.slice(0, 8) + '.' : text;
    const w = s.textWidth(t) + 4;
    s.rect(cx - w / 2, y - 2, w, 9, on ? 3 : 0); // plate, so labels read over the wallpaper
    s.text(t, cx, y, on ? 0 : 3, { align: 'center' });
  }

  private icon(s: Screen, id: string, cx: number, cy: number, on: boolean) {
    const hi = 3, mid = on ? 3 : 2;
    if (id === 'orbit') {
      s.circle(cx, cy, 8, 2, 1);
      s.disc(cx, cy, 3, hi);
      s.rect(cx + 4, cy - 8, 3, 3, mid);
    } else if (id === 'grapple') {
      s.frame(cx + 2, cy - 9, 4, 4, hi);
      s.line(cx + 3, cy - 5, cx - 4, cy + 3, 2);
      s.rect(cx - 7, cy + 3, 5, 5, mid);
    } else if (id === 'lumen') {
      s.circle(cx, cy, 9, 1, 1);
      s.circle(cx, cy, 5, 2, 1);
      s.rect(cx - 1, cy - 1, 3, 3, hi);
    } else if (id === 'replay') {
      s.frame(cx - 8, cy - 7, 6, 6, 1);
      s.frame(cx - 4, cy - 3, 6, 6, 2);
      s.rect(cx + 1, cy + 2, 6, 6, hi);
    } else if (id === 'beacon') {
      s.rect(cx - 8, cy - 2, 5, 9, mid);
      s.rect(cx - 7, cy - 5, 3, 3, hi);
      for (const dy of [-5, -2, 1]) s.line(cx - 2, cy - 4, cx + 8, cy - 2 + dy, 2);
    } else if (id === 'fission') {
      s.disc(cx - 4, cy + 3, 4, mid);
      s.disc(cx + 5, cy - 4, 3, hi);
      for (const [dx, dy] of [[-7, -7], [-2, -8], [7, 4], [3, 8]]) s.rect(cx + dx, cy + dy, 2, 2, 2);
    } else if (id === 'polar') {
      s.disc(cx, cy, 8, 2);
      s.rect(cx, cy - 8, 9, 17, 0);
      s.circle(cx, cy, 8, hi);
      s.rect(cx - 6, cy, 5, 1, 0);
      s.rect(cx + 2, cy, 5, 1, hi);
      s.rect(cx + 4, cy - 2, 1, 5, hi);
    } else if (id === 'folder') {
      s.rect(cx - 8, cy - 7, 7, 3, 2);
      s.rect(cx - 8, cy - 5, 16, 11, 2);
      s.rect(cx - 8, cy - 3, 16, 10, hi);
      s.rect(cx - 6, cy, 12, 1, 2);
    }
  }

  private projectIcon(s: Screen, p: Project, x: number, y: number) {
    if (p.pixelIcon) {
      p.pixelIcon.forEach((row, dy) => [...row].forEach((c, dx) => c !== '.' && s.rect(x + dx, y + dy, 1, 1, Number(c) as Shade)));
      return;
    }
    s.frame(x, y, 15, 16, 2);
    s.text(p.title.charAt(0), x + 7.5, y + 3, 3, { scale: 2, align: 'center' });
  }

  private blitWallpaper(s: Screen, dim: boolean) {
    if (!this.wallpaper) [this.wallpaper, this.dimmed] = [makeWallpaper(false), makeWallpaper(true)];
    s.ctx.drawImage(dim ? this.dimmed! : this.wallpaper, 0, 0);
  }
}

/** Pixel synthwave wallpaper (lime sun, ridge line, perspective grid), rendered once into an offscreen canvas. */
function makeWallpaper(dim: boolean): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const s = new Screen(canvas.getContext('2d')!);
  const HORIZON = 114;
  s.clear(0);

  // stars, kept below the icon labels so they never read as punctuation
  for (let i = 0; i < 34; i++) s.rect((i * 73 + 11) % W, 54 + ((i * 37) % 36), 1, 1, 1);
  // haze near the horizon (ordered dither)
  for (let y = 84; y < HORIZON; y++) {
    for (let x = 0; x < W; x++) {
      const density = (y - 84) / (HORIZON - 84);
      if (((x * 7 + y * 13) % 16) / 16 < density * 0.25) s.rect(x, y, 1, 1, 1);
    }
  }
  // sun with synthwave cut lines
  const sx = 100, sy = 111, r = 15; // low enough to stay clear of the icons
  for (let y = sy - r; y < HORIZON; y++) {
    // horizontal gaps that get thicker towards the horizon
    const cut = y >= sy - 3 && (y - sy + 3) % 5 < Math.min(3, 1 + Math.floor((y - sy + 3) / 8));
    if (cut) continue;
    const w = Math.round(Math.sqrt(Math.max(0, r * r - (y - sy) ** 2)));
    s.rect(sx - w, y, w * 2 + 1, 1, 2);
  }
  // mountains
  for (let x = 0; x < W; x++) {
    const h = 5 + 3 * Math.sin(x * 0.06) + 2 * Math.sin(x * 0.17 + 1) + (x < 60 ? 6 * Math.sin((x / 60) * Math.PI) : 0);
    const top = Math.round(HORIZON - Math.max(2, h));
    s.rect(x, top, 1, HORIZON - top, 1);
  }
  // ground grid
  s.rect(0, HORIZON, W, H - HORIZON, 0);
  s.rect(0, HORIZON, W, 1, 2);
  for (let k = 1; k < 9; k++) {
    const y = HORIZON + Math.round(k * k * 0.7);
    if (y < H) s.rect(0, y, W, 1, 1);
  }
  for (let i = -12; i <= 12; i++) s.line(80 + i * 5, HORIZON, 80 + i * 26, H, 1);

  if (dim) {
    // checkerboard of background pixels behind the open folder
    for (let y = 0; y < H; y++) for (let x = (y % 2); x < W; x += 2) s.rect(x, y, 1, 1, 0);
  }
  return canvas;
}
