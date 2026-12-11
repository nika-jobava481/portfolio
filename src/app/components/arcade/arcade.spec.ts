import { Button, Input, Sfx } from './engine';
import { distances, generateMaze } from './games/lumen';
import { Orbit } from './games/orbit';
import { Grapple } from './games/grapple';
import { Lumen } from './games/lumen';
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

  it('runs every game through random input without crashing', () => {
    const buttons: Button[] = ['up', 'down', 'left', 'right', 'a', 'b'];
    for (const game of [new Orbit(), new Grapple(), new Lumen()]) {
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

describe('NJ OS launcher', () => {
  const tap = (rt: PocketRuntime, input: Input, b: Button) => {
    input.set(b, true);
    rt.tick(input, new Sfx());
    input.set(b, false);
  };

  it('opens the Projects folder and a project, then goes back home', () => {
    const projects = [{ title: 'Demo', description: 'x', tech: [], live: 'https://example.com' }];
    const rt = new PocketRuntime([new Orbit(), new Grapple(), new Lumen()], projects);
    const input = new Input();
    for (let i = 0; i < 200; i++) rt.tick(input, new Sfx()); // finish the boot screen
    expect(rt.state).toBe('home');

    tap(rt, input, 'left'); // wraps from Orbit to the folder
    tap(rt, input, 'a');
    expect(rt.state).toBe('folder');
    tap(rt, input, 'a');
    expect(rt.state).toBe('project');
    expect(rt.linkForA()).toBe('https://example.com');
    tap(rt, input, 'b');
    tap(rt, input, 'b');
    expect(rt.state).toBe('home');
  });

  it('scrolls the project list with the wheel and hands over to the page at the ends', () => {
    const projects = [1, 2, 3].map(n => ({ title: 'P' + n, description: 'x', tech: [], live: 'https://example.com/' + n }));
    const rt = new PocketRuntime([new Orbit()], projects);
    const input = new Input();
    const sfx = new Sfx();
    for (let i = 0; i < 200; i++) rt.tick(input, sfx);
    expect(rt.scroll(100, sfx)).toBeFalse(); // home screen: page scrolls
    tap(rt, input, 'right');
    tap(rt, input, 'a');
    expect(rt.scroll(-100, sfx)).toBeFalse(); // already at the top
    expect(rt.scroll(100, sfx)).toBeTrue();
    for (let i = 0; i < 6; i++) expect(rt.scroll(10, sfx)).toBeTrue(); // trackpad
    expect(rt.scroll(100, sfx)).toBeFalse(); // at the bottom
    tap(rt, input, 'a');
    expect(rt.linkForA()).toBe('https://example.com/3');
  });

  it('shows an empty folder without crashing when there are no projects', () => {
    const rt = new PocketRuntime([new Orbit()], []);
    const input = new Input();
    for (let i = 0; i < 200; i++) rt.tick(input, new Sfx());
    tap(rt, input, 'right');
    tap(rt, input, 'a');
    tap(rt, input, 'a'); // nothing to open
    expect(rt.state).toBe('folder');
    expect(rt.linkForA()).toBeUndefined();
  });
});
