import { Component } from '@angular/core';
import { ArcadeComponent } from '../arcade/arcade.component';
import { RevealDirective } from '../../shared/fx.directives';

@Component({
  selector: 'app-play',
  imports: [ArcadeComponent, RevealDirective],
  templateUrl: './play.component.html',
  styleUrl: './play.component.scss',
})
export class PlayComponent {
  readonly games = [
    { name: 'Orbit', text: 'Circle a burning core. Hold A to climb, let go to fall, and thread through comets for sparks.' },
    { name: 'Grapple', text: 'Hook the anchor above, reel in, and fling yourself upward before the screen leaves you behind.' },
    { name: 'Lumen', text: 'A pitch-black maze. Every sonar pulse shows the walls, and tells the shades where you are.' },
  ];
  readonly controls = [
    { button: 'D-pad', does: 'Move / pick', keys: ['Arrows', 'WASD'], mouse: 'Hover / wheel' },
    { button: 'A', does: 'Open / action', keys: ['X', 'Space'], mouse: 'Click' },
    { button: 'B', does: 'Back', keys: ['Z'], mouse: 'Click outside' },
    { button: 'Start', does: 'Pause', keys: ['Enter'], mouse: '' },
    { button: 'Select', does: 'Home', keys: ['Shift'], mouse: '' },
  ];
}
