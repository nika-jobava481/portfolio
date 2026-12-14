import { Component } from '@angular/core';
import { PROFILE } from '../../profile';
import { IconComponent, IconName } from '../../shared/icon.component';
import { RevealDirective, SpotlightDirective } from '../../shared/fx.directives';

@Component({
  selector: 'app-about',
  imports: [IconComponent, RevealDirective, SpotlightDirective],
  templateUrl: './about.component.html',
  styleUrl: './about.component.scss',
})
export class AboutComponent {
  readonly p = PROFILE;
  readonly facts: { icon: IconName; label: string; value: string }[] = [
    { icon: 'briefcase', label: 'Currently', value: `Frontend & game dev at ${PROFILE.company}` },
    { icon: 'pin', label: 'Based in', value: PROFILE.location + ' · open to relocation' },
    { icon: 'cap', label: 'Education', value: 'BSc Information Technology, BTU · 2022–2026' },
    { icon: 'globe', label: 'Languages', value: 'Georgian (native) · English (B2)' },
  ];
}
