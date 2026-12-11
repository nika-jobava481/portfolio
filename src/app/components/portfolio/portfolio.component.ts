import { Component } from '@angular/core';
import { PROFILE } from '../../profile';
import { PROJECTS } from '../../projects';
import { IconComponent } from '../../shared/icon.component';
import { RevealDirective, SpotlightDirective } from '../../shared/fx.directives';

@Component({
  selector: 'app-portfolio',
  imports: [IconComponent, RevealDirective, SpotlightDirective],
  templateUrl: './portfolio.component.html',
  styleUrl: './portfolio.component.scss',
})
export class PortfolioComponent {
  readonly p = PROFILE;
  readonly projects = PROJECTS;
}
