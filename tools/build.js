// Builds the page from src/template.html.
//   node tools/build.js
// Writes:
//   index.html               the website / Android app page (images as separate files in images/)
//   dist/standalone.html     one self-contained file with the images inside (for a USB stick)
// {{IMGn}} in the template means images/imageN.png.
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const tpl = fs.readFileSync(path.join(root, 'src', 'template.html'), 'utf8');
const img = n => path.join(root, 'images', 'image' + n + '.png');

const missing = [...new Set([...tpl.matchAll(/\{\{IMG(\d+)\}\}/g)].map(m => m[1]))].filter(n => !fs.existsSync(img(n)));
if (missing.length) throw new Error('Missing images: ' + missing.map(n => 'images/image' + n + '.png').join(', '));

// 1) website + Android app
let site = tpl.replace(/\{\{IMG(\d+)\}\}/g, (m, n) => 'images/image' + n + '.png');
site = site.replace('<meta name="claude:viewport-fit-sides" content="cover">',
  '<link rel="manifest" href="manifest.webmanifest">\n<meta name="theme-color" content="#0B0B8A">\n' +
  '<meta name="mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-capable" content="yes">\n' +
  '<link rel="icon" href="icon-192.png">\n<link rel="apple-touch-icon" href="icon-192.png">');
site = site.replace(/<\/body>(?![\s\S]*<\/body>)/,
  '<script>if("serviceWorker" in navigator&&location.protocol==="https:"){navigator.serviceWorker.register("sw.js").catch(function(){})}</script>\n</body>');
fs.writeFileSync(path.join(root, 'index.html'), site);

// 2) single self-contained file
const single = tpl.replace(/\{\{IMG(\d+)\}\}/g, (m, n) => 'data:image/png;base64,' + fs.readFileSync(img(n)).toString('base64'));
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist', 'standalone.html'), single);

// 3) bump the offline cache so screens pick up the new version
const swPath = path.join(root, 'sw.js');
let sw = fs.readFileSync(swPath, 'utf8');
sw = sw.replace(/shuwaymiyah-v(\d+)/, (m, v) => 'shuwaymiyah-v' + (Number(v) + 1));
fs.writeFileSync(swPath, sw);

// every inline script must parse
for (const html of [site, single]) {
  const re = /<script>([\s\S]*?)<\/script>/g; let m;
  while ((m = re.exec(html))) new Function(m[1]);
}
console.log('Built index.html (' + Math.round(site.length / 1024) + ' KB) and dist/standalone.html (' + (single.length / 1048576).toFixed(2) + ' MB)');
