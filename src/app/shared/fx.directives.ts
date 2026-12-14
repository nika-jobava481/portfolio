import { Directive, ElementRef, NgZone, OnDestroy, OnInit, afterNextRender, inject } from '@angular/core';

/** Fades/slides the element in the first time it scrolls into view. Stagger with style="--d: n". */
@Directive({ selector: '[appReveal]' })
export class RevealDirective implements OnDestroy {
  private el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private io?: IntersectionObserver;

  // afterNextRender: browser only, so the prerendered HTML is never hidden
  private start = afterNextRender(() => {
    this.el.classList.add('reveal');
    this.io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        this.el.classList.add('is-visible');
        this.io?.disconnect();
      }
    }, { rootMargin: '0px 0px -60px 0px' });
    this.io.observe(this.el);
  });

  ngOnDestroy() { this.io?.disconnect(); }
}

/** Feeds the cursor position to CSS (--mx/--my) for the card spotlight glow. */
@Directive({ selector: '[appSpotlight]' })
export class SpotlightDirective implements OnInit, OnDestroy {
  private el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private zone = inject(NgZone);
  private onMove = (e: PointerEvent) => {
    const r = this.el.getBoundingClientRect();
    this.el.style.setProperty('--mx', `${e.clientX - r.left}px`);
    this.el.style.setProperty('--my', `${e.clientY - r.top}px`);
  };

  ngOnInit() {
    // outside Angular: pointermove would otherwise run change detection on every event
    this.zone.runOutsideAngular(() => this.el.addEventListener('pointermove', this.onMove, { passive: true }));
  }

  ngOnDestroy() { this.el.removeEventListener('pointermove', this.onMove); }
}
