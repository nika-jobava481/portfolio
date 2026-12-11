import { Component } from '@angular/core';
import { PROFILE } from '../../profile';
import { IconComponent } from '../../shared/icon.component';
import { RevealDirective, SpotlightDirective } from '../../shared/fx.directives';

export interface Project {
  title: string;
  description: string;
  tech: string[];
  image?: string; // e.g. 'projects/my-game.webp' in /public
  live?: string;
  repo?: string;
}

@Component({
  selector: 'app-portfolio',
  imports: [IconComponent, RevealDirective, SpotlightDirective],
  templateUrl: './portfolio.component.html',
  styleUrl: './portfolio.component.scss',
})
export class PortfolioComponent {
  readonly p = PROFILE;
  // Add real projects here; the "in progress" panel disappears once this has entries.
  readonly projects: Project[] = [];
}
