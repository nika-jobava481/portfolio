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
      title: 'Junior Software Developer',
      company: 'UGT',
      location: 'Tbilisi, Georgia',
      period: 'Aug 2023 – Present',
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
