import { Component, HostListener } from '@angular/core';
import { NavbarComponent } from './components/navbar/navbar.component';
import { HeroComponent } from './components/hero/hero.component';
import { AboutComponent } from './components/about/about.component';
import { ExperienceComponent } from './components/experience/experience.component';
import { SkillsComponent } from './components/skills/skills.component';
import { PlayComponent } from './components/play/play.component';
import { PortfolioComponent } from './components/portfolio/portfolio.component';
import { ContactComponent } from './components/contact/contact.component';
import { FooterComponent } from './components/footer/footer.component';
import { ContextMenuComponent } from './components/context-menu/context-menu.component';
import { scrollToSection } from './shared/smooth-scroll';

@Component({
  selector: 'app-root',
  imports: [
    NavbarComponent,
    HeroComponent,
    AboutComponent,
    ExperienceComponent,
    SkillsComponent,
    PlayComponent,
    PortfolioComponent,
    ContactComponent,
    FooterComponent,
    ContextMenuComponent,
  ],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
})
export class AppComponent {
  // every in-page link (#about, #contact, ...) scrolls smoothly instead of jumping
  @HostListener('document:click', ['$event'])
  onClick(e: MouseEvent) {
    if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const href = (e.target as HTMLElement).closest('a')?.getAttribute('href');
    if (!href?.startsWith('#') || href === '#main') return; // skip link keeps native focus behaviour
    if (!document.getElementById(href.slice(1))) return;
    e.preventDefault();
    scrollToSection(href.slice(1));
  }
}
