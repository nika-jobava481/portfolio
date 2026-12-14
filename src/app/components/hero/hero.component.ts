import { Component, ElementRef, NgZone, OnDestroy, ViewChild, afterNextRender, inject } from '@angular/core';
import { PROFILE } from '../../profile';
import { IconComponent } from '../../shared/icon.component';
import { startHeroScene } from './hero-scene';

const STACK = ['Angular', 'TypeScript', 'PixiJS', 'SCSS', 'JavaScript', 'HTML5', 'REST APIs', 'Jest', 'Git', 'CI/CD'];

@Component({
  selector: 'app-hero',
  imports: [IconComponent],
  templateUrl: './hero.component.html',
  styleUrl: './hero.component.scss',
})
export class HeroComponent implements OnDestroy {
  @ViewChild('stage', { static: true }) stage!: ElementRef<HTMLElement>;
  @ViewChild('hero', { static: true }) hero!: ElementRef<HTMLElement>;
  readonly p = PROFILE;
  readonly marquee = [...STACK, ...STACK]; // doubled so the loop is seamless
  private zone = inject(NgZone);
  private cleanup?: () => void;
  private destroyed = false;

  private start = afterNextRender(() => {
    // without WebGL the hero just keeps its CSS background
    this.zone.runOutsideAngular(() =>
      startHeroScene(this.stage.nativeElement, this.hero.nativeElement)
        .then(stop => (this.destroyed ? stop() : (this.cleanup = stop)))
        .catch(err => console.warn('Hero scene disabled:', err)),
    );
  });

  ngOnDestroy() {
    this.destroyed = true;
    this.cleanup?.();
  }
}
