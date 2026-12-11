// Single source for personal details used across sections.
const CAREER_START = new Date(2023, 7, 1); // Aug 2023, first dev role

export const PROFILE = {
  name: 'Nika Jobava',
  role: 'Frontend & Web Game Developer',
  company: 'Crocobet',
  email: 'jobavanika481@gmail.com',
  phone: '+995 555 47 67 35',
  phoneHref: 'tel:+995555476735',
  location: 'Tbilisi, Georgia',
  linkedin: 'https://www.linkedin.com/in/nika-jobava/',
  github: 'https://github.com/nika-jobava481',
  cv: 'cv.pdf', // put the file at public/cv.pdf
  yearsExp: Math.floor((Date.now() - CAREER_START.getTime()) / (365.25 * 24 * 3600 * 1000)),
};
