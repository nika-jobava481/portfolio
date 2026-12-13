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
    { name: 'Orbit', text: 'Circle a burning core, grab sparks, dodge comets.' },
    { name: 'Grapple', text: 'Hook, swing and fling yourself upward.' },
    { name: 'Lumen', text: 'A dark maze where every sonar pulse gives you away.' },
    { name: 'Replay', text: 'Every core you take sets loose a ghost of your own path.' },
    { name: 'Beacon', text: 'Be the lighthouse. Turn ships away from the rocks.' },
    { name: 'Fission', text: 'Slide atoms together. Exactly 10 explodes, more turns to lead.' },
    { name: 'Polar', text: 'Flip your charge to ride magnetic walls through gates.' },
  ];
  readonly controls = [
    { button: 'D-pad', does: 'Move / pick', keys: ['Arrows', 'WASD'], mouse: 'Hover / wheel' },
    { button: 'A', does: 'Open / action', keys: ['X', 'Space'], mouse: 'Click' },
    { button: 'B', does: 'Back', keys: ['Z'], mouse: 'Click outside' },
    { button: 'Start', does: 'Pause', keys: ['Enter'], mouse: '' },
    { button: 'Select', does: 'Home', keys: ['Shift'], mouse: '' },
  ];
}
