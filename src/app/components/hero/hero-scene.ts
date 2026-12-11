import type { Sprite } from 'pixi.js';

type Dot = { s: Sprite; hx: number; hy: number; x: number; y: number; vx: number; vy: number };
type Ripple = { x: number; y: number; t0: number };

const GAP = 30;          // grid spacing, px
const RADIUS = 160;      // cursor influence radius, px
const SPRING = 55;       // pull back to home position
const DAMPING = 7;
const PUSH = 4200;       // cursor repel strength
const RIPPLE_SPEED = 560;
const RIPPLE_LIFE = 1.6; // seconds
const IMPULSE = 9000;

const BASE = 0x2c3142;
const LIME = 0xc6ff3d;
const VIOLET = 0x8b7bff;

function mix(a: number, b: number, t: number): number {
  const ar = a >> 16, ag = (a >> 8) & 255, ab = a & 255;
  const br = b >> 16, bg = (b >> 8) & 255, bb = b & 255;
  return (Math.round(ar + (br - ar) * t) << 16) | (Math.round(ag + (bg - ag) * t) << 8) | Math.round(ab + (bb - ab) * t);
}

/**
 * Interactive dot field behind the hero: dots dodge the cursor, clicks send shockwaves,
 * and a wandering attractor keeps it alive on touch devices. Returns a cleanup function.
 */
export async function startHeroScene(host: HTMLElement, clickTarget: HTMLElement): Promise<() => void> {
  const { Application, Container, Graphics, Sprite } = await import('pixi.js');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const app = new Application();
  await app.init({
    width: host.clientWidth,
    height: host.clientHeight,
    backgroundAlpha: 0,
    antialias: true,
    resolution: Math.min(window.devicePixelRatio || 1, 2),
    autoDensity: true,
  });
  host.appendChild(app.canvas);

  const tex = app.renderer.generateTexture(new Graphics().circle(0, 0, 16).fill(0xffffff));
  const layer = new Container();
  app.stage.addChild(layer);

  let dots: Dot[] = [];
  const build = () => {
    layer.removeChildren().forEach(c => c.destroy());
    const w = app.screen.width, h = app.screen.height;
    const cols = Math.ceil(w / GAP) + 1, rows = Math.ceil(h / GAP) + 1;
    const ox = (w - (cols - 1) * GAP) / 2, oy = (h - (rows - 1) * GAP) / 2;
    dots = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const s = new Sprite(tex);
        s.anchor.set(0.5);
        const hx = ox + c * GAP, hy = oy + r * GAP;
        s.position.set(hx, hy);
        layer.addChild(s);
        dots.push({ s, hx, hy, x: hx, y: hy, vx: 0, vy: 0 });
      }
    }
  };

  const pointer = { x: -1e4, y: -1e4, last: -1e4 };
  const ripples: Ripple[] = [];
  let t = 0;

  const onMove = (e: PointerEvent) => {
    const r = host.getBoundingClientRect();
    pointer.x = e.clientX - r.left;
    pointer.y = e.clientY - r.top;
    pointer.last = t;
  };
  const onDown = (e: PointerEvent) => {
    if ((e.target as HTMLElement).closest('a, button')) return;
    const r = host.getBoundingClientRect();
    ripples.push({ x: e.clientX - r.left, y: e.clientY - r.top, t0: t });
  };

  const step = (dt: number) => {
    t += dt;
    const w = app.screen.width, h = app.screen.height;
    // reduced motion: no autonomous wanderer, the grid only reacts to the user
    const idle = !reduceMotion && t - pointer.last > 2.5;
    // idle: a slow Lissajous wanderer stands in for the cursor
    const px = idle ? w * (0.62 + 0.28 * Math.sin(t * 0.33)) : pointer.x;
    const py = idle ? h * (0.45 + 0.3 * Math.sin(t * 0.47 + 1)) : pointer.y;
    while (ripples.length && t - ripples[0].t0 > RIPPLE_LIFE) ripples.shift();
    const damp = Math.exp(-DAMPING * dt);

    for (const d of dots) {
      let ax = (d.hx - d.x) * SPRING, ay = (d.hy - d.y) * SPRING;
      let glow = 0, ring = 0;

      const dx = d.x - px, dy = d.y - py, dist2 = dx * dx + dy * dy;
      if (dist2 < RADIUS * RADIUS) {
        const dist = Math.sqrt(dist2) || 1;
        const f = 1 - dist / RADIUS;
        ax += (dx / dist) * f * f * PUSH;
        ay += (dy / dist) * f * f * PUSH;
        glow = f;
      }

      for (const rp of ripples) {
        const age = t - rp.t0;
        const rx = d.hx - rp.x, ry = d.hy - rp.y;
        const dd = Math.sqrt(rx * rx + ry * ry) || 1;
        const k = 1 - Math.abs(dd - age * RIPPLE_SPEED) / 70;
        if (k > 0) {
          const amt = k * (1 - age / RIPPLE_LIFE);
          ax += (rx / dd) * amt * IMPULSE;
          ay += (ry / dd) * amt * IMPULSE;
          if (amt > ring) ring = amt;
        }
      }

      d.vx = (d.vx + ax * dt) * damp;
      d.vy = (d.vy + ay * dt) * damp;
      d.x += d.vx * dt;
      d.y += d.vy * dt;

      const shimmer = reduceMotion ? 0.5 : 0.5 + 0.5 * Math.sin(t * 1.1 - (d.hx + d.hy) * 0.008);
      d.s.position.set(d.x, d.y);
      d.s.scale.set(0.07 + shimmer * 0.025 + glow * 0.17 + ring * 0.14);
      d.s.alpha = 0.45 + shimmer * 0.2 + glow * 0.35 + ring * 0.35;
      d.s.tint = ring > glow ? mix(BASE, VIOLET, Math.min(1, ring * 1.4)) : mix(BASE, LIME, Math.min(1, glow * 1.3));
    }
  };

  build();
  app.ticker.add(tk => step(Math.min(tk.deltaMS, 50) / 1000));
  window.addEventListener('pointermove', onMove, { passive: true });
  clickTarget.addEventListener('pointerdown', onDown);

  const ro = new ResizeObserver(() => {
    if (!host.clientWidth || !host.clientHeight) return;
    app.renderer.resize(host.clientWidth, host.clientHeight);
    build();
  });
  ro.observe(host);

  // stop rendering while the hero is scrolled out of view
  const io = new IntersectionObserver(([e]) => {
    if (e.isIntersecting) app.ticker.start(); else app.ticker.stop();
  });
  io.observe(host);

  return () => {
    window.removeEventListener('pointermove', onMove);
    clickTarget.removeEventListener('pointerdown', onDown);
    ro.disconnect();
    io.disconnect();
    app.destroy(true, { children: true, texture: true });
  };
}
