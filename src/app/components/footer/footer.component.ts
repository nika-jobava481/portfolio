import { Component } from '@angular/core';
import { PROFILE } from '../../profile';
import { IconComponent } from '../../shared/icon.component';

@Component({
  selector: 'app-footer',
  imports: [IconComponent],
  templateUrl: './footer.component.html',
  styleUrl: './footer.component.scss',
})
export class FooterComponent {
  readonly p = PROFILE;
  readonly year = new Date().getFullYear();
  readonly links = ['About', 'Experience', 'Skills', 'Play', 'Work', 'Contact'];
}
