import { Component, DestroyRef, ElementRef, NgZone, ViewChild, afterNextRender, inject } from '@angular/core';
import { RevealDirective } from '../../shared/fx.directives';

@Component({
  selector: 'app-experience',
  imports: [RevealDirective],
  templateUrl: './experience.component.html',
  styleUrl: './experience.component.scss',
})
export class ExperienceComponent {
  @ViewChild('road', { static: true }) road!: ElementRef<HTMLElement>;
  private zone = inject(NgZone);
  private destroyRef = inject(DestroyRef);
  private onScroll = () => {
    // fill the rail up to the middle of the viewport
    const el = this.road.nativeElement, r = el.getBoundingClientRect();
    const progress = Math.min(1, Math.max(0, (innerHeight * 0.55 - r.top) / r.height));
    el.style.setProperty('--progress', progress.toFixed(3));
  };

  // NDA-safe: describes the kind of work, no product names, internals or numbers
  readonly jobs = [
    {
      title: 'Frontend & Web Game Developer',
      company: 'Crocobet · Croco Squad',
      location: 'Tbilisi, Georgia',
      period: 'Jan 2026 — Present',
      current: true,
      summary: 'Building customer-facing Angular features and real-time browser games with PixiJS for a high-traffic online entertainment platform.',
      points: [
        'Develop interactive, animation-heavy web games in PixiJS, with a focus on smooth performance on both mobile and desktop',
        'Build and maintain features in large-scale Angular applications used by a wide audience',
        'Connect game clients to backend services and live data',
        'Work closely with designers, artists and backend engineers to ship polished releases',
      ],
      tech: ['Angular', 'TypeScript', 'PixiJS', 'SCSS', 'Git'],
    },
    {
      title: 'Junior Software Developer',
      company: 'UGT',
      location: 'Tbilisi, Georgia',
      period: 'Aug 2023 — Dec 2025',
      current: false,
      summary: 'Frontend developer on enterprise Angular applications in an Agile team.',
      points: [
        'Built a custom internal NPM package that streamlined shared development workflows',
        'Restructured project architecture to cut technical debt and make codebases easier to extend',
        'Introduced process improvements that sped up team delivery',
        'Reviewed code and mentored newer developers',
        'Worked in Agile/Scrum with cross-functional teams',
      ],
      tech: ['Angular', 'TypeScript', 'SCSS', 'Git', 'Agile/Scrum'],
    },
  ];

  private start = afterNextRender(() => {
    this.zone.runOutsideAngular(() => {
      addEventListener('scroll', this.onScroll, { passive: true });
      addEventListener('resize', this.onScroll, { passive: true });
    });
    this.onScroll();
    this.destroyRef.onDestroy(() => {
      removeEventListener('scroll', this.onScroll);
      removeEventListener('resize', this.onScroll);
    });
  });
}
