import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './footer.component.html',
  styleUrl: './footer.component.scss'
})
export class FooterComponent {
  currentYear = new Date().getFullYear();
  
  contactInfo = {
    email: 'jobavanika481@gmail.com',
    phone: '+995 555 47 67 35',
    linkedin: 'https://www.linkedin.com/in/nika-jobava/'
  };

  openLink(url: string) {
    if (url.startsWith('http')) {
      window.open(url, '_blank');
    } else if (url.startsWith('tel:')) {
      window.open(url);
    } else if (url.startsWith('mailto:')) {
      window.open(url);
    }
  }

  scrollToSection(sectionId: string) {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  }
}
