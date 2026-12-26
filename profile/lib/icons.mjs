import * as simpleIcons from 'simple-icons';

const ALIASES = {
  'node.js': 'nodedotjs',
  nodejs: 'nodedotjs',
  node: 'nodedotjs',
  'next.js': 'nextdotjs',
  nextjs: 'nextdotjs',
  'tailwind css': 'tailwindcss',
  tailwind: 'tailwindcss',
  tailwindcss: 'tailwindcss',
  css3: ['css', 'css3'],
  css: ['css', 'css3'],
  html5: 'html5',
  html: 'html5',
  typescript: 'typescript',
  javascript: 'javascript',
  react: 'react',
  'react.js': 'react',
  python: 'python',
  postgresql: 'postgresql',
  postgres: 'postgresql',
  docker: 'docker',
  git: 'git',
  github: 'github',
  graphql: 'graphql',
  vite: 'vite',
  instagram: 'instagram',
  linkedin: 'linkedin',
  vscode: ['visualstudiocode', 'vscode'],
  'vs code': ['visualstudiocode', 'vscode'],
  'visual studio code': ['visualstudiocode', 'vscode'],
  email: 'gmail_custom',
  mail: 'gmail_custom',
  vue: 'vuedotjs',
  'vue.js': 'vuedotjs',
  svelte: 'svelte',
  rust: 'rust',
  go: 'go',
  golang: 'go',
  mongodb: 'mongodb',
  redis: 'redis',
  figma: 'figma',
  linux: 'linux',
  threejs: 'threedotjs',
  'three.js': 'threedotjs',
  express: 'express',
  prisma: 'prisma',
  supabase: 'supabase',
  vercel: 'vercel',
  astro: 'astro',
  bun: 'bun',
  deno: 'deno',
  firebase: 'firebase',
  gsap: 'greensock',
  framer: 'framer',
  'framer motion': 'framer',
  c: 'c',
  'c++': 'cplusplus',
  cplusplus: 'cplusplus',
  'c#': 'csharp',
  csharp: 'csharp',
  qt: 'qt',
  pyside6: 'qt',
  'google gemini': 'googlegemini',
  gemini: 'googlegemini',
  photoshop: 'adobephotoshop',
  'adobe photoshop': 'adobephotoshop',
  'premiere pro': 'adobepremierepro',
  'adobe premiere pro': 'adobepremierepro',
  canva: 'canva',
};

const CUSTOM_LINE_ICONS = {
  linkedin: `<rect x="3" y="3" width="18" height="18" rx="3" stroke-width="1.8"/><path d="M8 11v5M8 8v.01M12 16v-5M12 13.5c0-1.6 1.1-2.5 2.4-2.5s2.1.9 2.1 2.5V16" stroke-width="1.8"/>`,
  email: `<rect x="2.5" y="4.5" width="19" height="15" rx="2.5" stroke-width="1.8"/><path d="M3.5 6.5L12 12.7l8.5-6.2" stroke-width="1.8"/>`,
  mail: `<rect x="2.5" y="4.5" width="19" height="15" rx="2.5" stroke-width="1.8"/><path d="M3.5 6.5L12 12.7l8.5-6.2" stroke-width="1.8"/>`,
  vscode: `<path d="M16.5 3.5l4 1.9v13.2l-4 1.9L4.5 9.2 6.8 7.5l9.7 7.1V3.5z" stroke-width="1.7"/><path d="M16.5 3.5L4.5 14.8l2.3 1.7L16.5 9.4" stroke-width="1.7"/>`,
  aws: `<path d="M4.5 13.5c2.2-5 12.8-5 15 0" stroke-width="1.8"/><path d="M5 17.2c4.4 2.8 9.6 2.8 14 0" stroke-width="1.8"/><path d="M17.2 16.5l2.3.5-.5 2.3" stroke-width="1.8"/><circle cx="12" cy="8.5" r="2.2" stroke-width="1.8"/>`,
  java: `<path d="M6 11h10v4a5 5 0 0 1-10 0v-4z" stroke-width="1.8"/><path d="M16 12h1.8a2.2 2.2 0 0 1 0 4.4H16" stroke-width="1.8"/><path d="M8.5 7.5c0-1.5 1.2-1.5 1.2-3M12.5 7.5c0-1.5 1.2-1.5 1.2-3M5 20h12" stroke-width="1.8"/>`,
  sql: `<ellipse cx="12" cy="6.2" rx="7" ry="2.7" stroke-width="1.8"/><path d="M5 6.2v11.6c0 1.5 3.1 2.7 7 2.7s7-1.2 7-2.7V6.2" stroke-width="1.8"/><path d="M5 12c0 1.5 3.1 2.7 7 2.7s7-1.2 7-2.7" stroke-width="1.8"/>`,
  terminal: `<rect x="3" y="4" width="18" height="16" rx="2.5" stroke-width="1.8"/><path d="M7 9l3.2 3L7 15M12.5 15h4.5" stroke-width="1.8"/>`,
  api: `<path d="M8 7L4 12l4 5M16 7l4 5-4 5M13.2 6l-2.4 12" stroke-width="1.8"/>`,
  csharp: `<path d="M11.2 8.5a4.5 4.5 0 1 0 0 7" stroke-width="2"/><path d="M15.2 7.5l-1 9M18.6 7.5l-1 9M13.2 10.4h6.6M12.8 13.6h6.6" stroke-width="1.6"/>`,
  photoshop: `<rect x="3" y="3" width="18" height="18" rx="3.2" stroke-width="1.8"/><path d="M7.5 16V8h2.6a2.3 2.3 0 0 1 0 4.6H7.5" stroke-width="1.7"/><path d="M16.5 11.4c-.5-.6-1.2-.8-2-.7-.8.1-1.3.6-1.3 1.2 0 1.4 3.4 1 3.4 2.7 0 .8-.8 1.5-2 1.5-.9 0-1.6-.3-2-.9" stroke-width="1.6"/>`,
  premierepro: `<rect x="3" y="3" width="18" height="18" rx="3.2" stroke-width="1.8"/><path d="M7.5 16V8h2.6a2.3 2.3 0 0 1 0 4.6H7.5" stroke-width="1.7"/><path d="M14.2 16v-5.2M14.2 12.6c.5-1.1 1.4-1.7 2.6-1.7" stroke-width="1.7"/>`,
  canva: `<circle cx="12" cy="12" r="9" stroke-width="1.8"/><path d="M15.3 9.2a4.3 4.3 0 1 0 .2 5.4" stroke-width="1.9"/>`,
  googlegemini: `<path d="M12 3c.6 4.6 4.4 8.4 9 9-4.6.6-8.4 4.4-9 9-.6-4.6-4.4-8.4-9-9 4.6-.6 8.4-4.4 9-9z" stroke-width="1.8"/>`,
  default: `<rect x="4" y="4" width="6.5" height="6.5" rx="1.2" stroke-width="1.8"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.2" stroke-width="1.8"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.2" stroke-width="1.8"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.2" stroke-width="1.8"/>`,
};

function lookupSimpleIcon(slug) {
  if (!slug || typeof slug !== 'string') return null;
  const exportName = `si${slug.charAt(0).toUpperCase()}${slug.slice(1)}`;
  const icon = simpleIcons[exportName];
  if (icon && typeof icon.path === 'string') {
    return icon.path;
  }
  return null;
}

export function normalizeIconKey(name) {
  return String(name ?? '').trim().toLowerCase();
}

export function renderIcon(name, { x = 0, y = 0, size = 24, color = '#1E0B0C' } = {}) {
  const key = normalizeIconKey(name);
  const scale = size / 24;
  const transform = `translate(${x}, ${y}) scale(${scale.toFixed(4)})`;

  // Direct custom preference for email/mail since simple-icons does not ship a generic envelope icon
  if (key === 'email' || key === 'mail') {
    return `<g transform="${transform}" fill="none" stroke="${color}" stroke-linecap="round" stroke-linejoin="round">${CUSTOM_LINE_ICONS.email}</g>`;
  }

  const alias = ALIASES[key];
  const candidates = [];
  if (Array.isArray(alias)) {
    candidates.push(...alias);
  } else if (typeof alias === 'string' && alias !== 'gmail_custom') {
    candidates.push(alias);
  }

  // Fallback derived slug: strip spaces/dots/dashes
  const autoSlug = key
    .replace(/\+/g, 'plus')
    .replace(/#/g, 'sharp')
    .replace(/\./g, 'dot')
    .replace(/[^a-z0-9]/g, '');
  if (autoSlug && !candidates.includes(autoSlug)) {
    candidates.push(autoSlug);
  }

  for (const slug of candidates) {
    const pathData = lookupSimpleIcon(slug);
    if (pathData) {
      return `<g transform="${transform}"><path d="${pathData}" fill="${color}"/></g>`;
    }
  }

  const lineKey = key.replace(/\s+/g, '');
  const lineBody = CUSTOM_LINE_ICONS[key]
    || CUSTOM_LINE_ICONS[lineKey]
    || (key === 'c#' || key === 'csharp' ? CUSTOM_LINE_ICONS.csharp : null)
    || (key.includes('photoshop') ? CUSTOM_LINE_ICONS.photoshop : null)
    || (key.includes('premiere') ? CUSTOM_LINE_ICONS.premierepro : null)
    || (key.includes('canva') ? CUSTOM_LINE_ICONS.canva : null)
    || (key.includes('gemini') ? CUSTOM_LINE_ICONS.googlegemini : null)
    || (key.includes('vs code') || key.includes('vscode') ? CUSTOM_LINE_ICONS.vscode : null)
    || (key.includes('linkedin') ? CUSTOM_LINE_ICONS.linkedin : null)
    || (key.includes('mail') ? CUSTOM_LINE_ICONS.email : null)
    || (key.includes('aws') ? CUSTOM_LINE_ICONS.aws : null)
    || (key.includes('java') && !key.includes('javascript') ? CUSTOM_LINE_ICONS.java : null)
    || (key.includes('sql') ? CUSTOM_LINE_ICONS.sql : null)
    || (key.includes('shell') || key.includes('bash') || key.includes('cli') ? CUSTOM_LINE_ICONS.terminal : null)
    || (key.includes('api') || key.includes('rest') ? CUSTOM_LINE_ICONS.api : null)
    || CUSTOM_LINE_ICONS.default;

  return `<g transform="${transform}" fill="none" stroke="${color}" stroke-linecap="round" stroke-linejoin="round">${lineBody}</g>`;
}
