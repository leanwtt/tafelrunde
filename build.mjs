// Baut die Website nach ./dist  (Aufruf: node build.mjs)
import {readFileSync,writeFileSync,mkdirSync,readdirSync,cpSync,rmSync,existsSync} from 'node:fs';

const NAME = 'Umwegig';   // Seitenname (ersetzt überall das Wort "Tafelrunde")
const NOINDEX = true;   // auf false setzen, damit Suchmaschinen die Seite finden dürfen
const OUT = 'dist';

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const safeUrl = u => /^(https?:\/\/|\/|#)/.test(u) ? u : '#';

// ---------- Mini-Markdown ----------
function inline(t) {
  let s = esc(t);
  s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, a, u) =>
    `<a href="${safeUrl(u)}"${/^https?:/.test(u) ? ' target="_blank" rel="noopener"' : ''}>${a}</a>`);
  return s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/\*([^*]+)\*/g, '<em>$1</em>');
}
function md(src) {
  const out = [];
  for (const block of src.replace(/\r/g, '').trim().split(/\n{2,}/)) {
    const b = block.trim(); if (!b) continue;
    let m;
    if ((m = b.match(/^(#{1,3})\s+(.+)$/))) { const l = m[1].length >= 3 ? 3 : 2; out.push(`<h${l}>${inline(m[2])}</h${l}>`); continue; }
    if ((m = b.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/))) { out.push(`<figure><img src="${esc(safeUrl(m[2]))}" alt="${esc(m[1])}" loading="lazy">${m[1] ? `<figcaption>${esc(m[1])}</figcaption>` : ''}</figure>`); continue; }
    if (/^([-*]\s+.+\n?)+$/.test(b)) { out.push('<ul>' + b.split('\n').map(l => `<li>${inline(l.replace(/^[-*]\s+/, ''))}</li>`).join('') + '</ul>'); continue; }
    if (b.startsWith('>')) { out.push('<blockquote>' + inline(b.split('\n').map(l => l.replace(/^>\s?/, '')).join(' ')) + '</blockquote>'); continue; }
    out.push('<p>' + inline(b.split('\n').join(' ')) + '</p>');
  }
  return out.join('\n');
}
function parse(raw) {
  const m = raw.replace(/\r/g, '').match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  const meta = {}; let body = raw;
  if (m) {
    body = m[2];
    for (const l of m[1].split('\n')) { const i = l.indexOf(':'); if (i > 0) meta[l.slice(0, i).trim()] = l.slice(i + 1).trim().replace(/^["']|["']$/g, ''); }
  }
  return {meta, body};
}
const fmtDate = d => { const x = new Date(d); return isNaN(x) ? '' : x.toLocaleDateString('de-DE', {day: 'numeric', month: 'long', year: 'numeric'}); };
const wikiUrl = w => w && w.includes(':') ? `https://${w.split(':')[0]}.wikipedia.org/wiki/${encodeURIComponent(w.split(':').slice(1).join(':'))}` : null;

// ---------- Layout ----------
const CSS = `:root{--p:#8b5cf6;--p2:#d946ef;--d:#1e1033;--d2:#2a1748;--l:#ede9fe;--m:#a89bc7}
*{box-sizing:border-box}html{scroll-behavior:smooth}
body{margin:0;background:radial-gradient(1200px 600px at 80% -10%,rgba(139,92,246,.25),transparent),var(--d);color:var(--l);font:17px/1.65 system-ui,-apple-system,"Segoe UI",sans-serif;min-height:100vh;display:flex;flex-direction:column}
a{color:#c4b5fd}
.nav{position:sticky;top:0;z-index:10;display:flex;align-items:center;justify-content:space-between;padding:12px max(16px,calc((100% - 1000px)/2));background:rgba(30,16,51,.85);backdrop-filter:blur(12px);border-bottom:1px solid rgba(167,139,250,.2)}
.brand{display:flex;align-items:center;gap:10px;font-weight:700;font-size:1.15rem;text-decoration:none;color:#fff}
.logo{width:34px;height:34px;border-radius:10px;background:linear-gradient(135deg,var(--p),var(--p2));display:grid;place-items:center}
.nav nav a{margin-left:18px;color:var(--m);text-decoration:none;font-weight:600}
.nav nav a:hover,.nav nav a.on{color:#fff}
main{flex:1;width:100%;max-width:1000px;margin:0 auto;padding:32px 16px 48px}
.hero{padding:48px 0 32px;text-align:center}
.hero h1{font-size:clamp(2rem,6vw,3.4rem);line-height:1.15;padding-bottom:.08em;margin:0 0 14px;background:linear-gradient(90deg,#e9d5ff,#a78bfa,#e879f9);-webkit-background-clip:text;background-clip:text;color:transparent}
.hero p{max-width:640px;margin:0 auto 24px;color:var(--m);font-size:1.1rem}
.btn{display:inline-block;margin:4px;padding:12px 22px;border-radius:999px;font-weight:700;text-decoration:none;color:#fff;background:linear-gradient(135deg,var(--p),var(--p2));box-shadow:0 8px 24px rgba(139,92,246,.4)}
.btn.alt{background:transparent;border:1px solid rgba(167,139,250,.5);box-shadow:none}
.btn:hover{filter:brightness(1.1)}
h2{margin:40px 0 14px;font-size:1.5rem}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px}
.card{display:block;padding:18px;border-radius:16px;background:var(--d2);border:1px solid rgba(167,139,250,.22);text-decoration:none;color:var(--l);transition:.15s}
a.card:hover{border-color:var(--p);transform:translateY(-2px);box-shadow:0 10px 30px rgba(139,92,246,.25)}
.card h3{margin:0 0 6px;font-size:1.1rem;color:#fff}
.card p{margin:0;color:var(--m);font-size:.95rem}
.meta{color:var(--m);font-size:.85rem;margin-bottom:6px}
.stat{display:inline-block;padding:4px 12px;border-radius:999px;background:rgba(139,92,246,.2);color:#e9d5ff;font-size:.85rem}
article{max-width:720px;margin:0 auto}
article h1{font-size:clamp(1.8rem,5vw,2.6rem);line-height:1.15;margin:8px 0}
article h2,article h3{margin:1.6em 0 .4em}
article img{max-width:100%;border-radius:14px}
figure{margin:1.4em 0}
figcaption,.credit{color:var(--m);font-size:.85rem;margin-top:6px}
blockquote{margin:1.2em 0;padding:4px 16px;border-left:3px solid var(--p);color:var(--m)}
code{background:var(--d2);padding:2px 6px;border-radius:6px}
.info{margin:28px 0;padding:16px 18px;border-radius:16px;background:var(--d2);border:1px solid rgba(167,139,250,.3)}
.info .btn{font-size:.9rem;padding:8px 16px}
footer{padding:20px 16px;text-align:center;color:var(--m);font-size:.85rem;border-top:1px solid rgba(167,139,250,.15)}
footer a{margin:0 6px}`;

const LOGO = '<span class="logo"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg></span>';
const nav = a => `<header class="nav"><a class="brand" href="/">${LOGO}<span>Tafelrunde</span></a><nav><a href="/karte/"${a === 'karte' ? ' class="on"' : ''}>Karte</a><a href="/beitraege/"${a === 'beitraege' ? ' class="on"' : ''}>Beiträge</a></nav></header>`;
const FOOT = '<footer>Kartendaten © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a><br><a href="/impressum.html">Impressum</a>·<a href="/datenschutz.html">Datenschutz</a></footer>';
const page = ({title, desc, body, active}) => `<!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:locale" content="de_DE">
<meta name="theme-color" content="#1e1033">${NOINDEX ? '\n<meta name="robots" content="noindex">' : ''}
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="/site.css"></head>
<body>${nav(active)}<main>${body}</main>${FOOT}</body></html>`;
const write = (p, c) => { const full = `${OUT}/${p}`; mkdirSync(full.replace(/\/[^/]*$/, ''), {recursive: true}); writeFileSync(full, typeof c === 'string' && /\.(html|txt)$/.test(p) ? c.split('Tafelrunde').join(NAME) : c); };

// ---------- Build ----------
rmSync(OUT, {recursive: true, force: true});
mkdirSync(OUT, {recursive: true});
write('site.css', CSS);
write('robots.txt', NOINDEX ? 'User-agent: *\nDisallow: /\n' : 'User-agent: *\nAllow: /\n');
if (existsSync('favicon.svg')) cpSync('favicon.svg', `${OUT}/favicon.svg`);
for (const d of ['data', 'bilder']) if (existsSync(d)) cpSync(d, `${OUT}/${d}`, {recursive: true});
for (const f of ['impressum.html', 'datenschutz.html'])
  if (existsSync(f)) write(f, readFileSync(f, 'utf8').replace('← Zurück zur Karte', '← Zur Startseite'));

// Kartenseite
if (existsSync('karte.html')) {
  let k = readFileSync('karte.html', 'utf8');
  if (!NOINDEX) k = k.replace(/<meta name="robots" content="noindex">\n?/, '');
  const navCss = CSS.split('\n').filter(l => /^\.(nav|brand|logo)/.test(l)).join('\n');
  const layout = 'body{display:flex;flex-direction:column}.nav{position:relative;flex:none}#map{flex:1;height:auto;min-height:0}.panel{top:72px}.panel .top .logo,.panel .top>div{display:none}.panel .top::before{content:"Suche & Filter";font-weight:700;color:var(--l)}';
  k = k.replace('</style>', navCss + '\n' + layout + '\n</style>').replace('<body>', '<body>' + nav('karte'))
    .replace('<a href="/">Start</a>·<a href="/beitraege/">Beiträge</a>·', '');
  write('karte/index.html', k);
} else console.warn('WARNUNG: karte.html fehlt');

// Beiträge
const posts = [];
const dirs = readdirSync('.', {withFileTypes: true})
  .filter(d => d.isDirectory() && /^beitr(ae|ä)ge$/i.test(d.name.normalize('NFC')))
  .map(d => d.name);
console.log('Beitragsordner gefunden:', JSON.stringify(dirs), '| Hauptverzeichnis:', JSON.stringify(readdirSync('.')));
for (const dir of dirs) {
  const files = readdirSync(dir);
  console.log(`Dateien in ${dir}:`, JSON.stringify(files));
  for (const f of files) {
    if (!/\.md$/i.test(f) || f.startsWith('_')) continue;
    const {meta, body} = parse(readFileSync(`${dir}/${f}`, 'utf8').replace(/^\uFEFF/, ''));
    const slug = f.replace(/\.md$/i, '').toLowerCase().replace(/[^a-z0-9-]+/g, '-');
    posts.push({slug, meta, html: md(body), ts: new Date(meta.date).getTime() || 0});
  }
}
posts.sort((a, b) => b.ts - a.ts);
const osmMap = {};
for (const p of posts) {
  const m = p.meta, osm = /^\d+$/.test(m.osm || '') ? m.osm : ((p.slug.match(/^(\d{5,})-/) || [])[1] || null), wu = wikiUrl(m.wikipedia);
  if (osm) osmMap[osm] = p.slug;
  const img = m.image ? `<figure><img src="${esc(safeUrl(m.image))}" alt="${esc(m.image_alt || m.title)}">${m.image_credit ? `<figcaption>${esc(m.image_credit)}</figcaption>` : ''}</figure>` : '';
  const info = (osm || wu) ? `<div class="info"><strong>Zu dieser Tafel</strong><p>${osm ? `<a class="btn" href="/karte/?tafel=${osm}">Auf der Karte zeigen</a>` : ''}${osm ? `<a class="btn alt" href="https://www.openstreetmap.org/node/${osm}" target="_blank" rel="noopener">OpenStreetMap</a>` : ''}${wu ? `<a class="btn alt" href="${esc(wu)}" target="_blank" rel="noopener">Wikipedia</a>` : ''}</p></div>` : '';
  write(`beitraege/${p.slug}/index.html`, page({
    title: `${m.title || p.slug} – Tafelrunde`, desc: m.summary || m.title || '', active: 'beitraege',
    body: `<article><p><a href="/beitraege/">← Alle Beiträge</a></p><div class="meta">${esc(fmtDate(m.date))}</div><h1>${esc(m.title || p.slug)}</h1>${img}${p.html}${info}</article>`}));
}
write('data/beitraege.json', JSON.stringify(osmMap));
const card = p => `<a class="card" href="/beitraege/${p.slug}/"><div class="meta">${esc(fmtDate(p.meta.date))}</div><h3>${esc(p.meta.title || p.slug)}</h3><p>${esc(p.meta.summary || '')}</p></a>`;
write('beitraege/index.html', page({
  title: 'Beiträge – Tafelrunde', desc: 'Beiträge zu einzelnen touristischen Unterrichtungstafeln in Deutschland.', active: 'beitraege',
  body: `<h1>Beiträge</h1><p>Geschichten und Hintergründe zu einzelnen Tafeln.</p><div class="grid">${posts.map(card).join('') || '<p>Noch keine Beiträge.</p>'}</div>`}));

// Startseite
let n = 0; try { n = JSON.parse(readFileSync('data/tafeln.json', 'utf8')).length; } catch {}
write('index.html', page({
  title: 'Tafelrunde – Touristische Unterrichtungstafeln in Deutschland',
  desc: 'Interaktive Karte der braunen touristischen Unterrichtungstafeln in Deutschland, mit Suche, Filter und Beiträgen.',
  body: `<section class="hero"><h1>Die braunen Tafeln – auf einer Karte</h1>
<p>Tafelrunde sammelt die touristischen Unterrichtungstafeln in Deutschland, zeigt, wo sie stehen, und erzählt, was dahintersteckt.</p>
<a class="btn" href="/karte/">Zur Karte</a><a class="btn alt" href="/beitraege/">Beiträge lesen</a>
${n ? `<p style="margin-top:18px"><span class="stat">${n.toLocaleString('de')} Tafeln erfasst</span></p>` : ''}</section>
<h2>Was sind touristische Unterrichtungstafeln?</h2>
<p>Das sind die braunen Schilder, die vor allem an Autobahnen auf Sehenswürdigkeiten und Regionen am Wegesrand hinweisen. In der Straßenverkehrs-Ordnung heißen sie Zeichen 386.3.</p>
<div class="grid">
<div class="card"><h3>Interaktive Karte</h3><p>Alle erfassten Tafeln auf einen Blick, gebündelt zu Gruppen, die sich beim Hineinzoomen auflösen.</p></div>
<div class="card"><h3>Suchen und filtern</h3><p>Finde Tafeln nach Namen und lass dir nur die mit Wikipedia-Verweis anzeigen.</p></div>
<div class="card"><h3>Beiträge</h3><p>Hintergründe und Geschichten zu einzelnen Tafeln, direkt mit der Karte verknüpft.</p></div></div>
<h2>Neueste Beiträge</h2><div class="grid">${posts.slice(0, 3).map(card).join('') || '<p>Noch keine Beiträge.</p>'}</div>
<h2>Woher kommen die Daten?</h2>
<p>Die Standorte stammen aus OpenStreetMap und werden einmal pro Woche aktualisiert. Fehlt eine Tafel, kann sie dort jeder ergänzen, sie erscheint dann automatisch hier.</p>`}));

console.log(`Fertig: ${posts.length} Beitrag/Beiträge, ${n} Tafeln -> ${OUT}/`);
