import { readFile, writeFile, mkdir, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolvePalette } from './lib/theme.mjs';
import { loadPortraitGrid } from './lib/portrait.mjs';
import { getSampleData } from './lib/sample-data.mjs';
import { renderHeaderCard } from './lib/cards/header.mjs';
import { renderAboutCard } from './lib/cards/about.mjs';
import { renderStackCard } from './lib/cards/stack.mjs';
import { renderStatsCard } from './lib/cards/stats.mjs';
import { renderLanguagesCard } from './lib/cards/languages.mjs';
import { renderStreakCard } from './lib/cards/streak.mjs';
import { renderProjectCard, renderProjectsHeadingCard } from './lib/cards/projects.mjs';
import { renderLinkCard } from './lib/cards/links.mjs';
import { renderFooterCard } from './lib/cards/footer.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const configPath = path.join(__dirname, 'config.json');
const dataPath = path.join(__dirname, 'data', 'github.json');
const cardsDir = path.join(__dirname, 'cards');

async function exists(filePath) {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

function escapeHtmlAttr(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function pictureTag(cardName, alt, width) {
  const darkSrc = `profile/cards/${cardName}-dark.svg`;
  const lightSrc = `profile/cards/${cardName}-light.svg`;
  return `<picture>
  <source media="(prefers-color-scheme: dark)" srcset="${darkSrc}">
  <source media="(prefers-color-scheme: light)" srcset="${lightSrc}">
  <img src="${lightSrc}" alt="${escapeHtmlAttr(alt)}" width="${width}">
</picture>`;
}

function buildReadme(config, data) {
  const name = config.name || config.username || 'Developer';
  const sampleNote = data.isSample ? ' (sample data)' : '';
  const projects = (Array.isArray(config.projects) ? config.projects : []).slice(0, 4);
  const links = (Array.isArray(config.links) ? config.links : []).slice(0, 4);

  const projectRows = [];
  for (let i = 0; i < projects.length; i += 2) {
    const pair = projects.slice(i, i + 2).map((proj, offset) => {
      const idx = i + offset + 1;
      const alt = `${proj.name}: ${proj.description}`;
      const inner = pictureTag(`project-${idx}`, alt, '49%');
      return `<a href="${escapeHtmlAttr(proj.url)}">${inner}</a>`;
    }).join('\n');
    projectRows.push(`<p align="center">\n${pair}\n</p>`);
  }

  const linkRow = links.map((link, idx) => {
    const alt = `${link.label} (${link.handle})`;
    const inner = pictureTag(`link-${idx + 1}`, alt, '23%');
    return `<a href="${escapeHtmlAttr(link.url)}">${inner}</a>`;
  }).join('\n');

  return `<p align="center">
${pictureTag('header', `${name} (@${config.username}) - ${config.role}`, '100%')}
</p>

<p align="center">
${pictureTag('about', `About ${name}: recent commits and focus areas`, '100%')}
</p>

<p align="center">
${pictureTag('stack', `Tech stack: ${(config.stack || []).join(', ')}`, '100%')}
</p>

<p align="center">
${pictureTag('stats', `GitHub stats for ${config.username}${sampleNote}`, '49%')}
${pictureTag('languages', `Top languages for ${config.username}${sampleNote}`, '49%')}
</p>

<p align="center">
${pictureTag('streak', `Contribution graph and streak for ${config.username}${sampleNote}`, '100%')}
</p>

<p align="center">
${pictureTag('projects-heading', `Selected projects heading`, '100%')}
</p>

${projectRows.join('\n\n')}

<p align="center">
${linkRow}
</p>

<p align="center">
${pictureTag('footer', `git push origin main - Everything up-to-date`, '100%')}
</p>
`;
}

async function main() {
  const config = JSON.parse(await readFile(configPath, 'utf8'));

  let data;
  if (await exists(dataPath)) {
    data = JSON.parse(await readFile(dataPath, 'utf8'));
    console.log(`Using fetched GitHub data from ${path.relative(rootDir, dataPath)}`);
  } else {
    data = getSampleData();
    console.log('No profile/data/github.json found; using sample data with "Sample data" labels.');
  }

  const photoPath = path.resolve(rootDir, config.photo || 'profile/assets/avatar.png');
  const portrait = await loadPortraitGrid(photoPath, 40, config.photoCrop || null);

  await mkdir(cardsDir, { recursive: true });

  const projects = (Array.isArray(config.projects) ? config.projects : []).slice(0, 4);
  const links = (Array.isArray(config.links) ? config.links : []).slice(0, 4);

  const written = [];
  const modes = ['light', 'dark'];

  for (const mode of modes) {
    const palette = resolvePalette(mode, config.theme);

    const headerSvg = await renderHeaderCard({ config, palette, portrait });
    const aboutRes = await renderAboutCard({ config, palette });
    const stackRes = await renderStackCard({ config, palette });
    const statsRes = await renderStatsCard({ data, palette });
    const langsRes = await renderLanguagesCard({ data, palette });
    const streakRes = await renderStreakCard({ data, palette });
    const projHeadRes = await renderProjectsHeadingCard({ palette, count: projects.length });
    const footerRes = await renderFooterCard({ palette });

    const outputs = [
      ['header', headerSvg],
      ['about', aboutRes.svg],
      ['stack', stackRes.svg],
      ['stats', statsRes.svg],
      ['languages', langsRes.svg],
      ['streak', streakRes.svg],
      ['projects-heading', projHeadRes.svg],
      ['footer', footerRes.svg],
    ];

    for (let i = 0; i < projects.length; i += 1) {
      const res = await renderProjectCard({ project: projects[i], index: i, palette });
      outputs.push([`project-${i + 1}`, res.svg]);
    }

    for (let i = 0; i < links.length; i += 1) {
      const res = await renderLinkCard({ link: links[i], index: i, palette });
      outputs.push([`link-${i + 1}`, res.svg]);
    }

    for (const [name, svg] of outputs) {
      const fileName = `${name}-${mode}.svg`;
      await writeFile(path.join(cardsDir, fileName), svg, 'utf8');
      written.push(fileName);
    }
  }

  const readme = buildReadme(config, data);
  await writeFile(path.join(rootDir, 'README.md'), readme, 'utf8');

  console.log(`Rendered ${written.length} SVG cards to profile/cards/ and updated README.md`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
