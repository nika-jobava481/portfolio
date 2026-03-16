import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({ 
  selector: 'app-experience',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './experience.component.html',
  styleUrl: './experience.component.scss'
})
export class ExperienceComponent {
  experiences = [
    {
      title: 'Frontend & Web Game Developer',
      company: 'Crocobet.com | Croco Squad',
      location: 'Tbilisi, Georgia',
      period: 'Jan 2026 – Present',
      description: 'Working as a Frontend Developer on Angular applications and as a web-based game developer using Pixi.js.',
      achievements: [],
      technologies: ['Angular', 'TypeScript', 'Pixi.js', 'SCSS', 'Git'],
      isExpanded: false 
    },
    {
      title: 'Junior Software Developer',
      company: 'UGT',
      location: 'Tbilisi, Georgia',
      period: 'Aug 2023 – Dec 2025',
      description: 'Working as a Frontend Developer specializing in Angular applications.',
      achievements: [
        'Developed custom NPM module to streamline development workflow',
        'Optimized project architecture reducing technical debt by 40%',
        'Implemented process improvements that increased team productivity',
        'Collaborated with cross-functional teams in Agile environment',
        'Mentored junior developers and conducted code reviews'
      ],
      technologies: ['Angular', 'TypeScript', 'SCSS', 'Git', 'Agile/Scrum'],
      isExpanded: false
    }
  ];

  toggleExpansion(experience: any) {
    experience.isExpanded = !experience.isExpanded;
  }
}
