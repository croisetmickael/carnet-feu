// CARNET FEU — carnet d'expositions local. Aucune requête réseau : tout reste dans le navigateur.
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KEY = 'carnetfeu.v1';

const L = {
  types: { intervention: 'Intervention', formation: 'Formation / exercice', hors: 'Hors intervention' },
  natures: ['Fumées / feu', 'Amiante', 'Agents chimiques dangereux', 'Radiologique', 'Risque biologique', 'Choc psychologique'],
  materiaux: ['Bois / dérivés', 'Plastiques', 'Mousses / matelas', 'Textiles', 'Câbles électriques', 'Caoutchouc / pneus', 'Hydrocarbures', 'Peintures / solvants', 'Isolants', 'Batteries lithium', 'Véhicule', 'Végétation', 'Produits phytosanitaires', 'Fibrociment / flocage', 'Métaux', 'Inconnu'],
  intensites: ['faible', 'modérée', 'forte'],
  protections: ['ARI', 'ARI puis retrait', 'Masque FFP', 'Masque cartouche', 'Cagoule seule', 'Tenue de feu sans ARI', 'Combinaison chimique', 'Protection partielle', 'Aucune'],
  decon: ['Retrait de la tenue sur place', 'Rinçage / lingettes sur la peau', 'Douche au retour', 'Lavage des mains et du visage', 'Tenue mise en sac', 'Cagoule nettoyée / changée', 'Cabine non utilisée en tenue souillée', 'Nettoyage du matériel'],
  symptomes: {
    Respiratoires: ['Toux', 'Gêne respiratoire', 'Gorge irritée'],
    Yeux: ['Irritation', 'Larmoiement'],
    Neurologiques: ['Maux de tête', 'Vertiges', 'Nausées', 'Fatigue inhabituelle'],
    Peau: ['Rougeurs', 'Démangeaisons'],
    Chaleur: ['Sueurs importantes', 'Crampes', 'Soif intense', 'Fréquence cardiaque élevée', 'Malaise', 'Courbatures'],
    Psychologiques: ['Sidération', 'Anxiété', 'Flash / images en tête', 'Troubles du sommeil', 'Irritabilité', 'Tristesse', 'Évitement', 'Hypervigilance'],
    Autres: ['Goût métallique', 'Autre']
  }
};

let db = { fiches: [] }, key = null, salt = null, tab = 'home', periode = 'all';

// ---------- stockage chiffré (AES-GCM, clé dérivée PBKDF2 du code) ----------
const b64 = b => { let s = ''; for (const x of new Uint8Array(b)) s += String.fromCharCode(x); return btoa(s); };
const unb = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function derive(pin, s) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: s, iterations: 200000, hash: 'SHA-256' }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function seal() {
  if (!key) return { v: 1, plain: db };
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(db)));
  return { v: 1, salt: b64(salt), iv: b64(iv), ct: b64(ct) };
}
async function unseal(box, pin) {
  if (box.plain) return box.plain;
  salt = unb(box.salt);
  key = await derive(pin, salt);
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb(box.iv) }, key, unb(box.ct))));
}
async function save() {
  try { localStorage.setItem(KEY, JSON.stringify(await seal())); } catch (e) { alert('Enregistrement impossible : ' + e.message); }
}

// ---------- calculs ----------
const nowLocal = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
const years = () => [...new Set(db.fiches.map(f => f.date.slice(0, 4)))].sort().reverse();
const inPeriod = f => periode === 'all' || f.date.startsWith(periode);
function stats(list) {
  const h = f => +f.date.slice(11, 13);
  const sum = a => a.reduce((t, f) => t + (+f.duree || 0), 0);
  return {
    n: list.length, min: sum(list),
    fortes: list.filter(f => f.intensite === 'forte').length,
    minSansProt: sum(list.filter(f => f.protection === 'Aucune')),
    nuit: list.filter(f => h(f) < 5).length,
    amiante: list.filter(f => f.natures.includes('Amiante')).length,
    caserne: 0
  };
}
const hm = m => `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`;

// ---------- vues ----------
const chk = (name, list, sel = []) => list.map(x => `<label class="c"><input type="checkbox" name="${name}" value="${esc(x)}" ${sel.includes(x) ? 'checked' : ''}>${esc(x)}</label>`).join('');
const opt = (list, v) => list.map(x => `<option ${x === v ? 'selected' : ''}>${esc(x)}</option>`).join('');

function ficheLine(f) {
  return `<button class="row" data-edit="${f.id}"><b>${esc(f.date.replace('T', ' '))}</b> · ${esc(L.types[f.type])}${f.complete ? '' : ' <i class="tag">à compléter</i>'}<br><small>${esc([f.motif, f.commune, f.intensite && 'fumées ' + f.intensite, f.duree && f.duree + ' min'].filter(Boolean).join(' · '))}</small></button>`;
}

// ---------- lecteur de présentation (diapos défilant comme une vidéo) ----------
let vid = { i: 0, t: 0, timer: null }; const DUR = 6000;
const slideHtml = s => `<div class="k">${s[0]}</div><h2>${s[1]}</h2>${s[2] ? `<p>${s[2]}</p>` : ''}${s[3] ? `<div class="sg">${s[3].map(c => `<div><b>${c[0]}</b>${c[1]}</div>`).join('')}</div>` : ''}`;
function stopVid() { clearInterval(vid.timer); vid.timer = null; $('#pp') && ($('#pp').textContent = '▶'); $('#frame')?.classList.remove('play'); }
function showSlide(i) {
  vid.i = (i + SLIDES.length) % SLIDES.length; vid.t = 0;
  $('#slide').innerHTML = slideHtml(SLIDES[vid.i]); $('#cnt').textContent = `${vid.i + 1} / ${SLIDES.length}`; bar();
}
const bar = () => { $('#bar').style.width = ((vid.i + vid.t / DUR) / SLIDES.length * 100) + '%'; };
function playVid() {
  if (vid.timer) return stopVid();
  $('#pp').textContent = '❚❚'; $('#frame').classList.add('play');
  vid.timer = setInterval(() => { vid.t += 100; if (vid.t >= DUR) { if (vid.i === SLIDES.length - 1) return stopVid(); showSlide(vid.i + 1); } else bar(); }, 100);
}
const player = () => `<div class="video noprint"><div id="frame"><div id="slide">${slideHtml(SLIDES[vid.i])}</div><button id="big" aria-label="Lire la présentation">▶</button></div>
  <div class="ctl"><button id="prev" aria-label="Précédent">⏮</button><button id="pp" aria-label="Lecture / pause">▶</button><button id="next" aria-label="Suivant">⏭</button><div class="trk"><i id="bar"></i></div><small id="cnt">${vid.i + 1} / ${SLIDES.length}</small></div></div>`;

function render() {
  stopVid();
  const v = $('#view'), all = db.fiches.filter(inPeriod), s = stats(all);
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  const draft = db.fiches.find(f => !f.complete);
  if (tab === 'home') {
    v.innerHTML = `<h1>Exposition</h1>${player()}
      <p class="big"><b>${s.n}</b> expositions · <b>${hm(s.min)}</b> déclarées</p>
      <p class="note">Indicateur : les durées déclarées restent approximatives.</p>
      <button class="cta" id="expose">J'ai été exposé</button>
      <p class="note">Enregistre l'instant ; complétez la fiche quand vous avez le temps.</p>
      ${draft ? `<h2>Fiche commencée</h2>${ficheLine(draft)}` : ''}`;
  } else if (tab === 'carnet') {
    v.innerHTML = `<h1>Carnet</h1><button id="add" class="sec">+ Ajouter une fiche (ancienne ou formation)</button>` +
      (db.fiches.length ? [...db.fiches].sort((a, b) => b.date.localeCompare(a.date)).map(ficheLine).join('') : '<p class="note">Aucune fiche pour l\'instant.</p>');
  } else if (tab === 'releve') {
    const rows = years().map(y => { const t = stats(db.fiches.filter(f => f.date.startsWith(y))); return `<tr><td>${y}</td><td>${t.n}</td><td>${hm(t.min)}</td><td>${t.fortes}</td><td>${hm(t.minSansProt)}</td></tr>`; }).join('');
    v.innerHTML = `<h1>Relevé</h1>
      <label class="noprint">Période <select id="per"><option value="all">Toute la carrière</option>${years().map(y => `<option ${y === periode ? 'selected' : ''}>${y}</option>`).join('')}</select></label>
      <div class="grid"><div><b>${s.n}</b>expositions</div><div><b>${hm(s.min)}</b>durée cumulée</div><div><b>${hm(s.minSansProt)}</b>sans protection respiratoire</div><div><b>${s.fortes}</b>fumées fortes</div><div><b>${s.nuit}</b>de nuit (0 h – 5 h)</div><div><b>${s.amiante}</b>amiante</div></div>
      <table><tr><th>Année</th><th>Exp.</th><th>Durée</th><th>Fortes</th><th>Sans prot.</th></tr>${rows}</table>
      <div class="noprint"><button id="csv">Export CSV</button> <button id="pdf">Imprimer / PDF</button></div>
      <p class="note">Document personnel déclaratif. Il ne remplace pas le relevé réglementaire du service et ne pose aucun diagnostic. Généré le ${new Date().toLocaleDateString('fr-FR')}.</p>`;
  } else {
    v.innerHTML = `<h1>Réglages</h1>
      <p class="note">Données : ${db.fiches.length} fiches, ${key ? 'chiffrées (AES-256)' : '<b>non chiffrées</b>'} sur cet appareil. Rien n'est envoyé.</p>
      <button id="pin">${key ? 'Changer le code' : 'Définir un code (chiffrement)'}</button>
      <button id="bak">Télécharger une sauvegarde</button>
      <label class="fileb">Restaurer une sauvegarde<input type="file" id="rest" accept=".carnetfeu,.json" hidden></label>
      <button id="wipe" class="danger">Effacer tout</button>
      <p class="note">Sans sauvegarde hors de l'appareil, vider les données du navigateur efface le carnet. Garde une copie (mail à soi-même, cloud perso).</p>
      <p class="note">Application indépendante, non officielle. Inspirée du guide DGSCGC « toxicité des fumées » et de la circulaire du 14 janvier 2025.</p>`;
  }
}

function editor(id) {
  const f = db.fiches.find(x => x.id === id) || { id: crypto.randomUUID(), date: nowLocal(), type: 'intervention', natures: [], materiaux: [], decon: [], symptomes: [], isNew: true };
  const sym = Object.entries(L.symptomes).map(([g, l]) => `<details><summary>${g}</summary>${chk('symptomes', l.map(x => g + ' – ' + x), f.symptomes)}</details>`).join('');
  $('#ed').innerHTML = `<form id="f"><h1>Fiche d'exposition</h1>
    <label>Date et heure<input type="datetime-local" name="date" value="${f.date}" required></label>
    <label>Type<select name="type">${Object.entries(L.types).map(([k, t]) => `<option value="${k}" ${k === f.type ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
    <label>Motif<input name="motif" value="${esc(f.motif)}" placeholder="feu d'habitation, caisson, atelier…"></label>
    <label>Commune<input name="commune" value="${esc(f.commune)}"></label>
    <label>Engin<input name="engin" value="${esc(f.engin)}"></label>
    <details open><summary>Natures de l'exposition</summary>${chk('natures', L.natures, f.natures)}</details>
    <details><summary>Ce qui brûlait / matériaux</summary>${chk('materiaux', L.materiaux, f.materiaux)}</details>
    <label>Intensité des fumées<select name="intensite"><option value="">—</option>${opt(L.intensites, f.intensite)}</select></label>
    <p class="note">Repère : fumées claires ou à distance → faible · denses, noires ou chaudes, feu établi → forte. Appréciation personnelle.</p>
    <label>Durée dans l'ambiance (minutes)<input type="number" name="duree" min="0" value="${esc(f.duree)}"></label>
    <label>Protection respiratoire<select name="protection"><option value="">—</option>${opt(L.protections, f.protection)}</select></label>
    <details><summary>Décontamination</summary>${chk('decon', L.decon, f.decon)}</details>
    <details><summary>Ressenti (aucun diagnostic)</summary>${sym}</details>
    <label>Note personnelle<textarea name="note" rows="3">${esc(f.note)}</textarea></label>
    <div class="bar"><button type="submit" name="act" value="done" class="cta">Enregistrer la fiche</button>
    <button type="submit" name="act" value="draft">Compléter plus tard</button>
    <button type="button" id="cancel">Fermer</button>
    ${f.isNew ? '' : '<button type="button" id="del" class="danger">Supprimer</button>'}</div></form>`;
  $('#ed').hidden = false;
  $('#cancel').onclick = closeEd;
  if ($('#del')) $('#del').onclick = async () => { if (confirm('Supprimer cette fiche ?')) { db.fiches = db.fiches.filter(x => x.id !== f.id); await save(); closeEd(); } };
  $('#f').onsubmit = async e => {
    e.preventDefault();
    const d = new FormData(e.target), g = n => d.getAll(n);
    const n = { id: f.id, date: d.get('date'), type: d.get('type'), motif: d.get('motif').trim(), commune: d.get('commune').trim(), engin: d.get('engin').trim(), natures: g('natures'), materiaux: g('materiaux'), intensite: d.get('intensite'), duree: d.get('duree'), protection: d.get('protection'), decon: g('decon'), symptomes: g('symptomes'), note: d.get('note').trim(), complete: e.submitter.value === 'done' };
    db.fiches = db.fiches.filter(x => x.id !== f.id).concat(n);
    await save(); closeEd();
  };
}
function closeEd() { $('#ed').hidden = true; render(); }

// ---------- actions ----------
const dl = (name, text, type) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); };
function csv() {
  const cols = ['date', 'type', 'motif', 'commune', 'engin', 'natures', 'materiaux', 'intensite', 'duree', 'protection', 'decon', 'symptomes', 'note'];
  const cell = v => '"' + String(Array.isArray(v) ? v.join(' | ') : v ?? '').replace(/"/g, '""') + '"';
  // le préfixe ' neutralise l'injection de formule dans Excel/Sheets
  const safe = v => /^[=+\-@]/.test(String(v)) ? "'" + v : v;
  return '﻿' + [cols.join(';'), ...db.fiches.filter(inPeriod).sort((a, b) => a.date.localeCompare(b.date)).map(f => cols.map(c => cell(safe(Array.isArray(f[c]) ? f[c].join(' | ') : f[c] ?? ''))).join(';'))].join('\n');
}
async function setPin() {
  const p = prompt('Nouveau code (6 caractères minimum). Il n\'est pas récupérable : sans lui, le carnet chiffré est perdu.');
  if (!p) return;
  if (p.length < 6) return alert('Code trop court.');
  salt = crypto.getRandomValues(new Uint8Array(16));
  key = await derive(p, salt);
  await save(); render();
}

document.addEventListener('click', async e => {
  const t = e.target.closest('button,nav button'); if (!t) return;
  if (t.dataset.tab) { tab = t.dataset.tab; render(); }
  else if (t.id === 'pp' || t.id === 'big') { $('#big').hidden = true; playVid(); }
  else if (t.id === 'prev') showSlide(vid.i - 1);
  else if (t.id === 'next') showSlide(vid.i + 1);
  else if (t.id === 'expose') { const f = { id: crypto.randomUUID(), date: nowLocal(), type: 'intervention', natures: [], materiaux: [], decon: [], symptomes: [], complete: false }; db.fiches.push(f); await save(); editor(f.id); }
  else if (t.id === 'add') editor();
  else if (t.dataset.edit) editor(t.dataset.edit);
  else if (t.id === 'csv') dl('carnet-feu.csv', csv(), 'text/csv');
  else if (t.id === 'pdf') print();
  else if (t.id === 'pin') setPin();
  else if (t.id === 'bak') dl('carnet-feu-' + new Date().toISOString().slice(0, 10) + '.carnetfeu', JSON.stringify(await seal()), 'application/json');
  else if (t.id === 'wipe' && confirm('Effacer définitivement toutes les fiches de cet appareil ?')) { localStorage.removeItem(KEY); location.reload(); }
});
document.addEventListener('change', async e => {
  if (e.target.id === 'per') { periode = e.target.value; render(); }
  if (e.target.id === 'rest' && e.target.files[0]) {
    try {
      const box = JSON.parse(await e.target.files[0].text());
      const pin = box.plain ? '' : prompt('Code de la sauvegarde :');
      const data = await unseal(box, pin);
      if (!Array.isArray(data.fiches) || !confirm(`Remplacer le carnet actuel par ${data.fiches.length} fiches ?`)) return;
      db = data; if (box.plain) key = null; await save(); render();
    } catch { alert('Sauvegarde illisible ou code incorrect.'); }
  }
});

// ---------- démarrage ----------
async function boot() {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  navigator.storage?.persist?.();
  const raw = localStorage.getItem(KEY);
  if (raw) {
    const box = JSON.parse(raw);
    while (true) {
      try { db = await unseal(box, box.plain ? '' : prompt('Code du carnet :') ?? ''); break; }
      catch { if (!confirm('Code incorrect. Réessayer ?')) { document.body.innerHTML = '<p>Carnet verrouillé. Recharge la page.</p>'; return; } }
    }
  }
  render();
}
boot();
