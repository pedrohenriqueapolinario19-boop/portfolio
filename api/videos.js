// Vídeos marcados no site privado. A planilha só tem título, link e categoria.
const PLANILHA = '16lZxg8qsaEWTMFAUit7uF4eRCAkzilPa1w6bUeqld7M';
const CATS = { documentario: 'Documentary', motion: 'Motion Design', truecrime: 'True Crime', jogos: 'Gaming', vlogs: 'Vlogs', social: 'Social Media' };

function csv(texto) {
  const linhas = [[]];
  let campo = '', aspas = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (aspas) {
      if (c !== '"') campo += c;
      else if (texto[i + 1] === '"') { campo += '"'; i++; }
      else aspas = false;
    } else if (c === '"') aspas = true;
    else if (c === ',') { linhas[linhas.length - 1].push(campo); campo = ''; }
    else if (c === '\n') { linhas[linhas.length - 1].push(campo); campo = ''; linhas.push([]); }
    else if (c !== '\r') campo += c;
  }
  linhas[linhas.length - 1].push(campo);
  return linhas;
}

function video([titulo, link, cat, src, capa]) {
  if (!titulo || !link || !CATS[cat] || !src) return null;
  const yt = link.match(/^https:\/\/(?:www\.|m\.)?(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/);
  const drive = link.match(/^https:\/\/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:.*&)?id=)([\w-]{20,})/);
  if (!yt && !drive) return null;
  return Object.assign(yt ? { id: yt[1] } : { drive: drive[1] }, { title: titulo.replace(/[<>"]/g, ''), cat: CATS[cat], keys: [cat], desc: '', src }, /^https:\/\/drive\.google\.com\/thumbnail\?id=[\w-]+&sz=w\d+$/.test(capa || '') ? { poster: capa, capaSrc: capa } : {});
}

module.exports = async (req, res) => {
  let works = [], ok = false;
  try {
    const r = await fetch('https://docs.google.com/spreadsheets/d/' + PLANILHA + '/export?format=csv');
    if (r.ok && /csv/.test(r.headers.get('content-type') || '')) { works = csv(await r.text()).slice(1).map(video).filter(Boolean); ok = true; }
  } catch (e) { /* sem a planilha, o site mostra só os vídeos do works.json */ }
  res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=300');
  res.status(200).json({ ok, works });
};
module.exports.csv = csv;
module.exports.video = video;
