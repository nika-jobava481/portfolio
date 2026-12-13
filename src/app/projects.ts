export interface Project {
  title: string;
  description: string;
  tech: string[];
  image?: string; // e.g. 'projects/my-game.webp' in /public
  pixelIcon?: string[]; // console icon, 15x16: 0-3 = dark to bright, . = transparent (falls back to the first letter)
  live?: string;
  repo?: string;
}

// Add real projects here: they show up in the Work section and in the console's Projects folder.
// The "in progress" panel and the empty folder message disappear once this has entries.
export const PROJECTS: Project[] = [
  {
    title: 'Honest Web',
    description:
      'A free, open-source Chrome extension that rejects cookie banners, exposes fake timers and fake discounts, and warns about scam sites. 45 features, each with an off switch. Collects no data.',
    tech: ['Chrome Extension', 'JavaScript', 'Manifest V3', 'On-device AI'],
    image: 'projects/honest-web.png',
    pixelIcon: [
      '.......3.......',
      '.....33333.....',
      '..33333333333..',
      '.3333333333333.',
      '.3333333333003.',
      '.3333333330003.',
      '.3333333300033.',
      '.3003333000333.',
      '.3000330003333.',
      '.2200000002222.',
      '.2220000022222.',
      '..22200022222..',
      '..22220222222..',
      '...222222222...',
      '....2222222....',
      '......222......',
    ],
    live: 'https://chromewebstore.google.com/detail/honest-web/hooaecfbocofjhabgmcmfhbcapdpenip',
    repo: 'https://github.com/nika-jobava481/honest-web',
  },
  {
    title: 'Steady',
    description:
      'A home workout app built on isometric holds: all you need is a wall, a chair and a towel. 22 illustrated holds, a 12-week plan and a timer that talks you through it. Installs from the browser, works offline, no account.',
    tech: ['PWA', 'React Native', 'Expo', 'TypeScript'],
    image: 'projects/steady.png',
    pixelIcon: [
      '.......333.....',
      '.......33333...',
      '.......333333..',
      '..........3333.',
      '...........333.',
      '33..........333',
      '333.........333',
      '333.3333333.333',
      '333.3333333.333',
      '222.........222',
      '.222.......222.',
      '.2222.....2222.',
      '..22222222222..',
      '...222222222...',
      '.....22222.....',
      '...............',
    ],
    live: 'https://steadyholds.pages.dev',
  },
];
