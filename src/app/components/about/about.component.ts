import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-about',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './about.component.html',
  styleUrl: './about.component.scss'
})
export class AboutComponent {
  personalInfo = {
    name: 'NIKA JOBAVA',
    role: 'Frontend Developer (Angular | TypeScript | SCSS | PixiJS)',
    email: 'jobavanika481@gmail.com',
    phone: '+995 555 47 67 35',
    location: 'Tbilisi, Georgia',
    linkedin: 'https://www.linkedin.com/in/nika-jobava/',
    summary: 'Proactive and detail-oriented Frontend Developer with over 2 years of hands-on experience building responsive, scalable, and modular Angular applications. Proven ability to streamline development workflows, reduce technical debt, and deliver maintainable solutions using TypeScript, SCSS, and best coding practices. Skilled in collaborating across cross-functional teams in Agile environments, with a strong focus on reusable components, performance optimization, and clean code architecture.',
    education: 'Bachelor of Information Technology, BTU, Tbilisi, 2022–2026',
    languages: {
      english: 'B2',
      georgian: 'Native'
    }
  };

  scrollToSection(sectionId: string) {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  }
}
