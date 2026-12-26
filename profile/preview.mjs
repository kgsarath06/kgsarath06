import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const cardsDir = path.join(__dirname, 'cards');
const configPath = path.join(__dirname, 'config.json');
const PORT = Number(process.env.PORT) || 4173;

function renderStack(mode, config, bust) {
  const q = bust ? `?v=${bust}` : '';
  const src = (name) => `/profile/cards/${name}-${mode}.svg${q}`;
  const projects = (config.projects || []).slice(0, 4);
  const links = (config.links || []).slice(0, 4);

  const projectRows = [];
  for (let i = 0; i < projects.length; i += 2) {
    const pair = projects.slice(i, i + 2).map((p, o) => {
      const idx = i + o + 1;
      return `<a class="half" href="${p.url}" target="_blank" rel="noreferrer"><img src="${src(`project-${idx}`)}" alt="${p.name}" /></a>`;
    }).join('\n');
    projectRows.push(`<div class="row pair">${pair}</div>`);
  }

  const linkRow = links.map((l, idx) => (
    `<a class="quarter" href="${l.url}" target="_blank" rel="noreferrer"><img src="${src(`link-${idx + 1}`)}" alt="${l.label}" /></a>`
  )).join('\n');

  return `
  <section class="gh-canvas gh-${mode}">
    <div class="gh-header">
      <span class="gh-dot"></span>
      <span>${config.username || 'profile'} / README.md</span>
      <span class="gh-mode-tag">${mode === 'dark' ? 'Dark Mode' : 'Light Mode'}</span>
    </div>
    <article class="gh-readme">
      <div class="row"><img src="${src('header')}" alt="Header" /></div>
      <div class="row"><img src="${src('about')}" alt="About" /></div>
      <div class="row"><img src="${src('stack')}" alt="Stack" /></div>
      <div class="row pair">
        <div class="half"><img src="${src('stats')}" alt="Stats" /></div>
        <div class="half"><img src="${src('languages')}" alt="Languages" /></div>
      </div>
      <div class="row"><img src="${src('streak')}" alt="Streak" /></div>
      <div class="row"><img src="${src('projects-heading')}" alt="Projects Heading" /></div>
      ${projectRows.join('\n')}
      <div class="row links">${linkRow}</div>
      <div class="row"><img src="${src('footer')}" alt="Footer" /></div>
    </article>
  </section>`;
}

function buildHtml(config, view, bust) {
  const showLight = view === 'both' || view === 'light';
  const showDark = view === 'both' || view === 'dark';

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${config.name || config.username} - GitHub Profile Cards Preview</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
      background: #16181d;
      color: #e6edf3;
    }
    header.toolbar {
      position: sticky;
      top: 0;
      z-index: 20;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 12px 24px;
      background: rgba(22, 24, 29, 0.92);
      border-bottom: 1px solid #2b303a;
      backdrop-filter: blur(8px);
    }
    .title {
      font-size: 14px;
      font-weight: 600;
      letter-spacing: 0.2px;
    }
    .title span {
      color: #8b949e;
      font-weight: 400;
      margin-left: 8px;
    }
    nav {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }
    nav a {
      text-decoration: none;
      font-size: 12.5px;
      padding: 6px 12px;
      border-radius: 6px;
      border: 1px solid #30363d;
      color: #c9d1d9;
      background: #21262d;
    }
    nav a.active {
      background: #e1141a;
      border-color: #e1141a;
      color: #fff;
      font-weight: 600;
    }
    main {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 32px;
      padding: 28px 20px 64px;
    }
    .gh-canvas {
      width: 100%;
      max-width: 960px;
      border-radius: 10px;
      overflow: hidden;
      border: 1px solid #30363d;
    }
    .gh-light {
      background: #ffffff;
      color: #1f2328;
      border-color: #d0d7de;
    }
    .gh-dark {
      background: #0d1117;
      color: #e6edf3;
      border-color: #30363d;
    }
    .gh-header {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 10px 16px;
      font-size: 12px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      border-bottom: 1px solid currentColor;
      border-color: inherit;
    }
    .gh-dot {
      width: 8px;
      height: 8px;
      border-radius: 2px;
      background: #e1141a;
      display: inline-block;
    }
    .gh-mode-tag {
      margin-left: auto;
      opacity: 0.7;
    }
    .gh-readme {
      max-width: 896px;
      margin: 0 auto;
      padding: 24px 16px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .row {
      width: 100%;
      display: flex;
      justify-content: center;
      align-items: stretch;
    }
    .row > img {
      width: 100%;
      height: auto;
      display: block;
    }
    .row.pair {
      gap: 2%;
    }
    .row.pair .half {
      width: 49%;
      display: block;
    }
    .row.pair .half img {
      width: 100%;
      height: auto;
      display: block;
    }
    .row.links {
      gap: 2.666%;
    }
    .row.links .quarter {
      width: 23%;
      display: block;
    }
    .row.links .quarter img {
      width: 100%;
      height: auto;
      display: block;
    }
  </style>
</head>
<body>
  <header class="toolbar">
    <div class="title">
      GitHub Profile README Preview
      <span>896px GitHub README width · rendered as &lt;img&gt;</span>
    </div>
    <nav>
      <a href="/?view=both" class="${view === 'both' ? 'active' : ''}">Light &amp; Dark</a>
      <a href="/?view=light" class="${view === 'light' ? 'active' : ''}">Light Only</a>
      <a href="/?view=dark" class="${view === 'dark' ? 'active' : ''}">Dark Only</a>
      <a href="/?view=${encodeURIComponent(view)}&amp;r=${Date.now()}">Replay Animations</a>
    </nav>
  </header>
  <main>
    ${showLight ? renderStack('light', config, bust) : ''}
    ${showDark ? renderStack('dark', config, bust) : ''}
  </main>
</body>
</html>`;
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', `http://localhost:${PORT}`);
    if (url.pathname === '/' || url.pathname === '/index.html') {
      const config = JSON.parse(await readFile(configPath, 'utf8'));
      const view = ['both', 'light', 'dark'].includes(url.searchParams.get('view'))
        ? url.searchParams.get('view')
        : 'both';
      const bust = url.searchParams.get('r') || '';
      const html = buildHtml(config, view, bust);
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      res.end(html);
      return;
    }

    if (url.pathname.startsWith('/profile/cards/') && url.pathname.endsWith('.svg')) {
      const fileName = path.basename(url.pathname);
      const filePath = path.join(cardsDir, fileName);
      if (!filePath.startsWith(cardsDir)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }
      const svg = await readFile(filePath);
      res.writeHead(200, {
        'Content-Type': 'image/svg+xml; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      res.end(svg);
      return;
    }

    if (url.pathname === '/README.md') {
      const readme = await readFile(path.join(rootDir, 'README.md'), 'utf8');
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(readme);
      return;
    }

    res.writeHead(404);
    res.end('Not found');
  } catch (err) {
    res.writeHead(500);
    res.end(`Server error: ${err.message}`);
  }
});

server.listen(PORT, () => {
  console.log(`Preview server running at http://localhost:${PORT}`);
});
