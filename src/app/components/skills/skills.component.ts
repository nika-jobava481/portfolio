import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-skills',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './skills.component.html',
  styleUrl: './skills.component.scss'
})
export class SkillsComponent {
  technicalSkills = [
    { name: 'Angular', icon: '⚡' },
    { name: 'TypeScript', icon: '🔷' },
    { name: 'SCSS/CSS', icon: '🎨' },
    { name: 'JavaScript', icon: '🟡' },
    { name: 'HTML5', icon: '🌐' },
    { name: 'React.js', icon: '⚛️' },
    { name: 'PixiJS', icon: '🖼️' },
    { name: 'Python (Flask)', icon: '🐍' },
    { name: 'RESTful APIs', icon: '🔌' }
  ];

  softSkills = [
    'Agile/Scrum', 'CI/CD', 'Jest', 'Jasmine', 'Git', 'SonarQube',
    'Problem Solving', 'Team Collaboration', 'Code Review', 'Documentation'
  ];
}
