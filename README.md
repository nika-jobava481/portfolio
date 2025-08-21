# NIKA JOBAVA - Portfolio Website

A modern, responsive portfolio website built with **Angular 19**, featuring a sleek dark theme, smooth animations, and professional presentation of skills and experience.

## ✨ Features

### 🎨 Design & User Experience
- **Dark Theme**: Modern, sleek design with smooth visual transitions
- **Responsive Design**: Fully responsive across mobile, tablet, and desktop devices
- **Smooth Animations**: Fade-in effects, hover animations, and smooth scrolling
- **Interactive Elements**: Hover effects, particle background, and animated components
- **Professional Typography**: Clean, modern fonts using Inter font family

### 🚀 Technical Features
- **Angular 19**: Latest Angular framework with standalone components
- **TypeScript**: Full type safety and modern JavaScript features
- **SCSS**: Advanced styling with variables, mixins, and responsive design
- **Component Architecture**: Modular, reusable components
- **Performance Optimized**: Lazy loading and efficient rendering
- **Cross-browser Compatible**: Works on all modern browsers

### 📱 Sections
1. **Hero Section**: Animated introduction with particle background
2. **About**: Professional summary and personal information
3. **Skills**: Interactive skill progress bars and technology badges
4. **Experience**: Timeline-based work experience with collapsible details
5. **Portfolio**: Project showcase with hover effects and project details
6. **Contact**: Contact form with validation and contact information
7. **Footer**: Additional links and copyright information

## 🛠️ Technologies Used

- **Frontend Framework**: Angular 19
- **Language**: TypeScript
- **Styling**: SCSS
- **Fonts**: Google Fonts (Inter)
- **Icons**: Emoji icons and custom SVG elements
- **Build Tool**: Angular CLI
- **Package Manager**: npm

## 📋 Prerequisites

Before running this project, make sure you have the following installed:

- **Node.js** (version 18 or higher)
- **npm** (comes with Node.js)
- **Angular CLI** (version 19 or higher)

## 🚀 Installation & Setup

### 1. Clone the Repository
```bash
git clone <your-repository-url>
cd PORTFOLIO
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Run the Development Server
```bash
ng serve
```

The application will be available at `http://localhost:4200/`

### 4. Build for Production
```bash
ng build
```

The built files will be in the `dist/` folder.

### 5. Run Tests
```bash
ng test
```

## 📁 Project Structure

```
src/
├── app/
│   ├── components/
│   │   ├── navbar/          # Navigation component
│   │   ├── hero/            # Hero section with particles
│   │   ├── about/           # About section
│   │   ├── skills/          # Skills and expertise
│   │   ├── experience/      # Work experience timeline
│   │   ├── portfolio/       # Project showcase
│   │   ├── contact/         # Contact form
│   │   └── footer/          # Footer component
│   ├── app.component.ts     # Main app component
│   ├── app.component.html   # Main app template
│   ├── app.component.scss   # Main app styles
│   ├── app.routes.ts        # Routing configuration
│   └── app.config.ts        # App configuration
├── assets/                  # Static assets
├── styles.scss             # Global styles
└── main.ts                 # Application entry point
```

## 🎯 Key Components

### Navbar Component
- Fixed navigation with smooth scroll effects
- Responsive design with mobile menu
- Scroll-based background changes

### Hero Component
- Full-screen hero section with animated text
- Particle background animation using Canvas API
- Call-to-action buttons with smooth scrolling

### Skills Component
- Interactive progress bars for technical skills
- Technology badges for soft skills
- Animated skill levels with color coding

### Experience Component
- Timeline-based work experience display
- Collapsible experience cards
- Achievement highlights and statistics

### Portfolio Component
- Grid layout for project showcase
- Hover effects with project details
- Technology tags for each project

### Contact Component
- Form validation with error handling
- Contact information display
- Success/error message handling

## 🎨 Customization

### Colors
The color scheme is defined in CSS variables in `src/styles.scss`:

```scss
:root {
  --primary-color: #64ffda;      // Main accent color
  --primary-dark: #4cd8b8;       // Darker accent
  --bg-dark: #0a0a0a;           // Main background
  --bg-darker: #0f0f0f;         // Secondary background
  --bg-card: #1a1a1a;           // Card background
  --text-primary: #ffffff;       // Primary text
  --text-secondary: #8892b0;     // Secondary text
}
```

### Fonts
The project uses Inter font family. To change fonts, update the Google Fonts import in `src/styles.scss`.

### Content
Update the content in each component's TypeScript file to match your personal information.

## 📱 Responsive Design

The website is fully responsive with breakpoints at:
- **Desktop**: 1024px and above
- **Tablet**: 768px - 1023px
- **Mobile**: Below 768px
- **Small Mobile**: Below 480px

## 🚀 Deployment

### GitHub Pages
1. Build the project: `ng build`
2. Push to GitHub
3. Enable GitHub Pages in repository settings
4. Set source to `/docs` folder

### Netlify
1. Connect your GitHub repository
2. Set build command: `ng build`
3. Set publish directory: `dist/portfolio`

### Vercel
1. Import your GitHub repository
2. Set framework preset to Angular
3. Deploy automatically

## 🔧 Development Commands

```bash
# Development server
ng serve

# Build for production
ng build

# Build with watch mode
ng build --watch

# Run tests
ng test

# Generate new component
ng generate component component-name

# Generate new service
ng generate service service-name
```

## 📝 Content Updates

### Personal Information
Update the following files with your information:
- `src/app/components/about/about.component.ts`
- `src/app/components/contact/contact.component.ts`
- `src/app/components/footer/footer.component.ts`

### Skills
Modify the skills array in `src/app/components/skills/skills.component.ts`

### Experience
Update the experience array in `src/app/components/experience/experience.component.ts`

### Projects
Modify the projects array in `src/app/components/portfolio/portfolio.component.ts`

## 🐛 Troubleshooting

### Common Issues

1. **Port already in use**
   ```bash
   ng serve --port 4201
   ```

2. **Build errors**
   ```bash
   npm cache clean --force
   rm -rf node_modules
   npm install
   ```

3. **Angular CLI version mismatch**
   ```bash
   npm install -g @angular/cli@latest
   ```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is open source and available under the [MIT License](LICENSE).

## 👨‍💻 Author

**NIKA JOBAVA**
- Frontend Developer
- Email: jobavanika481@gmail.com
- Phone: +995 555 47 67 35
- Location: Tbilisi, Georgia
- LinkedIn: [@nika-jobava](https://www.linkedin.com/in/nika-jobava/)

## 🙏 Acknowledgments

- Angular team for the amazing framework
- Google Fonts for the Inter font family
- The open-source community for inspiration and tools

---

**Built with ❤️ using Angular 19, TypeScript, and SCSS**
