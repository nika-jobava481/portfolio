import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-portfolio',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './portfolio.component.html',
  styleUrl: './portfolio.component.scss'
})
export class PortfolioComponent {
  projects = [
    {
      title: 'E-Commerce Platform',
      description: 'A full-stack e-commerce application built with Angular, featuring user authentication, product management, and payment integration.',
      technologies: ['Angular', 'TypeScript', 'SCSS', 'Node.js', 'MongoDB'],
      image: 'assets/images/project1.jpg',
      link: '#',
      github: '#'
    },
    {
      title: 'Task Management App',
      description: 'A collaborative task management application with real-time updates, drag-and-drop functionality, and team collaboration features.',
      technologies: ['Angular', 'TypeScript', 'SCSS', 'Firebase', 'RxJS'],
      image: 'assets/images/project2.jpg',
      link: '#',
      github: '#'
    },
    {
      title: 'Portfolio Website',
      description: 'A modern, responsive portfolio website showcasing professional experience and projects with smooth animations and dark theme.',
      technologies: ['Angular', 'TypeScript', 'SCSS', 'Responsive Design'],
      image: 'assets/images/project3.jpg',
      link: '#',
      github: '#'
    },
    {
      title: 'Weather Dashboard',
      description: 'A weather application providing real-time weather data, forecasts, and interactive maps with location-based services.',
      technologies: ['Angular', 'TypeScript', 'SCSS', 'Weather API', 'Charts'],
      image: 'assets/images/project4.jpg',
      link: '#',
      github: '#'
    },
    {
      title: 'Social Media Dashboard',
      description: 'Analytics dashboard for social media management with data visualization, reporting tools, and campaign tracking.',
      technologies: ['Angular', 'TypeScript', 'SCSS', 'Chart.js', 'REST APIs'],
      image: 'assets/images/project5.jpg',
      link: '#',
      github: '#'
    },
    {
      title: 'Recipe Finder App',
      description: 'A recipe discovery application with search functionality, ingredient filtering, and personalized recommendations.',
      technologies: ['Angular', 'TypeScript', 'SCSS', 'Recipe API', 'Local Storage'],
      image: 'assets/images/project6.jpg',
      link: '#',
      github: '#'
    }
  ];

  openProject(link: string) {
    if (link !== '#') {
      window.open(link, '_blank');
    }
  }

  openGithub(github: string) {
    if (github !== '#') {
      window.open(github, '_blank');
    }
  }

  scrollToSection(sectionId: string) {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  }
}
