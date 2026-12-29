export type Project = {
  id: string;
  name: string;
  role: string;
  text: string[];
  stack: string[];
  link: { label: string; url: string };
  /** File name in assets/images, without the size. */
  image: { dark: string; light: string; alt: string; width: number; height: number };
};

export const PROJECTS: Project[] = [
  {
    id: 'dating-site',
    name: 'Dating site',
    role: 'Frontend and backend development, design, idea',
    text: [
      'A feature-rich dating platform with real-time chat, typing indicators, read receipts, notifications (email and push), online status, payments, and more.',
      'The frontend is deployed on Firebase and the backend on Railway.',
    ],
    stack: ['TypeScript', 'React', 'Vite', 'Supabase', 'Express'],
    link: { label: 'Visit divitipi.lv', url: 'https://www.divitipi.lv' },
    image: {
      dark: 'divitipi-dark',
      light: 'divitipi-light',
      alt: 'Divi Tipi shown on a desktop, laptop, tablet and phone',
      width: 1600,
      height: 676,
    },
  },
  {
    id: 'ui-library',
    name: 'UI library',
    role: 'Web development, design, idea',
    text: [
      "I'm building this site using my own UI component library (published as an npm package) to serve as both a live demo and documentation. It showcases how the components work in a real-world setup.",
      'The site is deployed on Railway.',
    ],
    stack: ['Angular'],
    link: { label: 'Visit Fusion UI', url: 'https://fusion-ui.up.railway.app/' },
    image: {
      dark: 'fusion-ui',
      light: 'fusion-ui',
      alt: 'The Fusion UI table component on a desktop, laptop, tablet and phone',
      width: 1600,
      height: 676,
    },
  },
  {
    id: 'npm-package',
    name: 'npm package',
    role: 'Development, design, idea',
    text: [
      'Responsive, type-safe Angular component library featuring a powerful Table component with built-in localStorageKey support to persist page, sort, and search state. Includes additional UI utilities like Buttons Directive, Icons Component, Tree Component and more to come.',
      "The only truly type-safe Table component library you'll find for Angular on the web.",
    ],
    stack: ['Angular', 'TypeScript'],
    link: { label: 'View on npm', url: 'https://www.npmjs.com/package/ng-fusion-ui' },
    image: {
      dark: 'ng-fusion-ui',
      light: 'ng-fusion-ui',
      alt: 'Illustration of two people unpacking an npm box',
      width: 1600,
      height: 1276,
    },
  },
];
