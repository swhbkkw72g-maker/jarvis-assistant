const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const output = path.join(root, 'www');
const apiBase = (process.env.JARVIS_API_BASE || '').trim();

if (!apiBase) {
  console.error('Missing JARVIS_API_BASE. Set it to the HTTPS URL of the JARVIS backend before building the native app.');
  process.exit(1);
}

let parsed;
try {
  parsed = new URL(apiBase);
} catch {
  console.error('JARVIS_API_BASE must be a valid HTTPS URL.');
  process.exit(1);
}
if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.search || parsed.hash) {
  console.error('JARVIS_API_BASE must be a clean HTTPS origin or base URL without credentials, query, or fragment.');
  process.exit(1);
}

fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(output, { recursive: true });

for (const file of ['index.html', 'manifest.webmanifest', 'icon.svg']) {
  fs.copyFileSync(path.join(root, file), path.join(output, file));
}

const htmlPath = path.join(output, 'index.html');
let html = fs.readFileSync(htmlPath, 'utf8');
const runtimeConfig = '<script src="./runtime-config.js"></script>';
if (!html.includes('</head>')) {
  throw new Error('index.html is missing its closing </head> tag.');
}
html = html.replace('</head>', runtimeConfig + '</head>');
fs.writeFileSync(htmlPath, html);

fs.writeFileSync(
  path.join(output, 'runtime-config.js'),
  'window.JARVIS_API_BASE = ' + JSON.stringify(parsed.origin) + ';\n',
  'utf8'
);

console.log('JARVIS native web assets prepared in ./www');
