// Junta os vídeos do site privado (/api/videos) com os do works.json. Usado no site e no /admin.
function juntarVideos(data, r) {
  if (!r || r.ok !== true) return data; // planilha fora do ar: fica como está salvo
  const chaveDe = (w) => w.ig || w.id || w.drive || w.file;
  const porSrc = new Map(r.works.map((v) => [v.src, v]));
  const ocultos = data.hidden || [];
  data.works = data.works.filter((w) => !w.src || porSrc.has(w.src));
  data.works.forEach((w) => {
    const v = w.src && porSrc.get(w.src);
    if (!v) return;
    // capa escolhida no site privado; uma capa trocada no /admin só muda se lá escolherem outra
    if (v.capaSrc && w.capaSrc !== v.capaSrc) { w.poster = v.capaSrc; w.capaSrc = v.capaSrc; }
    else if (!v.capaSrc && w.capaSrc) { if (w.poster === w.capaSrc) delete w.poster; delete w.capaSrc; }
    if (chaveDe(w) === chaveDe(v)) return;
    const antes = chaveDe(w);
    ['id', 'drive', 'ig', 'igp', 'clip', 'file', 'poster', 'cover'].forEach((c) => delete w[c]);
    if (v.id) w.id = v.id; else w.drive = v.drive;
    if (w.capaSrc) w.poster = w.capaSrc;
    [data.top, data.order].forEach((m) => Object.keys(m || {}).forEach((c) => { m[c] = m[c].map((k) => (k === antes ? chaveDe(w) : k)); }));
  });
  r.works.forEach((v) => {
    if (!ocultos.includes(v.src) && !data.works.some((w) => w.src === v.src || chaveDe(w) === chaveDe(v))) data.works.push(Object.assign({}, v));
  });
  return data;
}
if (typeof module !== 'undefined') module.exports = juntarVideos;
