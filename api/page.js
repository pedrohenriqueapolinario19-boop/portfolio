// Serve o site em /top3/..., /work/... e /video/... com a prévia (Open Graph) do vídeo ou da seção do link.
const fs = require('fs');
const path = require('path');
const juntarVideos = require('../videos.js');
const { csv, video } = require('./videos.js');

const PLANILHA = '16lZxg8qsaEWTMFAUit7uF4eRCAkzilPa1w6bUeqld7M';
const FSLUG = { motion: 'motion-design', documentario: 'documentary', truecrime: 'true-crime', jogos: 'gaming', vlogs: 'vlogs', social: 'social-media' };
const NOME = { motion: 'Motion Design', documentario: 'Documentary', truecrime: 'True Crime', jogos: 'Gaming', vlogs: 'Vlogs', social: 'Social Media' };
const keyOf = (w) => w.ig || w.id || w.drive || w.file;
const slugOf = (w) => w.title.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const esc = (t) => String(t || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

async function dados() {
  const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'works.json'), 'utf8'));
  data.top = data.top || {};
  try {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 2500);
    const r = await fetch('https://docs.google.com/spreadsheets/d/' + PLANILHA + '/export?format=csv', { signal: ctl.signal });
    clearTimeout(t);
    if (r.ok && /csv/.test(r.headers.get('content-type') || '')) juntarVideos(data, { ok: true, works: csv(await r.text()).slice(1).map(video).filter(Boolean) });
  } catch (e) { /* sem a planilha, usa só o works.json */ }
  return data;
}

function topList(data, k) {
  const ids = data.top[k] && data.top[k].length ? data.top[k] : data.works.filter((w) => w.keys.includes(k)).slice(0, 3).map(keyOf);
  return ids.map((id) => data.works.find((w) => keyOf(w) === id)).filter(Boolean);
}

function midia(w, base) {
  const abs = (u) => (/^https?:/.test(u) ? u : base + '/' + u.replace(/^\//, ''));
  const img = w.cover || w.poster ? abs(w.cover || w.poster)
    : w.id ? 'https://i.ytimg.com/vi/' + w.id + '/hqdefault.jpg'
    : w.drive ? 'https://drive.google.com/thumbnail?id=' + w.drive + '&sz=w1280' : '';
  const mp4 = w.file || w.clip ? abs(w.file || w.clip) : '';
  return { img, mp4, yt: w.id && !mp4 ? 'https://www.youtube.com/embed/' + w.id : '' };
}

function tags({ title, desc, url, img, mp4, yt }) {
  const t = [
    ['og:type', mp4 || yt ? 'video.other' : 'website'], ['og:site_name', 'Pedro Apolinário'],
    ['og:title', title], ['og:description', desc], ['og:url', url]
  ];
  if (img) t.push(['og:image', img]);
  if (mp4) t.push(['og:video', mp4], ['og:video:secure_url', mp4], ['og:video:type', 'video/mp4'], ['og:video:width', '1280'], ['og:video:height', '720']);
  else if (yt) t.push(['og:video', yt], ['og:video:secure_url', yt], ['og:video:type', 'text/html'], ['og:video:width', '1280'], ['og:video:height', '720']);
  let h = t.map(([p, c]) => '<meta property="' + p + '" content="' + esc(c) + '">').join('\n');
  h += '\n<meta name="twitter:card" content="' + (yt ? 'player' : 'summary_large_image') + '">';
  if (img) h += '\n<meta name="twitter:image" content="' + esc(img) + '">';
  if (yt) h += '\n<meta name="twitter:player" content="' + esc(yt) + '">\n<meta name="twitter:player:width" content="1280">\n<meta name="twitter:player:height" content="720">';
  return h;
}

module.exports = async (req, res) => {
  const base = 'https://' + (req.headers['x-forwarded-host'] || req.headers.host);
  const rota = String((req.query && req.query.p) || '').replace(/^\/+|\/+$/g, '');
  const [sec, a, b] = rota.split('/').map((x) => decodeURIComponent(x || ''));
  let html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const data = await dados();
  const cat = Object.keys(FSLUG).find((k) => FSLUG[k] === a);
  const slug = sec === 'video' ? a : b;
  const w = slug && data.works.find((x) => slugOf(x) === slug);
  let info;
  if (w) {
    info = Object.assign({ title: w.title + ' · Pedro Apolinário', desc: w.desc || w.cat || 'Video editor portfolio.' }, midia(w, base));
  } else if (cat) {
    const lista = sec === 'top3' ? topList(data, cat) : data.works.filter((x) => x.keys.includes(cat));
    const comVideo = lista.find((x) => x.file || x.clip) || lista[0];
    info = Object.assign({ title: (sec === 'top3' ? 'Best work · ' : '') + NOME[cat] + ' · Pedro Apolinário', desc: lista.map((x) => x.title).slice(0, 3).join(' · ') }, comVideo ? midia(comVideo, base) : {});
  }
  if (info) {
    info.url = base + '/' + rota;
    html = html.replace(/<!--OG-->[\s\S]*?<!--\/OG-->/, '<!--OG-->\n' + tags(info) + '\n<!--/OG-->').replace(/<title>[^<]*<\/title>/, '<title>' + esc(info.title) + '</title>');
  }
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=300');
  res.status(200).send(html);
};
