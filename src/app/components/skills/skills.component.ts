import { Component } from '@angular/core';
import { IconComponent, IconName } from '../../shared/icon.component';
import { RevealDirective, SpotlightDirective } from '../../shared/fx.directives';

type Group = { title: string; blurb: string; icon: IconName; items: string[]; variant: string };

@Component({
  selector: 'app-skills',
  imports: [IconComponent, RevealDirective, SpotlightDirective],
  templateUrl: './skills.component.html',
  styleUrl: './skills.component.scss',
})
export class SkillsComponent {
  readonly groups: Group[] = [
    { title: 'Core frontend', blurb: 'Where I spend most of my day.', icon: 'code', variant: 'core',
      items: ['Angular', 'TypeScript', 'JavaScript', 'HTML5', 'SCSS / CSS', 'RESTful APIs'] },
    { title: 'Games & graphics', blurb: 'Real-time, animated experiences in the browser.', icon: 'gamepad', variant: 'games',
      items: ['PixiJS', 'Canvas / WebGL', 'Game UI'] },
    { title: 'Testing & quality', blurb: 'Shipping with confidence.', icon: 'check', variant: '',
      items: ['Jest', 'Jasmine', 'SonarQube', 'Code review'] },
    { title: 'Workflow', blurb: 'How code gets to production.', icon: 'branch', variant: '',
      items: ['Git', 'CI/CD', 'Agile / Scrum', 'Documentation'] },
    { title: 'Also worked with', blurb: 'Outside my main stack.', icon: 'sparkle', variant: '',
      items: ['React.js', 'Python (Flask)'] },
    { title: 'How I work', blurb: 'The parts that aren\'t code.', icon: 'users', variant: 'wide',
      items: ['Problem solving', 'Team collaboration', 'Mentoring', 'Cross-functional work'] },
  ];
}
