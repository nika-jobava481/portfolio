import { Button, Input, Sfx } from './engine';
import { LEAD, explode, slide } from './games/fission';
import { Grapple, nextAnchor } from './games/grapple';
import { distances, generateMaze } from './games/lumen';
import { createGames } from './games';
import { PocketRuntime } from './runtime';

describe('NJ Pocket games', () => {
  it('generates mazes where every open tile is reachable', () => {
    for (let i = 0; i < 50; i++) {
      const m = generateMaze();
      const d = distances(m, { x: 1, y: 1 });
      m.forEach((row, y) => row.forEach((wall, x) => {
        if (!wall) expect(d[y][x]).toBeLessThan(Infinity);
      }));
    }
  });

  it('places Grapple anchors on screen, in reach and never in a column', () => {
    let a = { x: 110, y: 0 };
    for (let i = 0; i < 2000; i++) {
      const b = nextAnchor(a, i * 10);
      expect(b.x).toBeGreaterThanOrEqual(14);
      expect(b.x).toBeLessThanOrEqual(146);
      expect(Math.abs(b.x - a.x)).toBeGreaterThanOrEqual(20);
      expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeLessThan(63);
      a = b;
    }
  });

  it('aims the Grapple rope at the next anchor, not a later one that happens to be nearer', () => {
    const g = new Grapple();
    g.start();
    const [last, next, later] = [{ x: 50, y: 100 }, { x: 95, y: 72 }, { x: 52, y: 44 }];
    g['anchors'] = [last, next, later];
    g['lastHook'] = last;
    g['p'] = { x: 50, y: 78 }; // 45 away from next, 34 from later
    expect(g['target']()).toBe(next);
    g['p'] = { x: 60, y: 60 }; // flew past next
    expect(g['target']()).toBe(later);
    g['anchors'] = [last];
    g['p'] = { x: 60, y: 120 }; // nothing above: the old one can save you
    expect(g['target']()).toBe(last);
  });

  it('has instructions that fit the screen for every game', () => {
    for (const game of createGames()) {
      expect(game.help.length).toBeGreaterThan(0);
      expect(game.help.length).toBeLessThan(5);
      expect(game.keys.length).toBeGreaterThan(0);
      for (const line of game.help) expect(line.length).withContext(line).toBeLessThan(38);
    }
  });

  it('runs every game through random input without crashing', () => {
    const buttons: Button[] = ['up', 'down', 'left', 'right', 'a', 'b'];
    for (const game of createGames()) {
      const input = new Input();
      const sfx = new Sfx(); // muted: no AudioContext needed
      game.start();
      for (let t = 0; t < 4000; t++) {
        if (t % 7 === 0) input.set(buttons[Math.floor(Math.random() * buttons.length)], Math.random() > 0.4);
        if (game.update(input, sfx)) game.start();
        input.endTick();
        expect(Number.isFinite(game.score)).toBeTrue();
      }
    }
  });
});

describe('Fission rules', () => {
  const row = (...cells: number[]) => [...cells, ...Array(20).fill(0)];

  it('adds atoms up once per move and turns anything over 10 into lead', () => {
    expect(slide(row(1, 3, 0, 2, 2), 'left').board).toEqual(row(4, 4, 0, 0, 0));
    expect(slide(row(1, 2, 3, 0, 0), 'right').board).toEqual(row(0, 0, 0, 1, 5));
    expect(slide(row(6, 4, 7, 5, 0), 'left').board).toEqual(row(10, LEAD, 0, 0, 0));
  });

  it('never merges lead and reports when nothing moved', () => {
    expect(slide(row(LEAD, LEAD, 3, 0, 0), 'left').changed).toBeFalse();
    expect(slide(row(2, LEAD, 3, 0, 0), 'left').board).toEqual(row(2, LEAD, 3, 0, 0));
  });

  it('explodes 10s and clears the neighbours, lead included', () => {
    const res = explode(row(2, LEAD, 10, 4, 5));
    expect(res.blasts).toBe(1);
    expect(res.board).toEqual(row(2, 0, 0, 0, 5));
    const middle = Array(25).fill(1);
    middle[12] = 10;
    expect(explode(middle).hit.sort((a, b) => a - b)).toEqual([7, 11, 12, 13, 17]); // not the diagonals
  });
});

describe('NJ OS launcher', () => {
  const tap = (rt: PocketRuntime, input: Input, b: Button) => {
    input.set(b, true);
    rt.tick(input, new Sfx());
    input.set(b, false);
  };

  it('opens the Projects folder and a project, then goes back home', () => {
    const projects = [{ title: 'Demo', description: 'x', tech: [], live: 'https://example.com' }];
    const rt = new PocketRuntime(createGames(), projects);
    const input = new Input();
    for (let i = 0; i < 200; i++) rt.tick(input, new Sfx()); // finish the boot screen
    expect(rt.state).toBe('home');

    tap(rt, input, 'a');
    expect(rt.state).toBe('folder');
    tap(rt, input, 'a');
    expect(rt.state).toBe('project');
    expect(rt.linkForA()).toBe('https://example.com');
    tap(rt, input, 'b');
    tap(rt, input, 'b');
    expect(rt.state).toBe('home');
  });

  it('shows instructions before a game, with a way back', () => {
    const rt = new PocketRuntime(createGames(), []);
    const input = new Input();
    for (let i = 0; i < 200; i++) rt.tick(input, new Sfx());
    tap(rt, input, 'right');
    tap(rt, input, 'a');
    expect(rt.state).toBe('intro');
    tap(rt, input, 'b');
    expect(rt.state).toBe('home');
    tap(rt, input, 'a');
    tap(rt, input, 'a');
    expect(rt.state).toBe('play');
  });

  it('scrolls the project list with the wheel and hands over to the page at the ends', () => {
    const projects = [1, 2, 3].map(n => ({ title: 'P' + n, description: 'x', tech: [], live: 'https://example.com/' + n }));
    const rt = new PocketRuntime(createGames(), projects);
    const input = new Input();
    const sfx = new Sfx();
    for (let i = 0; i < 200; i++) rt.tick(input, sfx);
    expect(rt.scroll(100, sfx)).toBeFalse(); // home screen: page scrolls
    tap(rt, input, 'a');
    expect(rt.scroll(-100, sfx)).toBeFalse(); // already at the top
    expect(rt.scroll(100, sfx)).toBeTrue();
    for (let i = 0; i < 6; i++) expect(rt.scroll(10, sfx)).toBeTrue(); // trackpad
    expect(rt.scroll(100, sfx)).toBeFalse(); // at the bottom
    tap(rt, input, 'a');
    expect(rt.linkForA()).toBe('https://example.com/3');
  });

  it('shows an empty folder without crashing when there are no projects', () => {
    const rt = new PocketRuntime(createGames(), []);
    const input = new Input();
    for (let i = 0; i < 200; i++) rt.tick(input, new Sfx());
    tap(rt, input, 'a');
    tap(rt, input, 'a'); // nothing to open
    expect(rt.state).toBe('folder');
    expect(rt.linkForA()).toBeUndefined();
  });
});
