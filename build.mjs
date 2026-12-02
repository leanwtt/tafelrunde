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
const CSS = `:root{--p:#1f6bff;--p2:#28d7ff;--neon:#28d7ff;--d:#050b1a;--d2:#0c1a3a;--l:#e6f1ff;--m:#8aa4cc;--line:rgba(80,150,255,.28)}
*{box-sizing:border-box}html{scroll-behavior:smooth}
body{position:relative;margin:0;background:var(--d);color:var(--l);font:17px/1.65 system-ui,-apple-system,"Segoe UI",sans-serif;min-height:100vh;display:flex;flex-direction:column}
body::before{content:"";position:absolute;inset:0 0 auto 0;height:720px;background:url(/art.svg) center top/cover no-repeat;-webkit-mask-image:linear-gradient(#000 45%,transparent);mask-image:linear-gradient(#000 45%,transparent);opacity:.75;pointer-events:none}
.nav,main,footer{position:relative;z-index:1}
a{color:#7fd4ff}
.dot{font-style:normal;color:var(--neon);-webkit-text-fill-color:var(--neon);text-shadow:0 0 12px var(--neon)}
.nav{position:sticky;top:0;z-index:10;display:flex;align-items:center;justify-content:space-between;padding:12px max(16px,calc((100% - 1000px)/2));background:rgba(5,11,26,.8);backdrop-filter:blur(12px);border-bottom:1px solid var(--line)}
.brand{display:flex;align-items:center;gap:10px;font-weight:800;font-size:1.15rem;text-decoration:none;color:#fff;letter-spacing:.2px}
.logo{width:34px;height:34px;border-radius:10px;background:linear-gradient(135deg,var(--p),var(--p2));display:grid;place-items:center;box-shadow:0 0 18px rgba(40,215,255,.45)}
.nav nav a{margin-left:18px;color:var(--m);text-decoration:none;font-weight:600}
.nav nav a:hover,.nav nav a.on{color:#fff;text-shadow:0 0 12px rgba(40,215,255,.7)}
main{flex:1;width:100%;max-width:1000px;margin:0 auto;padding:32px 16px 48px}
.hero{position:relative;padding:64px 0 36px;text-align:center}
.hero::before{content:"";position:absolute;inset:0 -6%;z-index:-1;background:radial-gradient(closest-side,rgba(5,11,26,.92) 55%,rgba(5,11,26,0))}
.hero h1{font-size:clamp(2.2rem,7vw,4rem);line-height:1.05;margin:0 0 16px;letter-spacing:-.02em;color:#fff}
.hero h1 em{font-style:normal;background:linear-gradient(90deg,#5aa2ff,#28d7ff);-webkit-background-clip:text;background-clip:text;color:transparent}
.hero p{max-width:640px;margin:0 auto 24px;color:var(--m);font-size:1.1rem}
.btn{display:inline-block;margin:4px;padding:12px 22px;border-radius:999px;font-weight:700;text-decoration:none;color:#fff;background:linear-gradient(135deg,#1456d6,#1f9bff);box-shadow:0 0 0 1px rgba(40,215,255,.5),0 8px 28px rgba(40,215,255,.28)}
.btn.alt{background:transparent;box-shadow:none;border:1px solid var(--line)}
.btn:hover{filter:brightness(1.12);box-shadow:0 0 0 1px var(--neon),0 8px 30px rgba(40,215,255,.45)}
h2{margin:40px 0 14px;font-size:1.5rem}
h2::before{content:"";display:inline-block;width:10px;height:10px;margin-right:10px;border-radius:50%;background:var(--neon);box-shadow:0 0 12px var(--neon)}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px}
.card{display:block;padding:18px;border-radius:16px;background:linear-gradient(160deg,rgba(20,50,110,.35),rgba(12,26,58,.9));border:1px solid var(--line);text-decoration:none;color:var(--l);transition:.15s}
a.card:hover{border-color:var(--neon);transform:translateY(-2px);box-shadow:0 10px 34px rgba(40,215,255,.2)}
.card h3{margin:0 0 6px;font-size:1.1rem;color:#fff}
.card p{margin:0;color:var(--m);font-size:.95rem}
.meta{color:var(--m);font-size:.85rem;margin-bottom:6px}
.stat{display:inline-block;padding:4px 14px;border-radius:999px;background:rgba(40,215,255,.1);border:1px solid rgba(40,215,255,.4);color:#bfeeff;font-size:.85rem}
article{max-width:720px;margin:0 auto}
article h1{font-size:clamp(1.8rem,5vw,2.6rem);line-height:1.15;margin:8px 0;color:#fff}
article h2,article h3{margin:1.6em 0 .4em}
article img{max-width:100%;border-radius:14px}
figure{margin:1.4em 0}
figcaption,.credit{color:var(--m);font-size:.85rem;margin-top:6px}
blockquote{margin:1.2em 0;padding:4px 16px;border-left:3px solid var(--neon);color:var(--m)}
code{background:var(--d2);padding:2px 6px;border-radius:6px}
.info{margin:28px 0;padding:16px 18px;border-radius:16px;background:var(--d2);border:1px solid var(--line)}
.info .btn{font-size:.9rem;padding:8px 16px}
footer{padding:20px 16px;text-align:center;color:var(--m);font-size:.85rem;border-top:1px solid var(--line)}
footer a{margin:0 6px}`;

// Abstrakte Hintergrundgrafik: Routen, Knoten, Höhenlinien
const ART = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 520" preserveAspectRatio="xMidYMin slice">
<defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#1f6bff"/><stop offset="1" stop-color="#28d7ff"/></linearGradient>
<filter id="b" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5"/></filter></defs>
<style>.d{stroke-dasharray:10 16;animation:m 14s linear infinite}@keyframes m{to{stroke-dashoffset:-260}}
.r{transform-box:fill-box;transform-origin:center;animation:p 3.6s ease-in-out infinite}@keyframes p{0%,100%{transform:scale(1);opacity:.55}50%{transform:scale(1.5);opacity:0}}
@media (prefers-reduced-motion:reduce){.d,.r{animation:none}}</style>
<g fill="none" stroke="#3b82f6" stroke-opacity=".16" stroke-width="1.2">
<ellipse cx="960" cy="300" rx="90" ry="55"/><ellipse cx="960" cy="300" rx="150" ry="95"/><ellipse cx="960" cy="300" rx="215" ry="135"/><ellipse cx="960" cy="300" rx="285" ry="175"/><ellipse cx="960" cy="300" rx="360" ry="215"/>
<ellipse cx="190" cy="110" rx="70" ry="42"/><ellipse cx="190" cy="110" rx="130" ry="80"/><ellipse cx="190" cy="110" rx="195" ry="120"/></g>
<g fill="none" stroke-linecap="round">
<g filter="url(#b)" stroke="#28d7ff" stroke-opacity=".5" stroke-width="5"><path d="M-20 380C200 300 330 460 560 330S900 150 1220 240"/><path d="M-20 120C180 200 380 40 600 140S960 360 1220 420"/><path d="M300 540C380 400 560 380 700 260S980 60 1100-20"/></g>
<path d="M-20 380C200 300 330 460 560 330S900 150 1220 240" stroke="url(#g)" stroke-width="2.4"/>
<path d="M-20 120C180 200 380 40 600 140S960 360 1220 420" stroke="url(#g)" stroke-width="2.4" stroke-opacity=".8"/>
<path d="M300 540C380 400 560 380 700 260S980 60 1100-20" stroke="url(#g)" stroke-width="2.4" stroke-opacity=".7"/>
<path class="d" d="M-20 380C200 300 330 460 560 330S900 150 1220 240" stroke="#fff" stroke-opacity=".55" stroke-width="1.2"/>
</g>
<g fill="#050b1a" stroke="#28d7ff" stroke-width="2.4"><circle cx="560" cy="330" r="7"/><circle cx="600" cy="140" r="7"/><circle cx="700" cy="260" r="7"/></g>
<g fill="none" stroke="#28d7ff" stroke-width="1.6"><circle class="r" cx="560" cy="330" r="14"/><circle class="r" cx="600" cy="140" r="14" style="animation-delay:1.2s"/><circle class="r" cx="700" cy="260" r="14" style="animation-delay:2.4s"/></g>
</svg>`;

const LOGO = '<span class="logo"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg></span>';
const nav = a => `<header class="nav"><a class="brand" href="/">${LOGO}<span>Tafelrunde<i class="dot">.</i></span></a><nav><a href="/karte/"${a === 'karte' ? ' class="on"' : ''}>Karte</a><a href="/beitraege/"${a === 'beitraege' ? ' class="on"' : ''}>Beiträge</a></nav></header>`;
const FOOT = '<footer>Kartendaten © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a><br><a href="/impressum.html">Impressum</a>·<a href="/datenschutz.html">Datenschutz</a></footer>';
const page = ({title, desc, body, active}) => `<!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:locale" content="de_DE">
<meta name="theme-color" content="#1e1033">${NOINDEX ? '\n<meta name="robots" content="noindex">' : ''}
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="/site.css"></head>
<body>${nav(active)}<main>${body}</main>${FOOT}</body></html>`;
const RECOLOR = [['30,16,51','6,14,36'],['167,139,250','80,150,255'],['139,92,246','40,215,255'],['#8b5cf6','#1f6bff'],['#d946ef','#28d7ff'],['#1e1033','#050b1a'],['#2a1748','#0c1a3a'],['#ede9fe','#e6f1ff'],['#a89bc7','#8aa4cc'],['#e9d5ff','#bfe6ff'],['#a78bfa','#5aa2ff'],['#e879f9','#28d7ff'],['#c4b5fd','#7fd4ff'],['#7c3aed','#1456d6']];
const recolor = s => RECOLOR.reduce((t, [a, b]) => t.split(a).join(b), s);
const write = (p, c) => { const full = `${OUT}/${p}`; mkdirSync(full.replace(/\/[^/]*$/, ''), {recursive: true}); writeFileSync(full, typeof c === 'string' && /\.(html|txt)$/.test(p) ? c.split('Tafelrunde').join(NAME) : c); };

// ---------- Build ----------
rmSync(OUT, {recursive: true, force: true});
mkdirSync(OUT, {recursive: true});
write('site.css', CSS);
write('art.svg', ART);
write('robots.txt', NOINDEX ? 'User-agent: *\nDisallow: /\n' : 'User-agent: *\nAllow: /\n');
if (existsSync('favicon.svg')) cpSync('favicon.svg', `${OUT}/favicon.svg`);
for (const d of ['data', 'bilder']) if (existsSync(d)) cpSync(d, `${OUT}/${d}`, {recursive: true});
for (const f of ['impressum.html', 'datenschutz.html'])
  if (existsSync(f)) write(f, recolor(readFileSync(f, 'utf8')).replace('← Zurück zur Karte', '← Zur Startseite'));

// Kartenseite
if (existsSync('karte.html')) {
  let k = readFileSync('karte.html', 'utf8');
  if (!NOINDEX) k = k.replace(/<meta name="robots" content="noindex">\n?/, '');
  write('karte/index.html', k.replace(/<h1>Tafelrunde<\/h1>/, '<h1>Tafelrunde<i class="dot">.</i></h1>'));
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
  const m = p.meta, osm = /^\d+$/.test(m.osm || '') ? m.osm : null, wu = wikiUrl(m.wikipedia);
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
  body: `<section class="hero"><h1><em>Umwege</em> lohnen sich.</h1>
<p>Tafelrunde ist der Atlas der braunen Tafeln: Er zeigt, wo sie in Deutschland stehen, und erzählt, was dahintersteckt.</p>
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
