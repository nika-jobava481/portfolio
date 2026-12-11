import { AfterViewInit, Component, ElementRef, NgZone, OnDestroy, ViewChild, inject, signal } from '@angular/core';
import { Button, H, Input, STEP, Screen, Sfx, W } from './engine';
import { PocketRuntime } from './runtime';
import { PROJECTS } from '../../projects';
import { Orbit } from './games/orbit';
import { Grapple } from './games/grapple';
import { Lumen } from './games/lumen';

const KEYS: Record<string, Button> = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  KeyX: 'a', Space: 'a', KeyK: 'a', KeyZ: 'b', KeyJ: 'b',
  Enter: 'start', ShiftLeft: 'select', ShiftRight: 'select', Backspace: 'select',
};
type Dir = 'up' | 'down' | 'left' | 'right';

@Component({
  selector: 'app-arcade',
  templateUrl: './arcade.component.html',
  styleUrl: './arcade.component.scss',
})
export class ArcadeComponent implements AfterViewInit, OnDestroy {
  @ViewChild('pocket', { static: true }) pocket!: ElementRef<HTMLElement>;
  @ViewChild('screen', { static: true }) canvas!: ElementRef<HTMLCanvasElement>;

  readonly focused = signal(false);
  readonly sound = signal(false);
  readonly pressedBtns = signal<ReadonlySet<Button>>(new Set());
  readonly dir = signal<Dir | null>(null);

  private zone = inject(NgZone);
  private input = new Input();
  private sfx = new Sfx();
  private runtime = new PocketRuntime([new Orbit(), new Grapple(), new Lumen()], PROJECTS);
  private screen!: Screen;
  private io?: IntersectionObserver;
  private raf = 0;
  private last = 0;
  private acc = 0;
  private visible = false;
  private dpadPointer: number | null = null;
  private screenHoldsA = false;

  ngAfterViewInit() {
    this.screen = new Screen(this.canvas.nativeElement.getContext('2d')!);
    this.runtime.draw(this.screen);
    this.zone.runOutsideAngular(() => {
      this.io = new IntersectionObserver(([e]) => {
        this.visible = e.isIntersecting;
        if (this.visible) this.loop();
        else { this.runtime.pause(); cancelAnimationFrame(this.raf); this.raf = 0; }
      }, { threshold: 0.15 });
      this.io.observe(this.pocket.nativeElement);
    });
  }

  ngOnDestroy() {
    this.io?.disconnect();
    cancelAnimationFrame(this.raf);
  }

  private loop() {
    if (this.raf) return;
    this.last = performance.now();
    const frame = (now: number) => {
      // cap catch-up so a backgrounded tab doesn't fast-forward the game
      this.acc = Math.min(this.acc + (now - this.last) / 1000, STEP * 5);
      this.last = now;
      while (this.acc >= STEP) {
        this.runtime.tick(this.input, this.sfx);
        this.acc -= STEP;
      }
      this.runtime.draw(this.screen);
      this.raf = this.visible ? requestAnimationFrame(frame) : 0;
    };
    this.raf = requestAnimationFrame(frame);
  }

  // ---- keyboard: only while the console has focus, so arrows still scroll the page otherwise ----

  onKey(e: KeyboardEvent, down: boolean) {
    if (e.code === 'Escape') { this.pocket.nativeElement.blur(); return; }
    const b = KEYS[e.code];
    if (!b || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    if (!e.repeat) this.set(b, down);
  }

  onFocusIn() { this.focused.set(true); }

  onFocusOut(e: FocusEvent) {
    if (this.pocket.nativeElement.contains(e.relatedTarget as Node)) return;
    this.focused.set(false);
    this.releaseAll();
    this.runtime.pause();
  }

  // ---- touch / mouse buttons ----

  press(e: PointerEvent, b: Button) {
    e.preventDefault(); // keeps focus on the console and stops double-tap zoom
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    this.focus();
    this.set(b, true);
    navigator.vibrate?.(8);
  }

  release(b: Button) { this.set(b, false); }

  dpad(e: PointerEvent) {
    if (e.type === 'pointerdown') {
      e.preventDefault();
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      this.dpadPointer = e.pointerId;
      this.focus();
    } else if (e.pointerId !== this.dpadPointer) {
      return;
    }
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    const d: Dir | null = Math.hypot(dx, dy) < r.width * 0.12 ? null
      : Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    this.setDir(d);
  }

  dpadEnd() {
    this.dpadPointer = null;
    this.setDir(null);
  }

  private setDir(d: Dir | null) {
    const prev = this.dir();
    if (d === prev) return;
    if (prev) this.set(prev, false);
    if (d) { this.set(d, true); navigator.vibrate?.(6); }
    this.dir.set(d);
  }

  // ---- mouse / touch on the screen itself ----

  screenDown(e: PointerEvent) {
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    this.focus();
    const [x, y] = this.toScreen(e);
    const res = this.runtime.pointer('down', x, y, this.sfx);
    if (res.url) window.open(res.url, '_blank', 'noopener');
    if (res.a) { this.screenHoldsA = true; this.set('a', true); }
  }

  screenMove(e: PointerEvent) {
    if (e.pointerType !== 'mouse' || e.buttons) return;
    const [x, y] = this.toScreen(e);
    this.runtime.pointer('move', x, y, this.sfx);
  }

  screenUp() {
    if (this.screenHoldsA) { this.screenHoldsA = false; this.set('a', false); }
  }

  screenWheel(e: WheelEvent) {
    if (!e.ctrlKey && this.runtime.scroll(e.deltaY, this.sfx)) e.preventDefault(); // ctrl+wheel is browser zoom
  }

  private toScreen(e: PointerEvent): [number, number] {
    const r = this.canvas.nativeElement.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H];
  }

  toggleSound() {
    if (this.sound()) {
      this.sfx.muted = true;
      this.sound.set(false);
    } else {
      this.sfx.enable();
      this.sound.set(true);
      this.sfx.tone(880, 0.06);
    }
    this.focus();
  }

  focus() { this.pocket.nativeElement.focus({ preventScroll: true }); }

  private set(b: Button, down: boolean) {
    // opened here, inside the key/tap handler, so the browser treats the new tab as user-initiated
    const url = b === 'a' && down ? this.runtime.linkForA() : undefined;
    if (url) window.open(url, '_blank', 'noopener');
    this.input.set(b, down);
    const next = new Set(this.pressedBtns());
    if (down) next.add(b); else next.delete(b);
    this.pressedBtns.set(next);
  }

  private releaseAll() {
    this.input.reset();
    this.dir.set(null);
    this.pressedBtns.set(new Set());
  }
}
