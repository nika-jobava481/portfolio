import { Component, DestroyRef, HostListener, afterNextRender, inject, signal } from '@angular/core';
import { PROFILE } from '../../profile';
import { IconComponent } from '../../shared/icon.component';

@Component({
  selector: 'app-navbar',
  imports: [IconComponent],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.scss',
})
export class NavbarComponent {
  readonly links = [
    { id: 'about', label: 'About' },
    { id: 'experience', label: 'Experience' },
    { id: 'skills', label: 'Skills' },
    { id: 'play', label: 'Play' },
    { id: 'work', label: 'Work' },
    { id: 'contact', label: 'Contact' },
  ];
  readonly p = PROFILE;
  isScrolled = false;
  menuOpen = false;
  active = signal(''); // signal: the observer callback runs outside Angular's zone
  private destroyRef = inject(DestroyRef);

  @HostListener('window:scroll')
  onScroll() { this.isScrolled = window.scrollY > 24; }

  @HostListener('document:keydown.escape')
  onEscape() { this.setMenu(false); }

  @HostListener('window:resize')
  onResize() { if (this.menuOpen && window.innerWidth > 860) this.setMenu(false); }

  private start = afterNextRender(() => {
    const io = new IntersectionObserver(entries => {
      for (const e of entries) if (e.isIntersecting) this.active.set(e.target.id);
    }, { rootMargin: '-45% 0px -50% 0px' });
    for (const id of ['hero', ...this.links.map(l => l.id)]) {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    }
    this.destroyRef.onDestroy(() => {
      io.disconnect();
      document.body.style.overflow = '';
    });
  });

  setMenu(open: boolean) {
    this.menuOpen = open;
    document.body.style.overflow = open ? 'hidden' : '';
  }
}
