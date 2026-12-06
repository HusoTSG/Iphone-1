'use strict';
/* HusoFit : entraînement + suivi du poids et du tour de taille. Tout reste sur le téléphone. */

// ---------- Outils ----------
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
const pad = (n) => String(n).padStart(2, '0');
const dkey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (k, n) => { const d = parseKey(k); d.setDate(d.getDate() + n); return dkey(d); };
const daysBetween = (a, b) => Math.round((parseKey(b) - parseKey(a)) / 86400000);
const num = (v) => { const n = parseFloat(String(v ?? '').replace(',', '.').replace(/\s/g, '')); return Number.isFinite(n) ? n : NaN; };
const nf = (n, d = 0) => Number(n || 0).toLocaleString('fr-FR', { maximumFractionDigits: d });
const nf1 = (n) => Number(n || 0).toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const norm = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const e1rm = (kg, reps) => (kg > 0 && reps > 0 ? (reps === 1 ? kg : kg * (1 + reps / 30)) : 0);
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const fmtDay = (k, o = { weekday: 'long', day: 'numeric', month: 'long' }) => parseKey(k).toLocaleDateString('fr-FR', o);
const fmtShort = (k) => cap(fmtDay(k, { weekday: 'short', day: 'numeric', month: 'short' }));
const fmtClock = (sec) => { sec = Math.max(0, Math.floor(sec)); const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60; return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`; };
const fmtRest = (s) => (s >= 60 ? `${Math.floor(s / 60)} min${s % 60 ? ' ' + pad(s % 60) : ''}` : `${s} s`);
const fmtDur = (sec) => { const m = Math.round(sec / 60); return m >= 60 ? `${Math.floor(m / 60)} h ${pad(m % 60)}` : `${m} min`; };
const isoWeek = (k) => { const d = parseKey(k); d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7)); const w1 = new Date(d.getFullYear(), 0, 4); return 1 + Math.round(((d - w1) / 86400000 - 3 + ((w1.getDay() + 6) % 7)) / 7); };
const WD = ['', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

const ICON = {
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  chev: '<svg width="8" height="14" viewBox="0 0 8 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 1l6 6-6 6"/></svg>',
  down: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
  gear: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  plates: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M2 12h20"/><rect x="5" y="5" width="3" height="14" rx="1"/><rect x="16" y="5" width="3" height="14" rx="1"/><rect x="8.5" y="8" width="2" height="8" rx="1"/><rect x="13.5" y="8" width="2" height="8" rx="1"/></svg>',
  more: '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><circle cx="5.5" cy="12" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="18.5" cy="12" r="1.9"/></svg>',
  note: '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12.5c0 3.9-3.6 7-8 7-1.1 0-2.2-.2-3.1-.6L4.5 20l1.2-3.4C4.6 15.4 4 14 4 12.5c0-3.9 3.6-7 8-7s8 3.1 8 7z"/><path d="M8.5 11h7M8.5 14h4.5"/></svg>',
  stopwatch: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13.5" r="7.5"/><path d="M12 13.5V10M10 2.5h4M18.5 6.5l1.2-1.2"/></svg>',
  clock: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
  x: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  up: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15l6-6 6 6"/></svg>',
  play: '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor"><path d="M7 4.5v15l12.5-7.5z"/></svg>',
  list: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/></svg>',
  trophy: '<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor"><path d="M7 3h10v2h3v3a4 4 0 0 1-4 4h-.3A5 5 0 0 1 13 14.9V18h3v3H8v-3h3v-3.1A5 5 0 0 1 8.3 12H8a4 4 0 0 1-4-4V5h3zm0 4H6v1a2 2 0 0 0 1 1.7zm10 0v2.7A2 2 0 0 0 18 8V7z"/></svg>',
};

// ---------- Stockage (IndexedDB, repli sur localStorage) ----------
const Store = {
  db: null,
  open() {
    return new Promise((res) => {
      try {
        const r = indexedDB.open('husofit', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('kv');
        r.onsuccess = () => { this.db = r.result; res(); };
        r.onerror = () => res(); r.onblocked = () => res();
      } catch (e) { res(); }
    });
  },
  get(k) {
    if (!this.db) { try { const v = localStorage.getItem('hf:' + k); return Promise.resolve(v ? JSON.parse(v) : undefined); } catch (e) { return Promise.resolve(undefined); } }
    return new Promise((res) => { try { const q = this.db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result); q.onerror = () => res(undefined); } catch (e) { res(undefined); } });
  },
  set(k, v) {
    if (!this.db) { try { localStorage.setItem('hf:' + k, JSON.stringify(v)); } catch (e) { /* plein */ } return Promise.resolve(); }
    return new Promise((res) => { try { const tx = this.db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(v, k); tx.oncomplete = () => res(); tx.onerror = () => res(); } catch (e) { res(); } });
  },
};

// ---------- État ----------
function defaultState() {
  return { v: 2, exNotes: {}, settings: { rest: 90, theme: 'auto', bar: 20, iosTimer: false }, programs: [], activeProgramId: null, customExercises: [], sessions: [], live: null, checks: [], coachVersion: 0 };
}
let S = defaultState();
// Petite vibration au toucher. iPhone (iOS 18+) : on « touche » un interrupteur invisible, ce qui fait vibrer.
function haptic() {
  try {
    if (navigator.vibrate) { navigator.vibrate(12); return; }
    const l = document.createElement('label'); l.setAttribute('aria-hidden', 'true'); l.style.display = 'none';
    const i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', '');
    l.appendChild(i); document.head.appendChild(l); l.click(); document.head.removeChild(l);
  } catch (e) { /* pas de vibration possible */ }
}
// Petite fête : confettis discrets (record battu, semaine terminée)
function celebrate() {
  if (reduceMotion()) return;
  const box = document.createElement('div'); box.className = 'confetti'; box.setAttribute('aria-hidden', 'true');
  const cols = ['var(--blue)', 'var(--green)', 'var(--orange)', '#bf5af2', '#ffd60a', '#ff375f'];
  for (let k = 0; k < 34; k++) {
    const s = document.createElement('i');
    const a = (Math.random() * 1.4 - 0.7) * Math.PI / 2 - Math.PI / 2; const d = 140 + Math.random() * 200;
    s.style.setProperty('--x', `${Math.cos(a) * d}px`); s.style.setProperty('--y', `${Math.sin(a) * d}px`);
    s.style.setProperty('--r', `${Math.random() * 720 - 360}deg`); s.style.setProperty('--d', `${0.9 + Math.random() * 0.6}s`);
    s.style.background = cols[k % cols.length]; if (k % 3 === 0) s.style.borderRadius = '50%';
    box.appendChild(s);
  }
  document.body.appendChild(box); setTimeout(() => box.remove(), 1800);
}
// Version de l'appli : doit être la même que VERSION dans sw.js
const APP_VERSION = 'husofit-v163';
// Mise à jour automatique : si une nouvelle version est en ligne, l'appli se recharge toute seule (données gardées)
// Écran de mise à jour : le logo fait des demi-tours pendant le rechargement
function showUpdating() {
  if (document.getElementById('upd')) return;
  const d = document.createElement('div');
  d.id = 'upd';
  d.innerHTML = '<i class="logo-spin" aria-hidden="true"></i>Mise à jour<span>Tes données sont gardées</span>';
  document.body.appendChild(d);
}
function checkUpdate() {
  if (!/^https?:/.test(location.protocol)) return;
  fetch('sw.js?t=' + Date.now(), { cache: 'no-store' }).then((r) => (r.ok ? r.text() : '')).then((txt) => {
    const m = txt.match(/VERSION = '([^']+)'/);
    if (!m || m[1] === APP_VERSION) return;
    let tried = null; try { tried = sessionStorage.getItem('husofit-upd'); } catch (e) { /* rien */ }
    if (tried === m[1]) return; // déjà essayé : évite de recharger en boucle
    try { sessionStorage.setItem('husofit-upd', m[1]); } catch (e) { /* rien */ }
    try { navigator.serviceWorker && navigator.serviceWorker.getRegistration().then((g) => g && g.update()); } catch (e) { /* rien */ }
    showUpdating();
    Promise.resolve(save(true)).finally(() => setTimeout(() => location.reload(), 700));
  }).catch(() => {});
}
const ui = { tab: 'train', liveOpen: true, chart: 'kg', range: '3m' };

let saveTimer = null;
function save(now = false) { pushSync(); clearTimeout(saveTimer); if (now) return Store.set('state', S); saveTimer = setTimeout(() => Store.set('state', S), 250); return Promise.resolve(); }

// Passage de l'ancienne version (nutrition, habitudes…) à la version simplifiée
function migrate(old) {
  const s = defaultState();
  ['programs', 'activeProgramId', 'customExercises', 'sessions', 'live', 'checks', 'coachVersion', 'exNotes'].forEach((k) => { if (old[k] !== undefined && old[k] !== null) s[k] = old[k]; });
  s.live = old.live || null;
  s.settings = Object.assign(defaultState().settings, old.settings || {});
  if (old.v !== 2) {
    const byDate = {};
    (old.weights || []).forEach((w) => { byDate[w.date] = { ...(byDate[w.date] || {}), date: w.date, kg: w.kg }; });
    (old.measures || []).forEach((m) => { if (Number.isFinite(m.waist)) byDate[m.date] = { ...(byDate[m.date] || {}), date: m.date, waist: m.waist }; });
    s.checks = Object.values(byDate).map((c) => ({ id: uid(), ...c }));
    const used = new Set((s.sessions || []).map((x) => x.programId));
    s.programs = (s.programs || []).filter((p) => !(['ppl', 'fullbody'].includes(p.id) && !used.has(p.id)));
    if (!s.programs.find((p) => p.id === s.activeProgramId)) s.activeProgramId = s.programs[0] ? s.programs[0].id : null;
  }
  s.v = 2;
  return s;
}

const allExercises = () => EXERCISES.concat(S.customExercises);
const exById = (id) => allExercises().find((e) => e.id === id) || { id, name: 'Exercice supprimé', muscle: '', equip: '' };
const activeProgram = () => S.programs.find((p) => p.id === S.activeProgramId) || S.programs[0] || null;
const sessionsSorted = () => S.sessions.slice().sort((a, b) => b.startedAt - a.startedAt);
const checksSorted = () => S.checks.slice().sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));

function suggestKg(e, j) {
  if (e.bw) return '';
  if (e.fixed) return nf(e.kg, 2);
  if (j > 0 && e.sets[j - 1] && e.sets[j - 1].kg !== '') return e.sets[j - 1].kg;
  const prev = lastSetsFor(e.exId);
  if (prev && prev.length) { const p = prev[j] || prev[prev.length - 1]; if (p && Number.isFinite(p.kg)) return nf(p.kg, 2); }
  return e.kg ? nf(e.kg, 2) : '';
}
// B : la série tapée bat-elle la même série de la dernière fois ? (plus lourd, ou autant avec plus de reps)
function beatsLast(e, j) {
  const prev = lastSetsFor(e.exId), s = e.sets[j]; if (!prev || !prev.length || !s) return false;
  const p = prev[j] || prev[prev.length - 1], kg = num(s.kg), reps = num(s.reps);
  if (e.bw) return reps > (p.reps || 0);
  if (!(kg > 0)) return false;
  return kg > (p.kg || 0) + 0.01 || (kg >= (p.kg || 0) - 0.01 && reps > (p.reps || 0));
}
function lastSetsFor(exId) {
  for (const s of sessionsSorted()) { const e = s.exercises.find((x) => x.exId === exId); if (e && e.sets.length) return e.sets; }
  return null;
}
function exerciseHistory(exId) {
  return S.sessions.slice().sort((a, b) => a.startedAt - b.startedAt).flatMap((s) => {
    const e = s.exercises.find((x) => x.exId === exId);
    if (!e || !e.sets.length) return [];
    let best = 0; e.sets.forEach((st) => { best = Math.max(best, e1rm(st.kg, st.reps)); });
    return [{ date: s.date, startedAt: s.startedAt, sets: e.sets, best }];
  });
}
const sessionVolume = (s) => s.exercises.reduce((a, e) => a + e.sets.reduce((b, st) => b + (st.kg || 0) * (st.reps || 0), 0), 0);
const sessionSets = (s) => s.exercises.reduce((a, e) => a + e.sets.length, 0);
const todayWd = () => ((new Date().getDay() + 6) % 7) + 1;

// Jours du programme déjà faits cette semaine (lundi → dimanche), quel que soit le jour où la séance a été faite
// « Semaine » du programme = un cycle : il redémarre quand on refait un jour déjà fait, ou quand on refait le premier jour
// (Lundi), même si c'est fait en avance le dimanche. Sans séance depuis la fin du cycle, il repart aussi au lundi suivant.
function currentCycle(prog, withLive = true) {
  const planned = prog.days.filter((d) => d.weekday).sort((a, b) => a.weekday - b.weekday);
  const first = (planned[0] || prog.days[0] || {}).id;
  const ids = new Set(prog.days.map((d) => d.id));
  const ses = S.sessions.filter((s) => s.programId === prog.id && s.dayId && ids.has(s.dayId)).sort((a, b) => a.startedAt - b.startedAt);
  let cyc = null;
  for (const s of ses) {
    if (!cyc || cyc.days.has(s.dayId) || (s.dayId === first && cyc.days.size > 0)) cyc = { days: new Set(), start: s.date, firstDay: s.dayId };
    cyc.days.add(s.dayId);
  }
  // Séance en cours qui ouvre un nouveau cycle (ex. Upper lancé après une semaine complète) : le compteur repart à zéro dès le démarrage
  const L = withLive && S.live && S.live.programId === prog.id && ids.has(S.live.dayId) ? S.live : null;
  if (L && cyc && (cyc.days.has(L.dayId) || (L.dayId === first && cyc.days.size > 0))) return { days: new Set(), start: dkey() };
  if (!cyc) return { days: new Set(), start: null };
  // Lundi de rattachement : un Lundi fait le dimanche compte pour la semaine qui commence le lendemain
  const wd = ((parseKey(cyc.start).getDay() + 6) % 7) + 1;
  const monday = cyc.firstDay === first && wd === 7 ? addDays(cyc.start, 1) : addDays(cyc.start, -(wd - 1));
  if (dkey() >= addDays(monday, 7)) return { days: new Set(), start: null };
  return cyc;
}
function doneThisWeek(prog, withLive = true) { return currentCycle(prog, withLive).days; }
function nextWorkout() {
  const prog = activeProgram();
  if (!prog || !prog.days.length) return null;
  const planned = prog.days.filter((d) => d.weekday).sort((a, b) => a.weekday - b.weekday);
  if (planned.length) {
    // Suit l'ordre du programme : la prochaine est celle qui vient après la dernière faite cette semaine
    const done = doneThisWeek(prog);
    let lastIdx = -1;
    planned.forEach((d, k) => { if (done.has(d.id)) lastIdx = k; });
    const after = planned.slice(lastIdx + 1).find((d) => !done.has(d.id));
    const anyTodo = planned.find((d) => !done.has(d.id));
    return { prog, day: after || anyTodo || planned[0], inDays: 0 };
  }
  const last = sessionsSorted().find((s) => s.programId === prog.id);
  let idx = 0;
  if (last) { const i = prog.days.findIndex((d) => d.id === last.dayId); idx = i < 0 ? 0 : (i + 1) % prog.days.length; }
  return { prog, day: prog.days[idx], inDays: 0 };
}

// Programme envoyé par le coach (data.js) : ajouté ou mis à jour quand sa version change
function syncCoach() {
  if (typeof COACH_PROGRAM === 'undefined') return '';
  const C = COACH_PROGRAM;
  if ((S.coachVersion || 0) >= C.version) return '';
  const first = !S.coachVersion;
  const prog = { id: C.id, name: C.name, days: JSON.parse(JSON.stringify(C.days)), coach: true };
  const i = S.programs.findIndex((p) => p.id === C.id);
  if (i >= 0) S.programs[i] = prog; else S.programs.unshift(prog);
  (C.log || []).forEach((l) => {
    const id = `coach-${l.date}-${l.dayId}`;
    if (S.sessions.some((x) => x.id === id)) return;
    S.sessions.push({ id, date: l.date, startedAt: parseKey(l.date).getTime() + 18 * 3600000, duration: 0, name: l.name, programId: C.id, dayId: l.dayId, exercises: l.exercises.map((e) => ({ exId: e.exId, sets: e.sets.map(([kg, reps]) => ({ kg, reps })) })), prs: [], imported: true });
  });
  // Le leg extension du samedi (plus léger) a son propre historique, séparé de celui du mardi
  S.sessions.forEach((s) => { if (s.dayId === 'sat-leg') s.exercises.forEach((e) => { if (e.exId === 'leg-ext') e.exId = 'leg-ext-light'; }); });
  S.sessions.forEach((s) => { if (s.dayId === 'fri-pull') s.exercises.forEach((e) => { if (e.exId === 'side-plank') e.exId = 'side-plank-weighted'; }); });
  if (S.live && S.live.dayId === 'fri-pull') S.live.exercises.forEach((e) => { if (e.exId === 'side-plank') e.exId = 'side-plank-weighted'; });
  if (S.live && S.live.dayId === 'sat-leg') S.live.exercises.forEach((e) => { if (e.exId === 'leg-ext') { e.exId = 'leg-ext-light'; e.kg = 49.5; } });
  // Séance en cours : applique les nouveaux temps de repos et les exercices remplacés (sans toucher aux séries déjà faites)
  if (S.live && S.live.programId === C.id) {
    const dy = prog.days.find((x) => x.id === S.live.dayId);
    if (dy) S.live.exercises.forEach((e, i) => {
      let t = dy.exercises.find((x) => x.exId === e.exId);
      if (!t && !e.sets.some((s) => s.done) && dy.exercises[i] && !S.live.exercises.some((x) => x.exId === dy.exercises[i].exId)) { t = dy.exercises[i]; e.exId = t.exId; e.kg = t.kg || 0; e.note = t.note || ''; }
      if (t) { e.rest = t.rest; e.kg = t.kg || 0; e.bw = !!t.bw; e.perSide = !!t.perSide; if (e.bw) e.sets.forEach((s) => { if (!s.done) s.kg = ''; }); }
    });
  }
  if (first) S.activeProgramId = C.id;
  S.coachVersion = C.version;
  save();
  return first ? 'Programme du coach ajouté' : 'Programme du coach mis à jour';
}

// ---------- Résumé texte pour demander conseil à une IA ----------
function aiSummaryText() {
  const d = (k) => new Date(parseKey(k)).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const n1 = (v) => nf(v, 1), kgs = (v) => nf(v, 2);
  const L = [];
  L.push(`Résumé HusoFit du ${d(dkey())}`);
  L.push('');
  // Mesures
  const cs = checksSorted();
  L.push('MESURES (chaque semaine, le matin)');
  if (!cs.length) L.push('- Aucune mesure pour l’instant');
  cs.forEach((c) => L.push(`- ${d(c.date)} : ${Number.isFinite(c.kg) ? n1(c.kg) + ' kg' : '—'}${Number.isFinite(c.waist) ? ' · tour de taille ' + n1(c.waist) + ' cm' : ''}`));
  const W = cs.filter((c) => Number.isFinite(c.kg)), T = cs.filter((c) => Number.isFinite(c.waist));
  const ev = [];
  if (W.length > 1) { const x = W[W.length - 1].kg - W[0].kg; ev.push(`poids ${x > 0 ? '+' : x < 0 ? '−' : ''}${n1(Math.abs(x))} kg`); }
  if (T.length > 1) { const x = T[T.length - 1].waist - T[0].waist; ev.push(`taille ${x > 0 ? '+' : x < 0 ? '−' : ''}${n1(Math.abs(x))} cm`); }
  if (ev.length) L.push(`Évolution depuis le ${d(cs[0].date)} : ${ev.join(', ')}`);
  L.push('');
  // Programme
  const prog = activeProgram();
  if (prog) {
    L.push(`PROGRAMME ACTUEL (${prog.name}, ${prog.days.length} séances par semaine)`);
    prog.days.forEach((dy) => {
      L.push(`${dy.name} :`);
      dy.exercises.forEach((e) => L.push(`  - ${exById(e.exId).name} : ${e.sets} × ${e.reps}${e.hold ? ' s' : ''}${e.kg ? ' à ' + kgs(e.kg) + ' kg' : ''}, repos ${fmtRest(e.rest)}${e.note ? ' (' + e.note + ')' : ''}`));
    });
    L.push('');
  }
  // Séances récentes
  const ses = S.sessions.slice().sort((a, b) => (a.date < b.date ? 1 : -1));
  const since = new Date(parseKey(dkey()).getTime() - 56 * 86400000);
  const recent = ses.filter((s) => parseKey(s.date) >= since);
  L.push(`SÉANCES DES 8 DERNIÈRES SEMAINES (${recent.length})`);
  if (!recent.length) L.push('- Aucune');
  recent.forEach((s) => {
    L.push(`${d(s.date)} · ${sName(s.name)}${s.duration ? ' (' + fmtDur(s.duration) + ')' : ''}`);
    s.exercises.forEach((e) => L.push(`  - ${exById(e.exId).name} : ${e.sets.map((x) => `${kgs(x.kg)} kg × ${x.reps}`).join(', ')}`));
  });
  L.push('');
  // Progression
  const per = {};
  ses.slice().reverse().forEach((s) => s.exercises.forEach((e) => {
    const best = e.sets.reduce((a, x) => (x.kg > a.kg || (x.kg === a.kg && x.reps > a.reps) ? x : a), { kg: -1, reps: 0 });
    if (best.kg < 0) return;
    (per[e.exId] = per[e.exId] || []).push({ date: s.date, ...best });
  }));
  const ids = Object.keys(per);
  if (ids.length) {
    L.push('PROGRESSION (meilleure série : première fois → dernière fois)');
    ids.forEach((id) => { const a = per[id][0], b = per[id][per[id].length - 1]; L.push(`- ${exById(id).name} : ${kgs(a.kg)} kg × ${a.reps} (${d(a.date)}) → ${kgs(b.kg)} kg × ${b.reps} (${d(b.date)}), ${per[id].length} séance${per[id].length > 1 ? 's' : ''}`); });
  }
  const withNotes = Object.keys(S.exNotes || {}).filter((id) => (S.exNotes[id] || []).length);
  if (withNotes.length) {
    L.push(''); L.push('MES NOTES PAR EXERCICE');
    withNotes.forEach((id) => notesFor(id).forEach((n) => L.push(`- ${exById(id).name} (${new Date(n.at).toLocaleDateString('fr-FR')}) : ${n.text.replace(/\s+/g, ' ')}`)));
  }
  return L.join('\n');
}

// ---------- Petits composants ----------
function toast(msg, undo = null) {
  $$('.toast').forEach((t) => t.remove());
  const t = document.createElement('div');
  t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg;
  if (undo) {
    const b = document.createElement('button'); b.className = 'toast-undo'; b.textContent = 'Annuler';
    b.addEventListener('click', (e) => { e.stopPropagation(); t.remove(); undo(); });
    t.appendChild(b);
  }
  document.body.appendChild(t); setTimeout(() => t.remove(), undo ? 4500 : 2200);
}

// ---------- Glisser vers la gauche pour supprimer (comme sur iPhone) ----------
const SWIPE_W = 88;
const TRASH = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>';
const swipeRow = (kind, id, cellHtml) => `<div class="swipe" data-kind="${kind}" data-id="${id}"><button class="swipe-act" data-a="swipeDel" aria-label="Supprimer"><span class="in">${TRASH}<span>Supprimer</span></span></button>${cellHtml}</div>`;
let sw = null, blockClickUntil = 0;
function closeSwipes(except) {
  $$('.swipe.open').forEach((x) => { if (x !== except) { x.classList.remove('open'); x.querySelector('.swipe-fg').style.transform = ''; setTimeout(() => { if (!x.classList.contains('open')) x.classList.remove('reveal'); }, 300); } });
}
function swipeDelete(row) {
  const kind = row.dataset.kind, id = row.dataset.id; haptic();
  row.style.maxHeight = row.offsetHeight + 'px';
  row.classList.add('removing');
  requestAnimationFrame(() => { row.style.maxHeight = '0px'; });
  setTimeout(() => {
    if (kind === 'session') {
      const i = S.sessions.findIndex((x) => x.id === id); if (i < 0) return;
      const [item] = S.sessions.splice(i, 1); save(); render();
      toast('Séance supprimée', () => { S.sessions.push(item); save(); render(); });
    } else if (kind === 'check') {
      const i = S.checks.findIndex((x) => x.id === id); if (i < 0) return;
      const [item] = S.checks.splice(i, 1); save(); render();
      toast('Mesure supprimée', () => { S.checks.push(item); save(); render(); });
    }
  }, 220);
}
document.addEventListener('pointerdown', (e) => {
  const fg = e.target.closest('.swipe-fg');
  if (!fg) { if (!e.target.closest('.swipe-act')) closeSwipes(); return; }
  const row = fg.parentElement;
  sw = { row, fg, x0: e.clientX, y0: e.clientY, base: row.classList.contains('open') ? -SWIPE_W : 0, x: 0, moving: false, w: row.offsetWidth };
});
document.addEventListener('pointermove', (e) => {
  if (!sw) return;
  const dx = e.clientX - sw.x0, dy = e.clientY - sw.y0;
  if (!sw.moving) {
    if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) { sw.moving = true; closeSwipes(sw.row); sw.row.classList.add('reveal'); sw.fg.style.transition = 'none'; }
    else if (Math.abs(dy) > 8) { sw = null; return; } else return;
  }
  sw.x = Math.min(0, sw.base + dx);
  sw.fg.style.transform = `translateX(${sw.x}px)`;
  sw.row.classList.toggle('full', sw.x < -sw.w * 0.55);
});
document.addEventListener('pointerup', () => {
  if (!sw) return;
  const s0 = sw; sw = null;
  if (!s0.moving) { if (s0.row.classList.contains('open')) { blockClickUntil = Date.now() + 400; closeSwipes(); } return; }
  blockClickUntil = Date.now() + 400;
  s0.fg.style.transition = '';
  if (s0.x < -s0.w * 0.55) { s0.fg.style.transform = 'translateX(-100%)'; swipeDelete(s0.row); return; }
  s0.row.classList.remove('full');
  if (s0.x < -40) { s0.row.classList.add('open'); s0.fg.style.transform = `translateX(-${SWIPE_W}px)`; }
  else { s0.row.classList.remove('open'); s0.fg.style.transform = ''; setTimeout(() => { if (!s0.row.classList.contains('open')) s0.row.classList.remove('reveal'); }, 300); }
});
document.addEventListener('pointercancel', () => {
  if (sw && sw.moving) { sw.fg.style.transition = ''; sw.fg.style.transform = sw.row.classList.contains('open') ? `translateX(-${SWIPE_W}px)` : ''; sw.row.classList.remove('full'); }
  sw = null;
});
document.addEventListener('click', (e) => { if (Date.now() < blockClickUntil && e.target.closest('.swipe-fg')) { e.stopPropagation(); e.preventDefault(); } }, true);

function niceStep(range, n) { const raw = range / n, mag = Math.pow(10, Math.floor(Math.log10(raw))); const r = raw / mag; return (r <= 1 ? 1 : r <= 2 ? 2 : r <= 2.5 ? 2.5 : r <= 5 ? 5 : 10) * mag; }
function lineChart(pts, unit = '') {
  if (pts.length < 2) return '<div class="empty">La courbe apparaîtra dès ta deuxième mesure.</div>';
  const W = 340, H = 180, L = 36, R = 14, T = 14, B = 24;
  const x0 = Math.min(...pts.map((p) => p.x)); let x1 = Math.max(...pts.map((p) => p.x)); if (x1 === x0) x1 = x0 + 1;
  let y0 = Math.min(...pts.map((p) => p.y)), y1 = Math.max(...pts.map((p) => p.y)); if (y1 - y0 < 1e-9) { y0 -= 1; y1 += 1; }
  const step = niceStep(y1 - y0, 3); y0 = Math.floor(y0 / step) * step; y1 = Math.ceil(y1 / step) * step;
  const sx = (x) => L + ((x - x0) / (x1 - x0)) * (W - L - R), sy = (y) => T + (1 - (y - y0) / (y1 - y0)) * (H - T - B);
  const dec = step < 1 ? 1 : 0;
  let g = '';
  for (let v = y0; v <= y1 + step / 2; v += step) g += `<line class="grid" x1="${L}" x2="${W - R}" y1="${sy(v).toFixed(1)}" y2="${sy(v).toFixed(1)}"/><text class="axis" x="${L - 6}" y="${(sy(v) + 3.5).toFixed(1)}" text-anchor="end">${nf(v, dec)}</text>`;
  const dl = (ms) => new Date(ms).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  g += `<text class="axis" x="${L}" y="${H - 6}">${dl(x0)}</text><text class="axis" x="${W - R}" y="${H - 6}" text-anchor="end">${dl(x1)}</text>`;
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join('');
  const area = `${line}L${sx(pts[pts.length - 1].x).toFixed(1)},${sy(y0).toFixed(1)}L${sx(pts[0].x).toFixed(1)},${sy(y0).toFixed(1)}Z`;
  const dots = pts.length <= 40 ? pts.slice(0, -1).map((p) => `<circle class="pt" cx="${sx(p.x).toFixed(1)}" cy="${sy(p.y).toFixed(1)}" r="3"/>`).join('') : '';
  const lp = pts[pts.length - 1];
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Évolution, dernière valeur ${nf(lp.y, 1)} ${unit}">${g}<path class="ar" d="${area}"/><path class="ln" d="${line}"/>${dots}<circle class="end" cx="${sx(lp.x).toFixed(1)}" cy="${sy(lp.y).toFixed(1)}" r="5"/></svg>`;
}
// ---------- Courbe façon app Santé ----------
const RANGES = [['1m', '1M', 30], ['3m', '3M', 91], ['6m', '6M', 182], ['1y', '1A', 365]];
// Courbe lissée sans dépasser les points (interpolation monotone)
function smoothPath(P) {
  if (P.length < 3) return P.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('');
  const n = P.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0] || 1));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
    if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
  }
  let out = `M${P[0][0].toFixed(1)},${P[0][1].toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const h = (P[i + 1][0] - P[i][0]) / 3;
    out += `C${(P[i][0] + h).toFixed(1)},${(P[i][1] + m[i] * h).toFixed(1)} ${(P[i + 1][0] - h).toFixed(1)},${(P[i + 1][1] - m[i + 1] * h).toFixed(1)} ${P[i + 1][0].toFixed(1)},${P[i + 1][1].toFixed(1)}`;
  }
  return out;
}
const fmtLong = (ms) => new Date(ms).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
function healthChart(all, unit, rangeKey) {
  const days = (RANGES.find((r) => r[0] === rangeKey) || RANGES[1])[2];
  const now = parseKey(dkey()).getTime(), DAY = 86400000;
  const x1 = now + DAY * 0.5, x0 = now - days * DAY;
  const pts = all.filter((p) => p.x >= x0 - DAY / 2);
  const dec = 1;
  const segment = `<div class="segment rng" role="tablist" aria-label="Période">${RANGES.map(([k, n]) => `<button class="${k === rangeKey ? 'on' : ''}" data-a="range" data-v="${k}" role="tab" aria-selected="${k === rangeKey}">${n}</button>`).join('')}</div>`;
  if (!all.length) return `${segment}<div class="empty">Ajoute ta première mesure pour voir la courbe.</div>`;
  // En haut : la variation sur la période (la dernière valeur est déjà dans la carte au-dessus)
  const fmtD = (ms, y) => new Date(ms).toLocaleDateString('fr-FR', y ? { day: 'numeric', month: 'short', year: 'numeric' } : { day: 'numeric', month: 'short' });
  const ch = pts.length > 1 ? pts[pts.length - 1].y - pts[0].y : null;
  const head = ch !== null
    ? { k: 'Variation', v: `${ch > 0 ? '+' : ch < 0 ? '−' : ''}${nf(Math.abs(ch), dec)}`, d: `${fmtD(pts[0].x)} – ${fmtD(pts[pts.length - 1].x, true)}` }
    : pts.length ? { k: 'Mesure', v: nf(pts[0].y, dec), d: fmtLong(pts[0].x) } : { k: 'Aucune mesure', v: '—', d: 'sur cette période' };
  const change = '';
  const W = 340, H = 200, L = 6, R = 40, T = 12, B = 26;
  let y0 = Math.min(...pts.map((p) => p.y)), y1 = Math.max(...pts.map((p) => p.y));
  if (!pts.length) { y0 = 0; y1 = 1; }
  if (y1 - y0 < 1) { const c = (y0 + y1) / 2; y0 = c - 1; y1 = c + 1; }
  const step = niceStep(y1 - y0, 3); y0 = Math.floor(y0 / step) * step; y1 = Math.ceil(y1 / step) * step;
  const sx = (x) => L + ((x - x0) / (x1 - x0)) * (W - L - R), sy = (y) => T + (1 - (y - y0) / (y1 - y0)) * (H - T - B);
  let g = '';
  for (let v = y0; v <= y1 + step / 2; v += step) g += `<line class="grid" x1="${L}" x2="${W - R}" y1="${sy(v).toFixed(1)}" y2="${sy(v).toFixed(1)}"/><text class="axis" x="${W - R + 6}" y="${(sy(v) + 3.5).toFixed(1)}">${nf(v, step < 1 ? 1 : 0)}</text>`;
  // Repères de dates : semaines pour 1M, débuts de mois sinon
  const ticks = [];
  if (days <= 31) { for (let t = now; t >= x0; t -= 7 * DAY) ticks.push([t, new Date(t).toLocaleDateString('fr-FR', { day: 'numeric' })]); }
  else {
    const d = new Date(x0); d.setDate(1); d.setMonth(d.getMonth() + 1);
    const every = days > 200 ? 2 : 1;
    for (let i = 0; d.getTime() <= x1; i++, d.setMonth(d.getMonth() + 1)) if (i % every === 0) ticks.push([d.getTime(), d.toLocaleDateString('fr-FR', { month: 'short' }).replace('.', '')]);
  }
  ticks.forEach(([t, s]) => { const x = sx(t).toFixed(1); g += `<line class="vgrid" x1="${x}" x2="${x}" y1="${T}" y2="${H - B}"/><text class="axis" x="${x}" y="${H - 8}" text-anchor="middle">${s}</text>`; });
  const P = pts.map((p) => [sx(p.x), sy(p.y)]);
  let plot = '';
  if (P.length) {
    const line = smoothPath(P);
    const area = `${line}L${P[P.length - 1][0].toFixed(1)},${H - B}L${P[0][0].toFixed(1)},${H - B}Z`;
    plot = `<path class="ar" d="${area}" fill="url(#hgrad)"/><path class="ln" d="${line}"/>${P.length <= 26 ? P.map(([x, y]) => `<circle class="pt" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.5"/>`).join('') : ''}`;
  }
  const data = JSON.stringify(pts.map((p) => [Math.round(sx(p.x) * 10) / 10, Math.round(sy(p.y) * 10) / 10, p.y, p.x]));
  return `${segment}
    <div class="hc-head" data-k="${esc(head.k)}" data-v="${esc(head.v)}" data-d="${esc(head.d)}"><div class="hc-k">${head.k}</div><div class="hc-v"><span>${head.v}</span><small>${unit}</small></div><div class="hc-d">${head.d}</div></div>
    <div class="hc-wrap" data-pts='${data}' data-unit="${unit}" data-w="${W}" data-h="${H}" data-b="${B}" data-t="${T}">
      <svg class="chart hc" viewBox="0 0 ${W} ${H}" role="img" aria-label="Courbe ${unit === 'kg' ? 'du poids' : 'du tour de taille'}, dernière valeur ${head.v} ${unit}">
        <defs><linearGradient id="hgrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--blue);stop-opacity:0.3"/><stop offset="1" style="stop-color:var(--blue);stop-opacity:0"/></linearGradient></defs>
        ${g}${plot}<line class="scrub" x1="0" x2="0" y1="${T}" y2="${H - B}" visibility="hidden"/><circle class="scrub-dot" r="6" visibility="hidden"/></svg></div>
    ${change ? `<div class="hc-foot">${change}</div>` : ''}${pts.length === 1 ? '<div class="hc-foot">La courbe se dessine dès la deuxième mesure.</div>' : ''}`;
}
// Glisser le doigt sur la courbe : la valeur et la date s'affichent en haut, comme dans Santé
function hcScrub(wrap, clientX) {
  const pts = JSON.parse(wrap.dataset.pts || '[]'); if (!pts.length) return;
  const svg = wrap.querySelector('svg'), r = svg.getBoundingClientRect();
  const x = ((clientX - r.left) / r.width) * Number(wrap.dataset.w);
  let best = pts[0]; for (const p of pts) if (Math.abs(p[0] - x) < Math.abs(best[0] - x)) best = p;
  const ln = svg.querySelector('.scrub'), dot = svg.querySelector('.scrub-dot');
  ln.setAttribute('x1', best[0]); ln.setAttribute('x2', best[0]); ln.setAttribute('visibility', 'visible');
  dot.setAttribute('cx', best[0]); dot.setAttribute('cy', best[1]); dot.setAttribute('visibility', 'visible');
  const head = wrap.parentElement.querySelector('.hc-head');
  head.classList.add('scrubbing');
  head.querySelector('.hc-k').textContent = 'Mesure';
  head.querySelector('.hc-v span').textContent = nf(best[2], 1);
  head.querySelector('.hc-d').textContent = fmtLong(best[3]);
}
function hcEnd(wrap) {
  const svg = wrap.querySelector('svg');
  svg.querySelector('.scrub').setAttribute('visibility', 'hidden'); svg.querySelector('.scrub-dot').setAttribute('visibility', 'hidden');
  const head = wrap.parentElement.querySelector('.hc-head'); head.classList.remove('scrubbing');
  head.querySelector('.hc-k').textContent = head.dataset.k; head.querySelector('.hc-v span').textContent = head.dataset.v; head.querySelector('.hc-d').textContent = head.dataset.d;
}
let hcActive = null;
document.addEventListener('pointerdown', (e) => { const w = e.target.closest('.hc-wrap'); if (!w) return; hcActive = w; hcScrub(w, e.clientX); });
document.addEventListener('pointermove', (e) => { const w = e.target.closest('.hc-wrap'); if (hcActive) hcScrub(hcActive, e.clientX); else if (w && e.pointerType === 'mouse') hcScrub(w, e.clientX); });
document.addEventListener('pointerup', () => { if (hcActive) { hcEnd(hcActive); hcActive = null; } });
document.addEventListener('pointercancel', () => { if (hcActive) { hcEnd(hcActive); hcActive = null; } });
document.addEventListener('pointerout', (e) => { const w = e.target.closest && e.target.closest('.hc-wrap'); if (w && e.pointerType === 'mouse' && !w.contains(e.relatedTarget)) hcEnd(w); });

function delta(v, unit) {
  if (!Number.isFinite(v)) return '';
  const cls = Math.abs(v) < 0.05 ? 'flat' : v < 0 ? 'down' : 'up';
  return `<span class="delta ${cls}">${v > 0.04 ? '▲ +' : v < -0.04 ? '▼ −' : '= '}${nf(Math.abs(v), 1)} ${unit}</span>`;
}
const cell = ({ a = '', data = '', badge = '', t, s = '', v = '', chev = true, cls = '' }) => `<button class="cell ${cls}" ${a ? `data-a="${a}"` : ''} ${data}>${badge}<span class="main"><span class="t" style="display:block">${t}</span>${s ? `<span class="s" style="display:block">${s}</span>` : ''}</span>${v ? `<span class="v">${v}</span>` : ''}${chev ? `<span class="chev">${ICON.chev}</span>` : ''}</button>`;
const exLine = (e) => `${e.sets} × ${esc(e.reps)}${e.kg ? ` · ${nf(e.kg, 2)} kg` : ''}`;

// ---------- Fenêtres modales ----------
const sheets = [];
const topSheet = () => sheets[sheets.length - 1];
function openSheet(ctrl) {
  const w = document.createElement('div'); w.className = 'sheet-wrap';
  w.addEventListener('click', (e) => { if (e.target === w) closeSheet(); });
  ctrl.el = w; sheets.push(ctrl); $('#sheets').appendChild(w); paintSheet(ctrl); return ctrl;
}
function paintSheet(ctrl = topSheet()) {
  if (!ctrl) return;
  const sc = ctrl.el.querySelector('.sheet') ? ctrl.el.querySelector('.sheet').scrollTop : 0;
  ctrl.el.innerHTML = `<div class="sheet${ctrl.painted ? ' noanim' : ''}" role="dialog" aria-modal="true"><div class="grab"></div>${ctrl.render()}</div>`;
  ctrl.painted = true;
  ctrl.el.querySelector('.sheet').scrollTop = sc;
  if (ctrl.after) ctrl.after(ctrl.el);
}
function closeSheet(instant = false) {
  const c = sheets.pop(); if (!c) return;
  if (reduceMotion() || instant === true) c.el.remove();
  else { c.el.classList.add('closing'); c.el.style.pointerEvents = 'none'; setTimeout(() => c.el.remove(), 260); }
  if (c.onClose) c.onClose();
}
function closeAllSheets() { while (sheets.length) closeSheet(); }
const sheetHead = (title, right = '') => `<div class="sheet-head"><button class="link l" data-a="closeSheet">Fermer</button><div class="title">${title}</div><div class="r">${right}</div></div>`;
function confirmSheet({ title, text = '', ok = 'Supprimer', onOk }) {
  openSheet({ onOk, render: () => `${sheetHead('')}<div style="text-align:center" class="stack"><h2>${title}</h2>${text ? `<p class="muted small" style="margin:0">${text}</p>` : ''}</div><div class="stack"><button class="btn red block" data-a="confirmOk">${ok}</button><button class="btn block" data-a="closeSheet">Annuler</button></div>` });
}

// ---------- Vue Entraînement ----------
const DAY_ICONS = {
  upper: { c: 'linear-gradient(145deg,#4c9dff,#3a5bd9)', svg: '<path d="M6.5 19c-.8-3.6.4-7.4 3-9.8l2.4-2.4 2.6.9-.8 2.8-2.2.4-.9 2.6c2.2-1 5.2-.6 6.6 1.6 1.6 2.6-.4 5.4-3.6 5.4H8.4c-.9 0-1.7-.6-1.9-1.5z" fill="#fff"/>' },
  lower: { c: 'linear-gradient(145deg,#34d27b,#139e5a)', svg: '<path d="M9.5 3.5v7.5l-1.6 9h2.8l1.3-7.5M14.5 3.5v7.5l1.6 9h-2.8" fill="none" stroke="#fff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>' },
  push: { c: 'linear-gradient(145deg,#ffa62b,#f56a00)', svg: '<path d="M3.5 6.5h17M6 4v5M18 4v5" stroke="#fff" stroke-width="2.3" stroke-linecap="round"/><path d="M12 20v-9M8.5 14.5 12 11l3.5 3.5" fill="none" stroke="#fff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>' },
  pull: { c: 'linear-gradient(145deg,#c86bf5,#8a3fe0)', svg: '<path d="M3.5 4.5h17" stroke="#fff" stroke-width="2.3" stroke-linecap="round"/><path d="M7.5 4.5 10 10h4l2.5-5.5" fill="none" stroke="#fff" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="12" cy="13.2" r="2" fill="#fff"/><path d="M12 15.5v4.5" stroke="#fff" stroke-width="2.3" stroke-linecap="round"/>' },
  leg: { c: 'linear-gradient(145deg,#4fd1e8,#0f8fd6)', svg: '<path d="M9.5 3.5v7.5l-1.6 9h2.8l1.3-7.5M14.5 3.5v7.5l1.6 9h-2.8" fill="none" stroke="#fff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>' },
  other: { c: 'linear-gradient(145deg,#9a9aa1,#6c6c72)', svg: '<path d="M6.5 7v10M3.5 9.5v5M17.5 7v10M20.5 9.5v5M6.5 12h11" stroke="#fff" stroke-width="2.3" stroke-linecap="round"/>' },
};
function dayKind(name) {
  const n = norm(name);
  if (/upper|haut/.test(n)) return 'upper';
  if (/lower|bas/.test(n)) return 'lower';
  if (/push|pousse/.test(n)) return 'push';
  if (/pull|tir/.test(n)) return 'pull';
  if (/leg|jambe/.test(n)) return 'leg';
  return 'other';
}
const DAY_LETTER = ['', 'L', 'M', 'M', 'J', 'V', 'S', 'D'];
// Icônes au trait, blanches, façon iOS (type de séance et groupe musculaire)
const LINE = {
  dumbbell: '<path d="M6.5 7.5v9M17.5 7.5v9M3.8 10v4M20.2 10v4M6.5 12h11"/>',
  leg: '<path d="M8.5 3.5h5.5l-1.2 7.2 1.9 6.6v2.2h3.8"/><path d="M8.5 3.5l1.6 7.4-1.4 9.1"/>',
  push: '<path d="M4 5.5h16M7 3.5v4M17 3.5v4"/><path d="M12 20.5v-10M8.5 14 12 10.5l3.5 3.5"/>',
  pull: '<path d="M4 4h16"/><path d="M12 7.5v12M8.5 16 12 19.5l3.5-3.5"/>',
  press: '<path d="M4 4.5h16M7 2.5v4M17 2.5v4"/><path d="M8 20.5v-6l2-3.5M16 20.5v-6l-2-3.5"/><circle cx="12" cy="9" r="1.6"/>',
  arm: '<path d="M5 19.5c-.6-3.4.6-7 3.2-9.3l2.3-2.2 2.4.8-.7 2.6-2 .4-.9 2.5c2-.9 4.8-.6 6.1 1.5 1.5 2.4-.4 5-3.3 5H6.8c-.9 0-1.6-.6-1.8-1.3z"/>',
  abs: '<rect x="6.5" y="3.5" width="11" height="17" rx="4"/><path d="M12 3.5v17M6.8 9h10.4M6.8 14.5h10.4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  xmark: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  heart: '<path d="M12 20s-7.5-4.6-7.5-10.1A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z"/>',
};
const lineIcon = (k, size = 24) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${LINE[k] || LINE.dumbbell}</svg>`;
const KIND_LINE = { upper: 'dumbbell', lower: 'leg', leg: 'leg', push: 'push', pull: 'pull', other: 'dumbbell' };
const MUSCLE_LINE = { Pectoraux: 'push', Dos: 'pull', 'Épaules': 'press', Biceps: 'arm', Triceps: 'arm', Quadriceps: 'leg', Ischios: 'leg', Fessiers: 'leg', Mollets: 'leg', Abdos: 'abs', Cardio: 'heart' };
// Nom de séance sans le jour prévu du programme : « Lundi · Upper » -> « Upper »
const sName = (n) => { const p = String(n || '').split(/\s·\s/); return p.length > 1 ? p.slice(1).join(' · ') : String(n || ''); };
const dayIcon = (d) => `<span class="line-ic">${lineIcon(KIND_LINE[dayKind(d.name)], 26)}</span>`;
const exIcon = (ex) => `<span class="ex-ic">${lineIcon(MUSCLE_LINE[ex.muscle] || 'dumbbell', 20)}</span>`;
const WD_FULL = ['', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
const dayLabel = (d) => {
  const parts = d.name.split(/\s·\s/);
  const title = parts.length > 1 ? parts.slice(1).join(' · ') : d.name;
  const abs = (d.exercises || []).some(isAbs) ? `<span class="abs-badge" title="Avec abdos" aria-label="avec abdos">${lineIcon('abs', 15)}</span>` : '';
  return `<span class="dn">${esc(title)}${abs}</span>`; // plus de jour affiché : seul le nom, centré
};

const views = {};
views.train = () => {
  const k = dkey(), prog = activeProgram(), nx = nextWorkout();
  const live = S.live ? `<div class="card" id="liveBanner"><div class="row"><div class="grow"><div class="overline">Séance en cours</div><h2>${esc(sName(S.live.name))}</h2></div><span class="clock" style="font-size:17px">${fmtClock((Date.now() - S.live.startedAt) / 1000)}</span></div><div class="banner-btns"><button class="btn filled" data-a="liveOpen">Reprendre</button><button class="btn red" data-a="liveCancel">Abandonner</button></div></div>` : '';
  const doneSet = prog ? doneThisWeek(prog) : new Set();
  const days = prog ? prog.days.map((d) => {
    const isNext = nx && !S.live && nx.day.id === d.id, isDone = doneSet.has(d.id);
    const v = isNext ? `<span class="next-pill">Prochain</span>` : isDone ? `<span class="done-dot" aria-label="Fait"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>` : '';
    if (S.live && S.live.programId === prog.id && S.live.dayId === d.id) {
      // séance en cours : affichée dans sa carte (en plus de la pilule en haut), un appui la rouvre
      return cell({ a: 'liveOpen', cls: 'day-row lvc', data: `data-d="${d.id}"`, t: `<i class="lv-fill"></i><span class="lv-top">${dayLabel(d)}<span class="lv-clk"></span></span>` });
    }
    const row = cell({ a: 'dayOpen', cls: `day-row${isNext ? ' next' : isDone ? ' done' : ''}${isDone && ui.jdPre === d.id ? ' jd-pre' : ''}`, data: `data-d="${d.id}" aria-expanded="${ui.dayOpenId === d.id}"`, t: dayLabel(d), v });
    const exs = groupAbs(d.exercises || [], (e) => `<button class="dx-row" data-a="exNotes" data-x="${e.exId}">${exIcon(exById(e.exId))}<span class="dx-n">${esc(exById(e.exId).name)}</span>${notesFor(e.exId).length ? `<span class="dx-note">${ICON.note}<b>${notesFor(e.exId).length}</b></span>` : ''}</button>`) || '<div class="empty">Aucun exercice.</div>';
    return `<div class="day-acc${ui.dayOpenId === d.id ? ' open' : ''}" data-acc="${d.id}">${row}<div class="day-exp"><div class="day-exp-in"><div class="dx-list">${exs}</div>
      <div class="dx-btns"><button class="btn tinted" data-a="dayEditId" data-d="${d.id}">Modifier</button><button class="btn filled" data-a="startWorkout" data-p="${prog.id}" data-d="${d.id}">${ICON.play} Commencer</button></div></div></div></div>`;
  }).join('') : '';
  // semaine : petite pastille à anneau à côté du titre (l'anneau avance en douceur quand une séance s'ajoute)
  let wk = '';
  if (prog && prog.days.length && !S.live) { // pendant une séance, la place est prise par le chrono
    const n = doneSet.size, t = prog.days.length, f = Math.min(1, n / t);
    // derrière le résumé de fin de séance : on garde l'ancien anneau, il avancera à la fermeture du résumé
    const hold = ui.jdPre && ui.wkF != null, shown = hold ? ui.wkF : f, f0 = !hold && ui.wkF != null && ui.wkF !== f && !reduceMotion() ? ui.wkF : shown;
    if (!hold) ui.wkF = f;
    wk = `<span class="wk-chip${shown <= 0 ? ' zero' : ''}${f >= 1 && !hold ? ' full' : ''}${f0 !== shown ? ' grow' : ''}" role="img" aria-label="${n} séances sur ${t} cette semaine" data-f="${f}" data-n="${n}" style="--f0:${(f0 * 100).toFixed(1)};--f:${(shown * 100).toFixed(1)}"><svg viewBox="0 0 20 20" aria-hidden="true"><circle class="bg" cx="10" cy="10" r="8" pathLength="100"/><circle class="fg" cx="10" cy="10" r="8" pathLength="100"/></svg><b><span class="wn">${hold ? Math.round(ui.wkF * t) : n}</span><i class="wk-sep"></i>${t}</b></span>`;
  }
  return `<header class="large train-h"><h1>Entraînement</h1><div class="row" style="gap:10px">${wk}${headLive()}<button class="icon-btn" data-a="settings" aria-label="Réglages">${ICON.gear}</button></div></header>
    ${prog ? `<div class="section prog-sec"><div class="day-pills fill">${days}</div></div>` : '<div class="card"><h2>Aucun programme</h2><p class="muted small" style="margin:0">Touche ••• en haut pour créer un programme ou lancer une séance libre.</p></div>'}`;
};

// ---------- Vue Historique ----------
// Pastille colorée par type de séance (2 lettres), même couleur pour un même nom
const SESS_COL = ['#417cda', '#30d158', '#ff9f0a', '#bf5af2', '#ff375f', '#64d2ff'];
function sessPill(s) {
  const n = sName(s.name), h = [...n.toLowerCase()].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7), c = SESS_COL[h % SESS_COL.length];
  return `<span class="sess-pill" style="--c:${c}" aria-hidden="true">${esc(n.replace(/[^A-Za-zÀ-ÿ]/g, '').slice(0, 2) || '•')}</span>`;
}
views.history = () => {
  const ss = sessionsSorted();
  const maxVol = Math.max(1, ...ss.map((s) => sessionVolume(s)));
  const month = dkey().slice(0, 7);
  const ms = ss.filter((s) => s.date.startsWith(month));
  let list = '', cur = '';
  ss.forEach((s) => {
    const m = cap(parseKey(s.date).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }));
    if (m !== cur) { if (cur) list += '</div></div>'; cur = m; list += `<div class="section"><div class="section-h">${m}</div><div class="group">`; }
    list += swipeRow('session', s.id, cell({ a: 'sessionOpen', cls: 'swipe-fg', data: `data-id="${s.id}"`, badge: sessPill(s), t: esc(sName(s.name)), s: `${fmtShort(s.date)}${s.duration ? ' · ' + fmtDur(s.duration) : ''} · ${nf(sessionVolume(s) / 1000, 1)} t`, v: `${s.prs && s.prs.length ? `<span class="pill pr">${s.prs.length} record${s.prs.length > 1 ? 's' : ''}</span>` : ''}<span class="vol-bar" aria-hidden="true"><b style="width:${Math.round((100 * sessionVolume(s)) / maxVol)}%"></b></span>` }));
  });
  if (cur) list += '</div></div>';
  if (ss.length) list += '<div class="section-f">Glisse une séance vers la gauche pour la supprimer.</div>';
  return `<header class="large train-h"><h1>Historique</h1>${headLive()}</header>
    ${calendarCard(ss)}
    ${list || '<div class="card"><div class="empty">Tes séances terminées apparaîtront ici.</div></div>'}`;
};

// Calendrier du mois : un rond de couleur sur chaque jour d'entraînement (comme l'app Forme)
function calendarCard(ss) {
  const nowM = dkey().slice(0, 7);
  const m = ui.calMonth || nowM;
  const [y, mo] = m.split('-').map(Number);
  const first = new Date(y, mo - 1, 1), days = new Date(y, mo, 0).getDate();
  const lead = (first.getDay() + 6) % 7;
  const byDay = {};
  ss.forEach((s) => { if (s.date.startsWith(m)) (byDay[s.date] = byDay[s.date] || []).push(s); });
  const ms = ss.filter((s) => s.date.startsWith(m));
  const vol = ms.reduce((a, s) => a + sessionVolume(s), 0);
  const today = dkey();
  let cells = ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d) => `<span class="cal-wd">${d}</span>`).join('');
  for (let k = 0; k < lead; k++) cells += '<span></span>';
  for (let d = 1; d <= days; d++) {
    const k = `${m}-${String(d).padStart(2, '0')}`, list = byDay[k];
    const cls = `cal-d${list ? ' on' : ''}${k === today ? ' today' : ''}${k > today ? ' future' : ''}`;
    cells += list ? `<button class="${cls}" data-a="sessionOpen" data-id="${list[list.length - 1].id}" aria-label="${d}, ${esc(list.map((s) => sName(s.name)).join(', '))}">${d}</button>` : `<span class="${cls}">${d}</span>`;
  }
  const title = cap(first.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }));
  const chevL = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>';
  const chevR = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>';
  return `<div class="card cal">
    <div class="cal-h"><button class="cal-nav" data-a="calNav" data-v="-1" aria-label="Mois précédent">${chevL}</button><div class="cal-t">${title}</div><button class="cal-nav" data-a="calNav" data-v="1" aria-label="Mois suivant" ${m >= nowM ? 'disabled' : ''}>${chevR}</button></div>
    <div class="cal-g">${cells}</div>
    <div class="cal-f"><span><b>${ms.length}</b> séance${ms.length > 1 ? 's' : ''}</span><span><b>${nf(vol / 1000, 1)}</b> t soulevées</span></div>
  </div>`;
}

// ---------- Vue Suivi ----------
// Mini-courbe des dernières mesures (verte si ça baisse, orange si ça monte)
function spark(v) {
  if (v.length < 2) return '';
  const lo = Math.min(...v), hi = Math.max(...v), r = hi - lo || 1;
  const pts = v.map((y, i) => `${((i / (v.length - 1)) * 100).toFixed(1)},${(3 + (1 - (y - lo) / r) * 24).toFixed(1)}`).join(' ');
  const c = v[v.length - 1] <= v[0] ? 'var(--green)' : 'var(--orange)';
  return `<svg class="spark" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`;
}
views.track = () => {
  const cs = checksSorted();
  const series = (key) => cs.filter((c) => Number.isFinite(c[key]));
  const W = series('kg'), T = series('waist');
  const lastAny = cs[cs.length - 1];
  const due = !lastAny || daysBetween(lastAny.date, dkey()) >= 7;
  const metric = (label, list, key, unit) => {
    const last = list[list.length - 1], prev = list[list.length - 2];
    return `<div class="metric"><span class="k">${label}</span><span class="v">${last ? nf1(last[key]) : '—'}<small>${unit}</small></span>${prev ? delta(last[key] - prev[key], unit) : `<span class="delta flat">${last ? 'Première mesure' : 'Pas encore mesuré'}</span>`}${spark(list.slice(-8).map((c) => c[key]))}</div>`;
  };
  const since = [];
  if (W.length > 1) since.push(`${W[W.length - 1].kg - W[0].kg > 0 ? '+' : '−'}${nf1(Math.abs(W[W.length - 1].kg - W[0].kg))} kg`);
  if (T.length > 1) since.push(`${T[T.length - 1].waist - T[0].waist > 0 ? '+' : '−'}${nf1(Math.abs(T[T.length - 1].waist - T[0].waist))} cm`);
  // D : objectif de poids (barre du départ jusqu'au poids visé)
  const goal = S.settings.goalKg;
  let goalCard = '';
  if (goal && W.length) {
    const start = S.settings.goalStart || W[0].kg, now = W[W.length - 1].kg, dir = goal < start ? -1 : 1;
    const total = Math.abs(goal - start) || 1, done = clamp(((now - start) * dir) / total, 0, 1), moved = (now - start) * dir, left = Math.max(0, (goal - now) * dir);
    const first = ui.goalSeen !== true; ui.goalSeen = true;
    goalCard = `<button class="card goal-card" data-a="goalEdit"><div class="goal-top"><span class="k">Objectif</span><b>${nf1(goal)} kg</b></div>
      <div class="goal-bar${first && !reduceMotion() ? ' grow' : ''}" style="--p:${(done * 100).toFixed(1)}%"><b></b></div>
      <div class="goal-l"><span>Départ ${nf1(start)}</span><span>${left <= 0.05 ? 'Objectif atteint' : `Encore ${nf1(left)} kg`}</span></div>
      ${moved > 0.05 ? `<div class="goal-t">${nf1(moved)} kg ${dir < 0 ? 'perdus' : 'pris'}</div>` : ''}</button>`;
  } else if (W.length) goalCard = `<div class="group">${cell({ a: 'goalEdit', t: 'Fixer un objectif de poids' })}</div>`;
  const sel = ui.chart === 'waist' ? T : W;
  const chart = healthChart(sel.map((c) => ({ x: parseKey(c.date).getTime(), y: c[ui.chart] })), ui.chart === 'kg' ? 'kg' : 'cm', ui.range);
  const rows = cs.slice().reverse().map((c) => {
    const parts = [Number.isFinite(c.kg) ? `${nf1(c.kg)} kg` : '', Number.isFinite(c.waist) ? `${nf1(c.waist)} cm` : ''].filter(Boolean).join(' · ');
    return swipeRow('check', c.id, cell({ a: 'checkEdit', cls: 'swipe-fg', data: `data-id="${c.id}"`, t: fmtShort(c.date), s: `Semaine ${isoWeek(c.date)}`, v: parts }));
  }).join('');
  const tip = '<div class="section-f">Pour comparer d’une semaine à l’autre, mesure-toi le même jour, le matin à jeun, ruban au niveau du nombril.</div>';
  return `<header class="large train-h"><div><h1>Suivi</h1><div class="sub">Poids et tour de taille, chaque semaine</div></div>${headLive()}</header>
    <div class="card">
      <div class="grid2">${metric('Poids', W, 'kg', 'kg')}${metric('Tour de taille', T, 'waist', 'cm')}</div>
      ${since.length ? `<div class="foot">Depuis le ${fmtDay(cs[0].date, { day: 'numeric', month: 'long' })} : ${since.join(' · ')}</div>` : ''}
      <button class="btn ${due ? 'filled' : 'tinted'} block" data-a="checkNew">${due ? 'Ajouter ma mesure de la semaine' : 'Ajouter une mesure'}</button>
    </div>
    ${goalCard ? `<div class="section">${goalCard}</div>` : ''}
    <div class="section"><div class="section-h">Évolution</div><div class="card">
      <div class="segment" role="tablist"><button class="${ui.chart === 'kg' ? 'on' : ''}" data-a="chart" data-v="kg">Poids</button><button class="${ui.chart === 'waist' ? 'on' : ''}" data-a="chart" data-v="waist">Tour de taille</button></div>
      ${chart}</div></div>
    ${rows ? `<div class="section"><div class="section-h">Toutes les mesures</div><div class="group">${rows}</div>${tip}</div>` : tip}`;
};

function checkSheet(id = null) {
  const c = id ? S.checks.find((x) => x.id === id) : null;
  const last = checksSorted().pop();
  const k = dkey();
  openSheet({
    id,
    render: () => `${sheetHead(c ? 'Modifier la mesure' : 'Nouvelle mesure')}
      <form class="stack" data-submit="checkSave" style="gap:18px">
        <div class="form-group">
          <div class="fr"><label for="ck-date">Date</label><input type="date" id="ck-date" name="date" value="${c ? c.date : k}" max="${k}" style="flex-basis:170px"></div>
          <div class="fr"><label for="ck-kg">Poids</label><input type="text" inputmode="decimal" id="ck-kg" name="kg" value="${c && Number.isFinite(c.kg) ? nf1(c.kg) : ''}" placeholder="${last && Number.isFinite(last.kg) ? nf1(last.kg) : '75,0'}"><span class="u">kg</span></div>
          <div class="fr"><label for="ck-w">Tour de taille</label><input type="text" inputmode="decimal" id="ck-w" name="waist" value="${c && Number.isFinite(c.waist) ? nf1(c.waist) : ''}" placeholder="${last && Number.isFinite(last.waist) ? nf1(last.waist) : '85,0'}"><span class="u">cm</span></div>
        </div>
        <button class="btn filled block" type="submit">Enregistrer</button>
        ${c ? '<button class="btn red block" type="button" data-a="checkDel">Supprimer la mesure</button>' : ''}
      </form>`,
    after: (el) => { if (!c) setTimeout(() => { const i = el.querySelector('#ck-kg'); if (i) i.focus(); }, 300); },
  });
}

// ---------- Rendu principal ----------
let lastTab = null;
function render() {
  const m = $('#main');
  m.innerHTML = views[ui.tab]();
  renderLiveCard();
  const order = ['train', 'history', 'track'];
  const prevTab = lastTab, changed = lastTab && lastTab !== ui.tab; lastTab = ui.tab;
  m.className = 'v-' + ui.tab;
  if (changed && !reduceMotion()) {
    // la page glisse dans le sens de l'onglet choisi, comme dans l'app Claude
    void m.offsetWidth; m.classList.add(order.indexOf(ui.tab) > order.indexOf(prevTab) ? 'tab-in-r' : 'tab-in-l');
    if (!tabDrag) requestAnimationFrame(() => tabTip());
  }
  $$('.tabbar button').forEach((b) => b.classList.toggle('on', b.dataset.t === ui.tab));
  placeTabInd();
  renderLive();
}

// ---------- Barre d'onglets Liquid Glass : bulle qui suit le doigt ----------
let tabInd = null, tabDrag = null, tabBlockUntil = 0;
function initTabbar() {
  const nav = $('.tabbar nav');
  tabInd = document.createElement('span'); tabInd.className = 'tab-ind'; tabInd.setAttribute('aria-hidden', 'true');
  nav.prepend(tabInd);
  // Glisser le doigt sur la barre : la pilule suit le doigt et la page change en direct (comme l'app Claude)
  nav.addEventListener('pointerdown', (e) => {
    const r = nav.getBoundingClientRect();
    tabDrag = { x0: e.clientX, lastX: e.clientX, lastT: performance.now(), v: 0, moved: false, r, w: tabIndPos ? tabIndPos.w : tabInd.offsetWidth };
  });
  nav.addEventListener('pointermove', (e) => {
    if (!tabDrag) return;
    if (!tabDrag.moved && Math.abs(e.clientX - tabDrag.x0) < 4) return;
    if (!tabDrag.moved) { try { nav.setPointerCapture(e.pointerId); } catch (er) { /* rien */ } tabDrag.moved = true; nav.classList.add('dragging'); tabInd.classList.add('drag'); clearTimeout(tabIndT); }
    const { r, w } = tabDrag, now = performance.now();
    tabDrag.v = (e.clientX - tabDrag.lastX) / Math.max(1, now - tabDrag.lastT); tabDrag.lastX = e.clientX; tabDrag.lastT = now;
    const x = clamp(e.clientX - r.left - w / 2, 4, r.width - w - 4);
    const stretch = 1 + Math.min(0.35, Math.abs(tabDrag.v) * 0.25);
    tabInd.style.transition = 'none'; tabInd.style.width = w + 'px';
    tabInd.style.transform = `translateX(${x}px) scaleX(${stretch.toFixed(3)})`;
    const btns = $$('.tabbar button'), i = clamp(Math.floor(((e.clientX - r.left) / r.width) * btns.length), 0, btns.length - 1);
    const t = btns[i].dataset.t;
    if (t !== ui.tab) { ui.tab = t; render(); window.scrollTo(0, 0); haptic(); }
    tabTip(x + w / 2);
  });
  const end = () => {
    if (!tabDrag) return;
    const d = tabDrag; tabDrag = null;
    nav.classList.remove('dragging'); tabInd.classList.remove('drag');
    if (d.moved) tabBlockUntil = Date.now() + 400;
    tabInd.style.transition = '';
    placeTabInd(true, true);
  };
  nav.addEventListener('pointerup', end);
  nav.addEventListener('pointercancel', end);
  nav.addEventListener('click', (e) => { if (Date.now() < tabBlockUntil) { e.stopPropagation(); e.preventDefault(); } }, true);
  window.addEventListener('resize', () => placeTabInd(false));
}
let tabIndPos = null, tabIndT = null;
function placeTabInd(animate = true, settle = false) {
  if (!tabInd || tabDrag) return;
  const on = $('.tabbar button.on'); if (!on) return;
  const w = Math.round(on.offsetWidth * 0.8), x = on.offsetLeft + (on.offsetWidth - w) / 2;
  clearTimeout(tabIndT);
  if (settle) { tabInd.style.width = w + 'px'; tabInd.style.transform = `translateX(${x}px)`; }
  else if (!animate || reduceMotion() || tabIndPos === null || Math.abs(tabIndPos.x - x) < 1) {
    tabInd.style.transition = 'none'; tabInd.style.width = w + 'px'; tabInd.style.transform = `translateX(${x}px)`;
    void tabInd.offsetWidth; tabInd.style.transition = '';
  } else {
    // la pastille s'étire vers le nouvel onglet puis se resserre dessus (effet élastique)
    const a = Math.min(tabIndPos.x, x), b = Math.max(tabIndPos.x + tabIndPos.w, x + w);
    tabInd.style.width = (b - a) + 'px'; tabInd.style.transform = `translateX(${a}px)`;
    tabIndT = setTimeout(() => { tabInd.style.width = w + 'px'; tabInd.style.transform = `translateX(${x}px)`; }, 140);
  }
  tabIndPos = { x, w };
}
// Petite étiquette avec le nom de l'onglet, au-dessus de la pastille, qui s'efface toute seule
const TAB_NAMES = { train: 'Entraînement', history: 'Historique', track: 'Suivi' };
let tabTipT = null;
function tabTip(cx) {
  const on = $('.tabbar button.on'), bar = $('.tabbar'); if (!on || !bar) return;
  let tip = $('#tab-tip');
  if (!tip) { tip = document.createElement('div'); tip.id = 'tab-tip'; tip.setAttribute('aria-hidden', 'true'); bar.appendChild(tip); }
  tip.textContent = TAB_NAMES[ui.tab] || '';
  const r = on.getBoundingClientRect(), br = bar.getBoundingClientRect();
  const nr = $('.tabbar nav').getBoundingClientRect();
  tip.style.left = (typeof cx === 'number' ? nr.left - br.left + cx : r.left - br.left + r.width / 2) + 'px';
  if (tip.classList.contains('show') && typeof cx === 'number') { tip.textContent = TAB_NAMES[ui.tab] || ''; clearTimeout(tabTipT); tabTipT = setTimeout(() => tip.classList.remove('show'), 900); return; }
  tip.classList.remove('show'); void tip.offsetWidth; tip.classList.add('show');
  clearTimeout(tabTipT); tabTipT = setTimeout(() => tip.classList.remove('show'), 900);
}

// ---------- Séance en cours ----------
function mkLiveEx(exId, tpl) {
  const prev = lastSetsFor(exId);
  const n = (tpl && tpl.sets) || (prev && prev.length) || 3;
  return { exId, target: tpl ? `${tpl.sets} × ${tpl.reps}` : '', repsT: tpl && /^\d+$/.test(String(tpl.reps).trim()) ? String(tpl.reps).trim() : '', kg: (tpl && tpl.kg) || 0, note: (tpl && tpl.note) || '', rest: (tpl && tpl.rest) || S.settings.rest, bw: !!(tpl && tpl.bw), fixed: !!(tpl && tpl.fixed), perSide: !!(tpl && tpl.perSide), hold: (tpl && tpl.hold) || 0, sides: (tpl && tpl.sides) || 1, sets: Array.from({ length: n }, () => ({ kg: '', reps: '', done: false })) };
}
function startWorkout(progId, dayId) {
  ui.dayOpenId = null;
  if (S.live) { ui.liveOpen = true; render(); toast('Une séance est déjà en cours'); return; }
  const prog = S.programs.find((p) => p.id === progId);
  const dy = prog && prog.days.find((d) => d.id === dayId);
  S.live = { id: uid(), startedAt: Date.now(), name: dy ? dy.name : 'Séance libre', programId: prog ? prog.id : null, dayId: dy ? dy.id : null, exercises: dy ? dy.exercises.map((e) => mkLiveEx(e.exId, e)) : [], restEnd: null, restTotal: 0 };
  ui.liveOpen = true; save(); closeAllSheets(); render(); wakeLock();
}
let wl = null;
async function wakeLock() { try { if ('wakeLock' in navigator && !wl) { wl = await navigator.wakeLock.request('screen'); wl.addEventListener('release', () => { wl = null; }); } } catch (e) { wl = null; } }

const cleanNote = (n) => String(n || '').replace(/^\s*1-2 RIR\s*(·\s*)?/i, '').replace(/^\s*Abdos\s*(·\s*)?/i, '').trim();
// Les exercices d'abdos qui se suivent sont regroupés dans une case « Abdos » d'une autre couleur
const isAbs = (e) => /^\s*abdos/i.test(e.note || '');
function groupAbs(list, one, many = null) {
  let out = '', buf = '', idx = [];
  const flush = () => {
    // Séance en cours : quand tout le circuit d'abdos est validé, la case se replie en une ligne (comme un exercice)
    const circ = many && idx.length > 1, X = S.live && S.live.exercises;
    const allDone = circ && X && idx.every((i) => X[i].sets.length && X[i].sets.every((st) => st.done));
    const open = allDone && S.live.absOpen && S.live.absOpen[idx[0]];
    if (allDone && !open) {
      const tours = Math.max(...idx.map((i) => X[i].sets.length));
      out += `<div class="abs-group abs-folded" data-absg="${idx[0]}"><button class="exc folded" data-a="absExpand" data-e="${idx[0]}"><span class="ex-ic">${lineIcon('abs', 18)}</span><span class="grow"><span class="fn">Abdos</span><span class="fs">${idx.length} exercices · ${tours} tours</span></span><span class="fok">${ICON.check}</span></button></div>`;
      buf = ''; idx = []; return;
    }
    if (idx.length) out += `<div class="abs-group"${circ ? ` data-absg="${idx[0]}"` : ''}><div class="abs-h">${lineIcon('abs', 18)}Abdos${circ ? '<span class="abs-sub">en circuit</span>' : ''}${open ? `<button class="icon-btn plain abs-up" data-a="absCollapse" data-e="${idx[0]}" aria-label="Réduire">${ICON.up}</button>` : ''}</div>${circ ? many(idx) : buf}</div>`;
    buf = ''; idx = [];
  };
  list.forEach((e, i) => { if (isAbs(e)) { buf += one(e, i); idx.push(i); } else { flush(); out += one(e, i); } });
  flush();
  return out;
}
// Circuit d'abdos : les exercices d'abdos qui se suivent dans la séance
function absCircuitOf(i) {
  const X = S.live.exercises; if (!X[i] || !isAbs(X[i])) return null;
  let a = i, b = i;
  while (a > 0 && isAbs(X[a - 1])) a--;
  while (b < X.length - 1 && isAbs(X[b + 1])) b++;
  return b > a ? Array.from({ length: b - a + 1 }, (_, k) => a + k) : null;
}
// Affichage par tours : Tour 1 = série 1 de chaque exercice, sans repos entre eux
function liveCircuit(idx) {
  // Une colonne par exo (nom, charge, unité puis ses tours), et à droite une coche par tour avec son numéro
  const X = S.live.exercises;
  const tours = Math.max(...idx.map((i) => X[i].sets.length));
  const tourDone = (k) => idx.every((i) => !X[i].sets[k] || X[i].sets[k].done);
  const cur = Array.from({ length: tours }, (_, k) => k).find((k) => !tourDone(k));
  const fixed = (e) => (e.bw || e.fixed) && (e.repsT || holdOf(e));
  const anyKg = idx.some((i) => !X[i].bw);
  const short = (n) => /lombaire/i.test(n) ? 'Lombaires' : n.split(' ')[0];
  const cls = (k, st) => `cv${st && st.done ? ' done' : k === cur ? ' cur' : ''}`;
  let html = `<div class="cw" style="grid-template-columns:repeat(${idx.length}, minmax(0,1fr)) 52px">${cur !== undefined ? `<i class="cband" data-band="${idx[0]}" data-k="${cur}"></i>` : ''}`;
  idx.forEach((i) => {
    const e = X[i], h = holdOf(e), side = e.perSide || (h && h.sides > 1) ? ' / côté' : '';
    const v = (e.sets.find((s) => s.kg !== '') || {}).kg || suggestKg(e, 0);
    const pill = e.bw ? (anyKg ? '<span class="cs-pill ghost"></span>' : '') : `<label class="cs-pill"><input type="text" inputmode="decimal" value="${esc(v)}" style="width:${String(v).length * 0.62 + 0.05}em" data-in="circKg" data-e="${i}" aria-label="Charge ${esc(exById(e.exId).name)}"><small>kg</small></label>`;
    html += `<div class="cc"><div class="cc-h"><button class="cc-n" data-a="exHist" data-e="${i}">${esc(short(exById(e.exId).name))}</button>${pill}<span class="cc-u">${h ? 's' : 'reps'}${side}</span></div>`;
    for (let k = 0; k < tours; k++) {
      const st = e.sets[k];
      if (!st) { html += '<span class="cv"></span>'; continue; }
      let c;
      if (fixed(e)) {
        if (h) c = !st.done && k === cur ? `<button class="hb run" data-a="holdStart" data-e="${i}" aria-label="Lancer le chrono">${ICON.stopwatch}<b>${h.hold}</b></button>` : `<span class="hb">${ICON.stopwatch}<b>${h.hold}</b></span>`;
        else c = `<b>${esc(e.repsT)}</b>`;
      } else {
        const prev = (lastSetsFor(e.exId) || [])[k];
        const ph = prev ? prev.reps : k > 0 && e.sets[k - 1].reps !== '' ? e.sets[k - 1].reps : (e.repsT || '');
        c = st.done ? `<b>${esc(st.reps)}</b>` : `<input class="cc-in" type="text" inputmode="numeric" id="ls-${i}-${k}-reps" value="${esc(st.reps)}" placeholder="${esc(ph)}" data-in="liveSet" data-e="${i}" data-s="${k}" data-f="reps" aria-label="${esc(exById(e.exId).name)}, tour ${k + 1}">`;
      }
      html += `<span class="${cls(k, st)}">${c}</span>`;
    }
    html += '</div>';
  });
  html += `<div class="cc tk"><div class="cc-h"></div>`;
  for (let k = 0; k < tours; k++) {
    const d = tourDone(k);
    html += `<span class="cv${!d && k === cur ? ' cur' : ''}"><button class="ct${d ? ' done' : k === cur ? ' cur' : ''}" data-a="${d ? 'tourUndo' : 'tourDone'}" data-e="${idx[0]}" data-k="${k}" aria-label="${d ? 'Annuler' : 'Valider'} le tour ${k + 1}">${d ? ICON.check : ''}</button></span>`;
  }
  html += '</div></div>';
  return `<div class="circuit simple">${html}<button class="link small" data-a="tourAdd" data-e="${idx[0]}">+ Ajouter un tour</button></div>`;
}
function liveExCard(e, i) {
  const ex = exById(e.exId), prev = lastSetsFor(e.exId) || [];
  const done = e.sets.filter((s) => s.done).length, allDone = done === e.sets.length && done > 0;
  if (allDone && e.collapsed !== false) {
    const best = e.sets.reduce((a, s) => Math.max(a, num(s.kg) || 0), 0);
    return `<button class="exc folded" data-ex="${i}" data-a="liveExpand" data-e="${i}">${exIcon(ex)}<span class="grow"><span class="fn">${esc(ex.name)}</span><span class="fs">${done} séries${best ? ` · ${nf(best, 2)} kg` : ''}</span></span><span class="fok">${ICON.check}</span></button>`;
  }
  const rows = e.sets.map((s, j) => {
    const p = prev[j];
    const phKg = suggestKg(e, j);
    const phR = p ? p.reps : j > 0 && e.sets[j - 1].reps !== '' ? e.sets[j - 1].reps : (e.repsT || '');
    return `<div class="row-wrap ${s.done ? 'done' : ''}${beatsLast(e, j) ? ' up' : ''}"><span class="sn">${j + 1}</span>
      <label class="uf"><input type="text" inputmode="numeric" id="ls-${i}-${j}-reps" value="${esc(s.reps)}" placeholder="${esc(phR)}" data-in="liveSet" data-e="${i}" data-s="${j}" data-f="reps" aria-label="${holdOf(e) ? 'Secondes' : 'Répétitions'} série ${j + 1}"><span class="u">${holdOf(e) ? 's' : e.perSide ? 'reps / côté' : 'reps'}</span></label>
      ${e.bw ? '' : `<label class="uf"><input type="text" inputmode="decimal" id="ls-${i}-${j}-kg" value="${esc(s.kg)}" placeholder="${esc(phKg)}" data-in="liveSet" data-e="${i}" data-s="${j}" data-f="kg" aria-label="Charge série ${j + 1}"><span class="u">kg</span><b class="upb" aria-hidden="true">↑</b></label>`}
      <button class="tick ${s.done ? 'on' : ''}" data-a="liveToggle" data-e="${i}" data-s="${j}" aria-label="Valider la série ${j + 1}">${ICON.check}</button></div>`;
  }).join('');
  const note = cleanNote(e.note);
  // B : meilleure série de la dernière fois (la plus lourde, puis le plus de reps)
  const top = prev.reduce((a, x) => (!a || (num(x.kg) || 0) > (num(a.kg) || 0) || ((num(x.kg) || 0) === (num(a.kg) || 0) && (x.reps || 0) > (a.reps || 0)) ? x : a), null);
  const lastTxt = top ? (e.bw || !(num(top.kg) > 0) ? `${top.reps} ${holdOf(e) ? 's' : 'reps'}` : `${nf(num(top.kg), 2)} kg × ${top.reps}`) : '';
  const meta = [e.target ? esc(e.target) : '', !top && e.kg ? `<b>${nf(e.kg, 2)} kg</b>` : '', note ? esc(note) : ''].filter(Boolean).join(' · ');
  const notes = notesFor(e.exId), lastNote = notes[0];
  const curI = S.live.exercises.findIndex((x) => x.sets.some((st) => !st.done));
  const pos = i === curI ? ' cur' : curI >= 0 && i > curI ? ' later' : '';
  return `<div class="exc${pos}" data-ex="${i}"><div class="hd">${exIcon(ex)}<div class="grow"><h3>${esc(ex.name)}</h3>${meta ? `<div class="meta">${meta}</div>` : ''}${lastTxt ? `<div class="meta last">La dernière fois : <b>${lastTxt}</b></div>` : ''}</div>
      ${noteBtn(e.exId)}
      <button class="icon-btn plain" data-a="exHist" data-e="${i}" aria-label="Historique et options">${ICON.clock}</button>
      ${allDone ? `<button class="icon-btn plain" data-a="liveCollapse" data-e="${i}" aria-label="Réduire">${ICON.up}</button>` : ''}</div>
    ${lastNote ? `<button class="ex-note" data-a="exNotes" data-x="${e.exId}">${ICON.note}<span>${esc(lastNote.text)}</span></button>` : ''}
    <div class="sets uf-sets${e.bw ? ' bw' : ''}">${rows}</div>
    ${holdOf(e) && !allDone ? `<button class="btn hold-btn" data-a="holdStart" data-e="${i}">${ICON.stopwatch}Chrono ${holdOf(e).hold} s${holdOf(e).sides > 1 ? ' de chaque côté' : ''}</button>` : ''}
    <button class="link small" data-a="liveAddSet" data-e="${i}" style="align-self:flex-start;padding:0">+ Ajouter une série</button></div>`;
}

// Historique complet d'un exercice + options (disques, séries, retirer)
function exHistSheet(i) {
  const e = S.live.exercises[i], ex = exById(e.exId), h = exerciseHistory(e.exId).slice().reverse();
  openSheet({
    render: () => `${sheetHead(esc(ex.name))}
      ${h.length ? `<div class="group">${h.map((x) => cell({ t: fmtShort(x.date), s: x.sets.map((s) => `${s.reps} × ${nf(s.kg, 2)} kg`).join('<br>'), chev: false })).join('')}</div>` : '<div class="empty" style="text-align:center">Pas encore d’historique pour cet exercice.</div>'}
      <div class="group">
        ${cell({ a: 'exNotes', data: `data-x="${e.exId}"`, t: 'Notes', v: notesFor(e.exId).length ? String(notesFor(e.exId).length) : '' })}
        ${cell({ a: 'platesLive', data: `data-e="${i}"`, t: 'Disques à charger' })}
        ${e.sets.length > 1 ? cell({ a: 'liveDelSet', data: `data-e="${i}"`, t: 'Retirer la dernière série', chev: false }) : ''}
        <button class="cell danger" data-a="liveRemoveEx" data-e="${i}">Retirer de la séance</button>
      </div>`,
  });
}

// ---------- Notes par exercice : elles restent pour toujours, d'une séance à l'autre ----------
function notesFor(exId) { return ((S.exNotes || {})[exId] || []).slice().sort((a, b) => b.at - a.at); }
function noteBtn(exId, small = false) {
  const n = notesFor(exId).length;
  return `<button class="icon-btn plain note-btn${n ? ' has' : ''}${small ? ' sm' : ''}" data-a="exNotes" data-x="${exId}" aria-label="Notes${n ? ` (${n})` : ''}">${ICON.note}${n ? `<span class="nb">${n}</span>` : ''}</button>`;
}
const fmtNoteDate = (ms) => new Date(ms).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
function notesSheet(exId) {
  const ex = exById(exId);
  openSheet({
    exId,
    render: () => {
      const list = notesFor(exId);
      return `${sheetHead(esc(ex.name))}
        <div class="note-new"><textarea id="note-new" rows="3" placeholder="Un détail à ne pas oublier : réglage de la machine, placement, sensation…"></textarea>
        <button class="btn filled block" data-a="noteAdd">Ajouter la note</button></div>
        ${list.length ? `<div class="section"><div class="section-h">${list.length} note${list.length > 1 ? 's' : ''}</div><div class="group">${list.map((n) => `<button class="cell note-cell" data-a="noteEdit" data-x="${exId}" data-id="${n.id}"><span class="main"><span class="t note-t">${esc(n.text)}</span><span class="s">${fmtNoteDate(n.at)}</span></span></button>`).join('')}</div><div class="section-f">Touche une note pour la modifier ou la supprimer.</div></div>` : '<div class="empty">Pas encore de note pour cet exercice.</div>'}`;
    },
  });
}
function noteEditSheet(exId, id) {
  const n = ((S.exNotes || {})[exId] || []).find((x) => x.id === id); if (!n) return;
  openSheet({
    exId, noteId: id,
    render: () => `${sheetHead('Modifier la note')}
      <div class="note-new"><textarea id="note-edit" rows="5">${esc(n.text)}</textarea>
      <button class="btn filled block" data-a="noteSave">Enregistrer</button></div>
      <div class="group"><button class="cell danger" data-a="noteDel">Supprimer la note</button></div>`,
  });
}
function notesChanged() { save(); if (S.live && ui.liveOpen) renderLive(); }

let liveLeaveT = null;
// Fenêtres du bas : glisser vers le bas pour fermer, comme sur iPhone (depuis la poignée, le titre, ou le haut de la liste)
(() => {
  let g = null;
  document.addEventListener('touchstart', (e) => {
    const sh = e.target.closest && e.target.closest('.sheet');
    const top = sheets.length ? sheets[sheets.length - 1] : null;
    if (!sh || !top || !top.el.contains(sh) || e.touches.length !== 1 || sh.classList.contains('closing')) { g = null; return; }
    const onTop = !!e.target.closest('.grab, .sheet-head');
    if (!onTop && sh.scrollTop > 0) { g = null; return; }
    g = { sh, wrap: top.el, y0: e.touches[0].clientY, x0: e.touches[0].clientX, on: false, dy: 0, pts: [] };
  }, { passive: true });
  document.addEventListener('touchmove', (e) => {
    if (!g) return;
    const dy = e.touches[0].clientY - g.y0, dx = e.touches[0].clientX - g.x0;
    if (!g.on) {
      if (dy < 6 || Math.abs(dx) > dy) { if (dy < -4 || Math.abs(dx) > 10) g = null; return; }
      g.on = true; g.sh.style.animation = 'none'; g.sh.style.transition = 'none'; g.wrap.style.animation = 'none';
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    }
    e.preventDefault();
    g.dy = Math.max(0, dy);
    const now = performance.now(); g.pts.push([now, g.dy]); while (g.pts.length > 2 && now - g.pts[0][0] > 100) g.pts.shift();
    g.sh.style.transform = `translateY(${g.dy}px)`;
    g.wrap.style.background = `rgba(0,0,0,${0.4 * Math.max(0, 1 - g.dy / (g.sh.offsetHeight || 600))})`;
  }, { passive: false });
  const end = () => {
    if (!g) return; const { sh, wrap, dy, pts, on } = g; g = null; if (!on) return;
    const a = pts[0], b = pts[pts.length - 1];
    const v = a && b && b[0] > a[0] ? (b[1] - a[1]) / (b[0] - a[0]) : 0;
    const h = sh.offsetHeight || 600;
    if (dy + Math.max(0, v) * 220 > h * 0.35 || (v > 0.5 && dy > 24)) {
      const ms = Math.round(clamp((h - dy) / Math.max(v, 1.4), 160, 320));
      sh.style.transition = `transform ${ms}ms cubic-bezier(.2,.75,.35,1)`; sh.style.transform = 'translateY(100%)';
      wrap.style.transition = `background ${ms}ms ease`; wrap.style.background = 'rgba(0,0,0,0)';
      setTimeout(() => closeSheet(true), ms);
    } else {
      sh.style.transition = 'transform .5s cubic-bezier(.32,.72,0,1)'; sh.style.transform = '';
      wrap.style.transition = 'background .4s ease'; wrap.style.background = '';
      setTimeout(() => { sh.style.transition = ''; wrap.style.transition = ''; }, 520);
    }
  };
  document.addEventListener('touchend', end); document.addEventListener('touchcancel', end);
})();
// Réduire la séance : elle se rétrécit directement dans la barre « Séance en cours » (comme le mini-lecteur de Musique)
function showHomeUnderLive() {
  ui.liveOpen = false; ui.tab = 'train'; lastTab = 'train';
  const m = $('#main'); m.innerHTML = views.train(); m.className = 'v-train';
  renderLiveCard(); const lc = $('.day-row.lvc'); if (lc) lc.classList.add('lv-enter'); // la carte de la séance arrive en douceur
  $$('.tabbar button').forEach((b) => b.classList.toggle('on', b.dataset.t === 'train')); placeTabInd(false);
  document.body.style.overflow = '';
}
function liveShrink(lv) {
  const root = $('#live');
  if (!lv || reduceMotion()) { ui.liveOpen = false; ui.tab = 'train'; root.hidden = true; root.innerHTML = ''; render(); return; }
  showHomeUnderLive();
  // L'accueil derrière reprend sa taille pendant que la séance descend (effet « carte » d'iOS)
  document.body.classList.remove('live-open');
  lv.classList.remove('enter'); lv.classList.add('dismissing');
  const from = lv.style.transform || 'translateY(0px)';
  lv.style.transition = 'none'; lv.style.transform = from; lv.getBoundingClientRect();
  lv.style.transition = 'transform .5s cubic-bezier(.32,.72,0,1), border-radius .3s ease';
  lv.style.transform = 'translateY(100%)'; lv.style.borderRadius = '38px 38px 0 0';
  // La barre « Séance en cours » arrive avec un petit rebond quand la séance est presque en bas
  setTimeout(() => { renderRest(); const bar = $('#rest'); bar.classList.remove('enter', 'pop'); bar.getBoundingClientRect(); bar.classList.add('pop'); }, 260);
  setTimeout(() => { root.hidden = true; root.innerHTML = ''; }, 500);
}
// Rouvrir depuis la barre : la séance remonte en plein écran, l'accueil recule légèrement derrière
// Accueil : la carte touchée reste en place, les séances au-dessus remontent et celles en dessous descendent
function spreadFrom(card) {
  if (!card || reduceMotion() || !card.animate) return null;
  const list = [...document.querySelectorAll('.day-pills .day-row')], i = list.indexOf(card); if (i < 0) return null;
  const ease = 'cubic-bezier(.32,.72,0,1)', anims = [];
  list.forEach((c, j) => {
    if (j === i) { anims.push(c.animate([{ transform: 'none' }, { transform: 'scale(1.03)' }], { duration: 380, easing: ease, fill: 'forwards' })); return; }
    const d = j < i ? -1 : 1, k = Math.abs(j - i);
    anims.push(c.animate([{ transform: 'none', opacity: 1 }, { transform: `translateY(${d * (18 + 10 * k)}px) scale(.96)`, opacity: 0.4 }], { duration: 380, delay: 25 * (k - 1), easing: ease, fill: 'forwards' }));
  });
  return () => anims.forEach((a) => { try { a.reverse(); a.finished.then(() => a.cancel()).catch(() => {}); } catch (e) { /* rien */ } });
}
// E : l'écran s'ouvre depuis la carte touchée (il grandit à partir de sa forme)
function morphFrom(el, r, rad = 20) {
  if (!el || !r || reduceMotion() || !el.animate) return false;
  const R = el.getBoundingClientRect(), t = Math.max(0, r.top - R.top), l = Math.max(0, r.left - R.left), b = Math.max(0, R.bottom - r.bottom), rt = Math.max(0, R.right - r.right);
  const end = getComputedStyle(el).borderTopLeftRadius || '0px';
  el.animate([{ clipPath: `inset(${t}px ${rt}px ${b}px ${l}px round ${rad}px)` }, { clipPath: `inset(0px 0px 0px 0px round ${end})` }], { duration: 520, easing: 'cubic-bezier(.45,0,.15,1)' });
  const kids = [...el.children]; kids.forEach((k) => k.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 0, offset: 0.35 }, { opacity: 1, transform: 'none' }], { duration: 520, easing: 'ease-out' }));
  return true;
}
function liveGrowFrom() {
  const lv = $('.live'); if (!lv || reduceMotion()) return;
  lv.classList.add('enter');
}
// Tirer la séance vers le bas (depuis le haut de la page ou l'en-tête) pour revenir à l'accueil, comme une fenêtre iOS
(() => {
  let d = null;
  document.addEventListener('touchstart', (e) => {
    const lv = e.target.closest && e.target.closest('.live');
    if (!lv || lv.classList.contains('leave') || e.touches.length !== 1 || $('#hold:not([hidden])') || sheets.length) { d = null; return; }
    const onHead = !!e.target.closest('.live-head');
    if (!onHead && lv.scrollTop > 0) { d = null; return; }
    d = { lv, y0: e.touches[0].clientY, x0: e.touches[0].clientX, t0: Date.now(), dy: 0, on: false, pts: [] };
  }, { passive: true });
  document.addEventListener('touchmove', (e) => {
    if (!d) return;
    const dy = e.touches[0].clientY - d.y0, dx = e.touches[0].clientX - d.x0;
    if (!d.on) {
      if (dy < 6 || Math.abs(dx) > dy) { if (dy < -4 || Math.abs(dx) > 10) d = null; return; }
      d.on = true; d.lv.classList.remove('enter'); d.lv.style.transition = 'none'; $('#main').style.transition = 'none';
      if (ui.tab !== 'train') { ui.tab = 'train'; lastTab = 'train'; const m = $('#main'); m.innerHTML = views.train(); m.className = 'v-train'; $$('.tabbar button').forEach((b) => b.classList.toggle('on', b.dataset.t === 'train')); placeTabInd(false); } document.activeElement && document.activeElement.blur && document.activeElement.blur();
    }
    e.preventDefault();
    d.dy = Math.max(0, dy);
    const now = performance.now(); d.pts.push([now, d.dy]); while (d.pts.length > 2 && now - d.pts[0][0] > 100) d.pts.shift();
    d.lv.style.transform = `translateY(${d.dy}px)`;
    const k = Math.min(1, d.dy / window.innerHeight);
    $('#main').style.transform = `scale(${0.94 + 0.06 * k})`; $('#main').style.opacity = String(0.6 + 0.4 * k);
    d.lv.style.borderRadius = `${Math.min(28, d.dy / 6)}px`;
  }, { passive: false });
  const end = () => {
    if (!d) return; const { lv, dy, on, pts } = d; d = null; if (!on) return;
    // Vitesse sur les derniers instants du geste (px/ms), puis position « projetée » comme iOS
    const a = pts[0], b = pts[pts.length - 1];
    const v = a && b && b[0] > a[0] ? (b[1] - a[1]) / (b[0] - a[0]) : 0;
    const H = window.innerHeight, projected = dy + Math.max(0, v) * 220;
    if (projected > H * 0.3 || (v > 0.45 && dy > 24)) {
      $('#main').style.transition = ''; $('#main').style.transform = ''; $('#main').style.opacity = '';
      liveShrink(lv);
    } else {
      lv.style.transition = 'transform .5s cubic-bezier(.32,.72,0,1), border-radius .5s'; lv.style.transform = ''; lv.style.borderRadius = '';
      $('#main').style.transition = ''; $('#main').style.transform = ''; $('#main').style.opacity = '';
      setTimeout(() => { lv.style.transition = ''; }, 520);
    }
  };
  document.addEventListener('touchend', end); document.addEventListener('touchcancel', end);
})();
function renderLive() {
  const root = $('#live');
  const cur = root.querySelector('.live');
  if (!S.live || !ui.liveOpen) {
    document.body.style.overflow = ''; document.body.classList.remove('live-open');
    if (cur && !root.hidden && !reduceMotion()) {
      if (!cur.classList.contains('leave')) {
        cur.classList.remove('enter'); cur.classList.add('leave');
        clearTimeout(liveLeaveT);
        liveLeaveT = setTimeout(() => { if (!S.live || !ui.liveOpen) { root.hidden = true; root.innerHTML = ''; } }, 360);
      }
      renderRest(); return;
    }
    root.hidden = true; root.innerHTML = ''; renderRest(); return;
  }
  clearTimeout(liveLeaveT);
  const opening = root.hidden || !cur || cur.classList.contains('leave');
  const L = S.live, sc = cur && !opening ? cur.scrollTop : 0;
  const finAll = L.exercises.length > 0 && L.exercises.every((x) => x.sets.length && x.sets.every((st) => st.done));
  const finPop = !opening && finAll && ui.finReady === false; // rebond seulement au moment où la dernière série est validée
  root.hidden = false; document.body.style.overflow = 'hidden'; document.body.classList.add('live-open');
  root.innerHTML = `<div class="live"><div class="live-head"><div class="in">
      <div class="left"><button class="icon-btn hb" data-a="liveMin" aria-label="Réduire la séance">${ICON.down}</button>
      <div class="mid"><div class="k">${esc(cap(new Date(L.startedAt).toLocaleDateString('fr-FR', { weekday: 'long' })))}</div><div class="n">${esc(sName(L.name))}</div></div>
      </div><div class="tpill" aria-label="Durée de la séance"><svg class="tp-ring" aria-hidden="true"><rect class="bg"/><rect class="fg"/></svg>${ICON.stopwatch}<span class="clock" id="clock">${fmtClock((Date.now() - L.startedAt) / 1000)}</span></div>
      <div class="right"><div class="cap"><button class="quit" data-a="liveCancel" aria-label="Abandonner la séance">${lineIcon('xmark', 22)}</button><button class="done${finAll ? ' ready' : ''}${finPop ? ' pop' : ''}" data-a="liveFinish" aria-label="Terminer la séance">${ICON.check}</button></div></div></div></div>
    <div class="live-body">${groupAbs(L.exercises, liveExCard, liveCircuit) || '<div class="exc"><div class="empty">Ajoute ton premier exercice.</div></div>'}
      <button class="btn add-ex" data-a="liveAddEx">${lineIcon('plus', 18)}Ajouter un exercice</button>
      <button class="btn block fin${finAll ? ' ready' : ''}${finPop ? ' pop' : ''}" data-a="liveFinish"><span>${ICON.check}Terminer</span></button>
      <button class="btn red block" data-a="liveCancel">Abandonner la séance</button></div></div>`;
  root.querySelector('.live').scrollTop = sc;
  ui.finReady = finAll;
  drawPillRing();
  if (opening && !reduceMotion()) { const lv = root.querySelector('.live'); lv.classList.add('enter'); lv.addEventListener('animationend', () => lv.classList.remove('enter'), { once: true }); }
  renderRest();
}
// Barre du bas : chrono de repos pendant la séance, et mini-lecteur partout dans l'appli quand la séance est réduite
// Séance réduite : l'onglet Entraînement devient un petit compteur entouré d'un contour qui avance
// Séance réduite : petite puce en haut de chaque onglet (mini anneau + temps), on la touche pour rouvrir
function headLive() {
  if (!S.live || ui.liveOpen) { ui.chipIn = false; return ''; }
  const pop = !ui.chipIn; ui.chipIn = true;
  return '<button class="head-live' + (pop && !reduceMotion() ? ' pop' : '') + '" data-a="liveOpen" aria-label="Rouvrir la séance"><svg viewBox="0 0 20 20"><circle class="bg" cx="10" cy="10" r="7.5" pathLength="100"/><circle class="fg" cx="10" cy="10" r="7.5" pathLength="100"/></svg><b></b><i class="hl-sep"></i><small></small><svg class="hl-ring" aria-hidden="true"><rect pathLength="100"/></svg></button>';
}
// Carte de la séance en cours sur l'accueil : le fond se remplit de vert au fil des séries validées, chrono à droite
function renderLiveCard() {
  const L = S.live, c = $('.day-row.lvc'); if (!c || !L) return;
  const resting = !!L.restEnd, paused = L.restPause != null;
  const clk = c.querySelector('.lv-clk');
  let restF = null;
  if (resting) { const left = Math.max(0, (paused ? L.restPause : L.restEnd - Date.now()) / 1000); clk.textContent = fmtClock(Math.ceil(left)); restF = clamp(left / (L.restTotal || 1), 0, 1); }
  else { // un point par exercice : blanc = fait, vert = en cours
    const i = L.exercises.findIndex((x) => x.sets.some((st) => !st.done)), cur = i < 0 ? L.exercises.length : i;
    // un point qui vient de passer au vert arrive avec un petit rebond
    // les abdos qui se suivent (circuit) ne font qu'un seul point, violet
    const G = []; L.exercises.forEach((x, j) => { const a = isAbs(x), g = G[G.length - 1]; if (a && g && g.abs) g.end = j; else G.push({ start: j, end: j, abs: a }); });
    const gi = G.findIndex((g) => g.end >= cur), gc = gi < 0 ? G.length : gi;
    const prev = +(clk.dataset.cur ?? gc), popI = gc > prev ? gc - 1 : -1; clk.dataset.cur = gc;
    const h = `<span class="lv-dots" aria-label="exercice ${Math.min(gc + 1, G.length)} sur ${G.length}">${G.map((g, j) => { const c = [g.abs ? 'ab' : '', j < gc ? 'on' : '', j === popI ? 'pop' : '', j === gc ? 'cur' : ''].filter(Boolean).join(' '); return `<i${c ? ` class="${c}"` : ''}></i>`; }).join('')}</span>`;
    if (popI >= 0 || clk.innerHTML.replace(' pop', '') !== h) clk.innerHTML = h;
  }
  c.classList.toggle('resting', resting);
  const all = L.exercises.reduce((a, x) => a + x.sets.length, 0), dn = L.exercises.reduce((a, x) => a + x.sets.filter((st) => st.done).length, 0);
  // repos : le remplissage devient le minuteur et se vide ; sinon progression de la séance
  const fill = c.querySelector('.lv-fill'), mode = restF != null ? 'r' : 'p';
  if (fill.dataset.m !== mode) { // changement repos/effort : direct, sans aller-retour
    if (fill.dataset.m === 'p' && mode === 'r') { [fill, clk].forEach((el) => { el.classList.remove('lv-in'); void el.offsetWidth; el.classList.add('lv-in'); }); } // début du repos : le temps saute
    fill.style.transition = 'none'; fill.dataset.m = mode;
  }
  fill.style.width = `${restF != null ? restF * 100 : all ? (100 * dn) / all : 0}%`;
  if (fill.style.transition) { void fill.offsetWidth; fill.style.transition = ''; }
}
function renderHeadLive() {
  renderLiveCard();
  const L = S.live;
  $$('.head-live').forEach((w) => {
    if (!L || ui.liveOpen) { w.remove(); return; }
    const resting = !!L.restEnd, paused = L.restPause != null;
    let f, txt;
    if (resting) { const left = Math.max(0, (paused ? L.restPause : L.restEnd - Date.now()) / 1000); f = clamp(left / (L.restTotal || 1), 0, 1); txt = fmtClock(Math.ceil(left)); }
    else { const X = L.exercises, done = X.filter((e) => e.sets.length && e.sets.every((s) => s.done)).length; f = X.length ? done / X.length : 0; txt = fmtClock((Date.now() - L.startedAt) / 1000); }
    w.classList.toggle('resting', resting);
    const fg = w.querySelector('.fg'); fg.style.strokeDashoffset = String(100 * (1 - f)); fg.style.opacity = f > 0.005 ? '1' : '0';
    // puce : anneau, nom de la séance du jour, puis le temps
    const parts = L.name.split(/\s·\s/);
    w.querySelector('b').textContent = txt;
    // contour bleu qui se remplit au fil des séries validées
    const all = L.exercises.reduce((a, e) => a + e.sets.length, 0), dn = L.exercises.reduce((a, e) => a + e.sets.filter((s) => s.done).length, 0);
    const rr = w.querySelector('.hl-ring rect'), W = w.offsetWidth, H = w.offsetHeight;
    if (rr && W) { rr.setAttribute('x', 1); rr.setAttribute('y', 1); rr.setAttribute('width', W - 2); rr.setAttribute('height', H - 2); rr.setAttribute('rx', (H - 2) / 2);
      const p = all ? dn / all : 0; rr.style.strokeDashoffset = String(100 * (1 - p)); rr.style.opacity = p > 0 ? '1' : '0'; }
    w.querySelector('small').textContent = parts.length > 1 ? parts.slice(1).join(' · ') : L.name;
  });
  if (L && !ui.liveOpen && !$('.head-live')) { const h = $('#main header.large'); if (h) { /* la puce apparaît au prochain rendu */ } }
}
function renderTabLive() {
  const btn = $('.tabbar button[data-t="train"]'); if (!btn) return;
  btn.classList.remove('live-on');
  renderHeadLive();
  return;
  const L = S.live, on = !!L && !ui.liveOpen;
  btn.classList.toggle('live-on', on);
  if (!on) return;
  let w = btn.querySelector('.tab-live');
  if (!w) {
    w = document.createElement('span'); w.className = 'tab-live'; w.setAttribute('aria-hidden', 'true');
    w.innerHTML = '<svg viewBox="0 0 60 36"><rect class="bg" x="1.5" y="1.5" width="57" height="33" rx="16.5" pathLength="100"/><rect class="fg" x="1.5" y="1.5" width="57" height="33" rx="16.5" pathLength="100"/></svg><b></b>';
    btn.appendChild(w);
  }
  const resting = !!L.restEnd, paused = L.restPause != null;
  let f, txt;
  if (resting) {
    const left = Math.max(0, (paused ? L.restPause : L.restEnd - Date.now()) / 1000);
    f = clamp(left / (L.restTotal || 1), 0, 1); txt = fmtClock(Math.ceil(left));
  } else {
    const X = L.exercises, done = X.filter((e) => e.sets.length && e.sets.every((s) => s.done)).length;
    f = X.length ? done / X.length : 0; txt = fmtClock((Date.now() - L.startedAt) / 1000);
  }
  w.classList.toggle('rest', resting);
  const fg = w.querySelector('.fg'); fg.style.strokeDashoffset = String(100 * (1 - f)); fg.style.opacity = f > 0.005 ? '1' : '0';
  w.querySelector('b').textContent = txt;
  btn.setAttribute('aria-label', resting ? `Repos, ${txt} restant. Rouvrir la séance` : `Séance en cours, ${txt}. Rouvrir la séance`);
}
function renderRest() {
  renderTabLive();
  const el = $('#rest'), L = S.live;
  const mini = false;
  if (!L || !ui.liveOpen || !L.restEnd) {
    document.body.classList.remove('has-mini');
    if (!el.hidden && el.dataset.mode && !reduceMotion()) {
      el.dataset.mode = ''; el.classList.remove('enter'); el.classList.add('leave');
      setTimeout(() => { if (!el.dataset.mode) { el.hidden = true; el.innerHTML = ''; el.classList.remove('leave'); } }, 280);
      return;
    }
    if (el.classList.contains('leave')) return;
    el.hidden = true; el.innerHTML = ''; el.dataset.mode = ''; return;
  }
  const resting = !!L.restEnd, paused = L.restPause != null;
  const mode = `${mini ? 'mini' : 'full'}-${resting ? 'rest' : 'run'}-${paused ? 'p' : ''}`;
  if (el.dataset.mode !== mode) {
    const appearing = !el.dataset.mode;
    el.dataset.mode = mode;
    el.className = (mini ? 'rest mini' : 'rest') + (paused ? ' paused' : '') + (appearing && !reduceMotion() ? ' enter' : '');
    const PAUSE = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1.2"/><rect x="14" y="5" width="4" height="14" rx="1.2"/></svg>';
    const PLAY = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>';
    const ctrls = `<button class="btn sm" data-a="restAdd" data-v="-15">−15</button><button class="btn sm" data-a="restAdd" data-v="15">+15</button><button class="btn sm filled" data-a="restSkip">Passer</button>`;
    if (!mini) el.innerHTML = `<div class="prog"></div><div class="in"><div class="grow"><div class="foot">${paused ? 'En pause' : 'Repos'}</div><div class="t" id="restT"></div></div>${ctrls}</div>`;
    else if (resting) el.innerHTML = `<div class="prog"></div><div class="in"><button class="mini-open" data-a="liveOpen" aria-label="Rouvrir la séance"><span class="foot">Repos · ${esc(sName(L.name))}</span><span class="t" id="restT"></span></button>${ctrls}</div>`;
    else el.innerHTML = `<div class="in"><button class="mini-open" data-a="liveOpen" aria-label="Rouvrir la séance"><span class="foot">Séance en cours</span><span class="mn">${esc(sName(L.name))}</span></button><span class="clock" id="miniClock"></span><button class="btn sm mini-x" data-a="liveCancel" aria-label="Abandonner la séance">${lineIcon('xmark', 18)}</button><button class="btn sm filled" data-a="liveOpen">Ouvrir</button></div>`;
  }
  el.hidden = false;
  document.body.classList.toggle('has-mini', mini);
  if (resting) {
    const left = Math.max(0, (paused ? L.restPause : L.restEnd - Date.now()) / 1000);
    const t = $('#restT'); if (t) t.textContent = fmtClock(Math.ceil(left));
    const pr = el.querySelector('.prog'); if (pr) pr.style.width = `${clamp((left / (L.restTotal || 1)) * 100, 0, 100)}%`;
  } else {
    const c = $('#miniClock'); if (c) c.textContent = fmtClock((Date.now() - L.startedAt) / 1000);
  }
}
let actx = null;
function unlockAudio() { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) { actx = null; } }
function beep() {
  try {
    unlockAudio();
    if (actx) {
      const t = actx.currentTime;
      [0, 0.28, 0.56].forEach((o, i) => {
        const osc = actx.createOscillator(), g = actx.createGain();
        osc.frequency.value = i === 2 ? 1320 : 880;
        g.gain.setValueAtTime(0.0001, t + o); g.gain.exponentialRampToValueAtTime(0.35, t + o + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + o + 0.2);
        osc.connect(g); g.connect(actx.destination); osc.start(t + o); osc.stop(t + o + 0.22);
      });
    }
  } catch (e) { /* son indisponible */ }
  try { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); } catch (e) { /* rien */ }
}
// ---------- Animation façon Apple : la case se réduit (ou s'ouvre) en douceur ----------
const reduceMotion = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
function morph(sel, change) {
  const before = $(sel), oldH = before ? before.offsetHeight : 0;
  change();
  const el = $(sel); if (!el || !oldH || reduceMotion()) return;
  const newH = el.offsetHeight; if (Math.abs(newH - oldH) < 2) return;
  el.classList.add(newH < oldH ? 'shrink' : 'grow');
  el.style.height = oldH + 'px'; el.style.overflow = 'hidden';
  el.getBoundingClientRect();
  el.style.transition = 'height .45s cubic-bezier(.32,.72,0,1)';
  el.style.height = newH + 'px';
  const done = () => { el.style.height = ''; el.style.overflow = ''; el.style.transition = ''; el.classList.remove('shrink', 'grow'); };
  el.addEventListener('transitionend', (ev) => { if (ev.propertyName === 'height') done(); }, { once: false });
  setTimeout(done, 700);
}

// Avancement de la séance : le contour de la pilule ⏱ se remplit au fil des exercices terminés
function drawPillRing() {
  const pill = $('.live .tpill'); if (!pill || !S.live) return;
  const X = S.live.exercises, total = X.length;
  const done = X.filter((e) => e.sets.length && e.sets.every((s) => s.done)).length;
  const f = total ? done / total : 0;
  const w = pill.clientWidth, h = pill.clientHeight; if (!w || !h) return;
  const sw = 2, x = sw / 2, rw = w - 2 * x, rh = h - 2 * x, r = rh / 2;
  const P = 2 * (rw - 2 * r) + 2 * Math.PI * r, L = P * f;
  pill.querySelectorAll('.tp-ring rect').forEach((el) => {
    el.setAttribute('x', x); el.setAttribute('y', x); el.setAttribute('width', rw); el.setAttribute('height', rh); el.setAttribute('rx', r); el.setAttribute('ry', r);
  });
  const fg = pill.querySelector('.tp-ring .fg');
  const f0 = ui.pillF != null && ui.pillF !== f ? ui.pillF : f, L0 = P * f0; ui.pillF = f;
  fg.style.strokeDashoffset = `${-(rw / 2 - r)}`; // départ en haut au centre
  fg.style.transition = 'none';
  if (f0 !== f && !reduceMotion()) { // exercice validé (ou dévalidé) : le contour avance image par image (marche aussi sur iPhone)
    if (f > f0) { pill.classList.remove('bump'); void pill.offsetWidth; pill.classList.add('bump'); }
    cancelAnimationFrame(ui.pillRaf); const t0 = performance.now(), D = 1600;
    fg.style.strokeDasharray = `${L0} ${P - L0 + 0.01}`; fg.style.opacity = L0 > 0.5 || L > 0.5 ? '1' : '0';
    const step = (t) => {
      const el = $('.live .tpill .tp-ring .fg'); if (!el) { ui.pillRaf = 0; return; }
      const k = Math.min(1, (t - t0) / D), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2, l = L0 + (L - L0) * e;
      el.style.transition = 'none'; el.style.strokeDashoffset = `${-(rw / 2 - r)}`; el.style.strokeDasharray = `${l} ${P - l + 0.01}`; el.style.opacity = l > 0.5 || L > 0.5 ? '1' : '0';
      if (k < 1) ui.pillRaf = requestAnimationFrame(step); else ui.pillRaf = 0;
    };
    ui.pillRaf = requestAnimationFrame(step);
    return;
  }
  if (ui.pillRaf) return; // animation en cours : on la laisse finir
  fg.style.strokeDasharray = `${L} ${P - L + 0.01}`;
  fg.style.opacity = f > 0.005 ? '1' : '0';
  pill.classList.toggle('full', f >= 1);
  pill.setAttribute('aria-label', `Durée de la séance, ${done} exercice${done > 1 ? 's' : ''} terminé${done > 1 ? 's' : ''} sur ${total}`);
}

// ---------- Chrono de gainage (ex. planche latérale : 30 s, change de côté, 30 s) ----------
function holdOf(e) {
  let h = e.hold, sides = e.sides;
  if (!h && S.live && S.live.dayId) { // séance lancée avant l'ajout du chrono
    const prog = S.programs.find((p) => p.id === S.live.programId), dy = prog && prog.days.find((x) => x.id === S.live.dayId);
    const t = dy && dy.exercises.find((x) => x.exId === e.exId && x.hold);
    if (t) { h = t.hold; sides = t.sides; }
  }
  return h ? { hold: h, sides: sides || 1 } : null;
}
const SWITCH_SEC = 7;
let hold = null, holdTick = null;
function speak(txt) {
  try { const u = new SpeechSynthesisUtterance(txt); u.lang = 'fr-FR'; u.rate = 1.05; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) { /* rien */ }
}
function holdStart(i, jj) {
  const e = S.live.exercises[i], h = holdOf(e); if (!h) return;
  const j = jj != null && e.sets[jj] && !e.sets[jj].done ? jj : e.sets.findIndex((s) => !s.done); if (j < 0) return;
  unlockAudio();
  if (S.live.restEnd) { S.live.restEnd = null; S.live.restPause = null; save(); renderRest(); }
  hold = { i, j, side: 1, sides: h.sides, dur: h.hold, phase: 'run', end: Date.now() + h.hold * 1000, left: 0 };
  wakeLock();
  let ov = $('#hold');
  if (!ov) { ov = document.createElement('div'); ov.id = 'hold'; document.body.appendChild(ov); }
  const ex = exById(e.exId);
  ov.innerHTML = `<div class="hold-card" role="dialog" aria-modal="true" aria-label="Chrono">
    <div class="hold-ex">${esc(ex.name)} · série ${j + 1}</div>
    <div class="hold-ring"><svg viewBox="0 0 200 200"><circle class="bg" cx="100" cy="100" r="88"/><circle class="fg" cx="100" cy="100" r="88" pathLength="1000"/></svg>
      <div class="hold-mid"><div class="hold-num" aria-live="off"></div><div class="hold-side"></div></div></div>
    <div class="hold-msg" aria-live="assertive"></div>
    <div class="hold-btns"><button class="btn" data-a="holdStop">Arrêter</button><button class="btn filled" data-a="holdPause">Pause</button></div></div>`;
  ov.hidden = false;
  requestAnimationFrame(() => ov.classList.add('on'));
  clearInterval(holdTick); holdTick = setInterval(holdUpdate, 100); holdUpdate();
}
function holdUpdate() {
  if (!hold) return;
  const ov = $('#hold'); if (!ov) return;
  const now = Date.now();
  if (hold.phase !== 'pause' && now >= hold.end) {
    if (hold.phase === 'run' && hold.side < hold.sides) {
      hold.phase = 'switch'; hold.end = now + SWITCH_SEC * 1000; beep(); speak('Change de côté');
    } else if (hold.phase === 'switch') {
      hold.side += 1; hold.phase = 'run'; hold.end = now + hold.dur * 1000; speak('Go');
    } else { holdFinish(); return; }
  }
  const total = hold.phase === 'switch' ? SWITCH_SEC : hold.dur;
  const left = hold.phase === 'pause' ? hold.left : Math.max(0, (hold.end - now) / 1000);
  ov.dataset.phase = hold.phase === 'pause' ? hold.paused : hold.phase;
  $('.hold-num', ov).textContent = Math.ceil(left - 0.001) || 0;
  $('.hold-side', ov).textContent = hold.sides > 1 ? `Côté ${hold.side} sur ${hold.sides}` : '';
  $('.hold-msg', ov).textContent = hold.phase === 'switch' || hold.paused === 'switch' && hold.phase === 'pause' ? 'Change de côté' : hold.phase === 'pause' ? 'En pause' : '';
  $('.hold-ring .fg', ov).style.strokeDashoffset = String(1000 * (1 - left / total));
  $('[data-a="holdPause"]', ov).textContent = hold.phase === 'pause' ? 'Reprendre' : 'Pause';
}
function holdClose() {
  clearInterval(holdTick); holdTick = null; hold = null;
  const ov = $('#hold'); if (ov) { ov.classList.remove('on'); setTimeout(() => { if (!hold) ov.hidden = true; }, 250); }
}
function holdFinish() {
  const { i, j } = hold;
  beep(); speak('Terminé');
  holdClose();
  const e = S.live && S.live.exercises[i]; if (!e || !e.sets[j] || e.sets[j].done) return;
  if (e.sets[j].reps === '') e.sets[j].reps = String(holdOf(e).hold);
  A.liveToggle({ dataset: { e: String(i), s: String(j) } });
  toast(`Série ${j + 1} validée`);
}

function finishWorkout() {
  const L = S.live;
  const exercises = L.exercises.map((e) => ({ exId: e.exId, sets: e.sets.filter((s) => s.done).map((s) => ({ kg: num(s.kg) || 0, reps: Math.round(num(s.reps)) || 0 })) })).filter((e) => e.sets.length);
  const prs = [];
  exercises.forEach((e) => {
    const h = exerciseHistory(e.exId); const prevBest = h.length ? Math.max(...h.map((x) => x.best)) : 0;
    if (prevBest > 0 && Math.max(...e.sets.map((s) => e1rm(s.kg, s.reps))) > prevBest + 0.01) prs.push(e.exId);
  });
  const progL = S.programs.find((x) => x.id === L.programId);
  const wasDone = progL ? doneThisWeek(progL, false).size : 0;
  const s = { id: L.id, date: dkey(new Date(L.startedAt)), startedAt: L.startedAt, duration: Math.round((Date.now() - L.startedAt) / 1000), name: L.name, programId: L.programId, dayId: L.dayId, exercises, prs };
  if (exercises.length) S.sessions.push(s);
  const newWeek = !!(exercises.length && progL && wasDone > 0 && doneThisWeek(progL, false).size === 1);
  const weekDone = !!(exercises.length && progL && progL.days.length && wasDone < progL.days.length && doneThisWeek(progL, false).size >= progL.days.length);
  S.live = null;
  try { if (wl) wl.release(); } catch (e) { /* rien */ }
  if (exercises.length && L.dayId && !reduceMotion()) ui.jdPre = L.dayId; // carte encore grise derrière le résumé
  save(true); closeAllSheets(); render();
  if (!exercises.length) { toast('Aucune série validée, rien d’enregistré'); return; }
  openSheet({
    // en fermant le résumé, la carte du jour se remplit de vert sous tes yeux puis la coche se dessine
    onClose() {
      ui.jdPre = null; const w = $('.wk-chip');
      if (w && ui.wkF != null && +w.dataset.f !== ui.wkF) { // l'anneau de la semaine avance en même temps que la carte se remplit
        w.style.setProperty('--f0', (ui.wkF * 100).toFixed(1)); w.style.setProperty('--f', (w.dataset.f * 100).toFixed(1)); ui.wkF = +w.dataset.f;
        w.classList.remove('grow'); void w.offsetWidth; w.classList.add('grow'); setTimeout(() => { w.querySelector('.wn').textContent = w.dataset.n; if (ui.wkF >= 1) w.classList.add('full'); }, 700);
      }
      const c = L.dayId && $(`.day-row.done[data-d="${L.dayId}"]`); if (!c || !c.classList.contains('jd-pre')) return; c.classList.add('just-done'); c.classList.remove('jd-pre'); }, // la classe reste : retirer le fond vert animé ferait clignoter la carte
    render: () => `${sheetHead('')}<div style="text-align:center" class="stack"><div class="logo-lock" aria-hidden="true"><i class="p1"></i><i class="p2"></i></div><h2>Séance terminée</h2><p class="muted small" style="margin:0">${esc(sName(s.name))}</p></div>
      <div class="card"><div class="grid2"><div class="metric"><span class="k">Durée</span><span class="v">${fmtDur(s.duration)}</span></div><div class="metric"><span class="k">Volume</span><span class="v">${nf(sessionVolume(s))}<small>kg</small></span></div></div>
      ${weekDone ? `<div class="row"><span class="pill pr" style="background:var(--green);color:#fff">Semaine terminée</span><span class="small">${progL.days.length} séances sur ${progL.days.length}, bravo !</span></div>` : ''}
      ${newWeek ? `<div class="row"><span class="pill pr" style="background:var(--blue);color:#fff">Nouvelle semaine</span><span class="small">C’est reparti : le compteur repart à zéro.</span></div>` : ''}
      ${prs.length ? `<div class="row"><span class="pill pr">Record</span><span class="small">${prs.map((id) => esc(exById(id).name)).join(', ')}</span></div>` : ''}</div>
      <button class="btn filled block" data-a="closeSheet">OK</button>`,
  });
  haptic();
  if (prs.length || weekDone) setTimeout(celebrate, 280);
}

// ---------- Fenêtres métier ----------
function exSearchSheet({ title, onPick = null }) {
  openSheet({
    query: '', muscle: 'Tous', onPick,
    results() {
      const q = norm(this.query.trim());
      const list = allExercises().filter((e) => (this.muscle === 'Tous' || e.muscle === this.muscle) && (!q || norm(e.name).includes(q)));
      if (!list.length) return '<div class="empty">Aucun exercice trouvé.</div>';
      if (this.onPick) return `<div class="group">${list.map((e) => cell({ a: 'pick', data: `data-id="${e.id}"`, t: esc(e.name), s: `${esc(e.muscle)} · ${esc(e.equip)}`, chev: false })).join('')}</div>`;
      const withH = list.map((e) => ({ e, h: exerciseHistory(e.id) })).sort((a, b) => b.h.length - a.h.length);
      return `<div class="group">${withH.map(({ e, h }) => cell({ a: 'exOpen', data: `data-id="${e.id}"`, t: esc(e.name), s: esc(e.muscle), v: h.length ? `${nf(Math.max(...h.map((x) => x.best)), 1)} kg` : '' })).join('')}</div><div class="section-f">À droite : ton 1RM estimé, la charge max théorique sur 1 répétition.</div>`;
    },
    render() {
      return `${sheetHead(title, '<button class="link b" data-a="exCreate">Créer</button>')}<input type="search" id="pick-q" placeholder="Rechercher" value="${esc(this.query)}" data-in="pickerQuery" aria-label="Rechercher un exercice">
        <div class="chips">${['Tous'].concat(MUSCLES).map((m) => `<button class="chip ${this.muscle === m ? 'on' : ''}" data-a="pickMuscle" data-v="${m}">${m}</button>`).join('')}</div><div id="pickRes">${this.results()}</div>`;
    },
  });
}
function exCreateSheet() {
  openSheet({
    render: () => `${sheetHead('Nouvel exercice')}<form class="stack" data-submit="exCreate"><div class="field"><label for="exn">Nom</label><input type="text" id="exn" name="name" required placeholder="Ex. : Rowing machine"></div>
      <div class="grid2"><div class="field"><label for="exm">Muscle</label><select id="exm" name="muscle">${MUSCLES.map((m) => `<option>${m}</option>`).join('')}</select></div>
      <div class="field"><label for="exe">Matériel</label><select id="exe" name="equip">${['Machine', 'Poulie', 'Haltères', 'Barre', 'Poids du corps', 'Accessoire'].map((m) => `<option>${m}</option>`).join('')}</select></div></div>
      <button class="btn filled block" type="submit">Créer</button></form>`,
  });
}
function exSheet(id) {
  const ex = exById(id), h = exerciseHistory(id);
  const best = h.reduce((a, x) => Math.max(a, x.best), 0);
  const heaviest = h.flatMap((x) => x.sets).reduce((a, s) => Math.max(a, s.kg), 0);
  openSheet({
    exId: id,
    render: () => `${sheetHead(esc(ex.name))}
      <div class="card"><div class="grid2"><div class="metric"><span class="k">1RM estimé</span><span class="v">${best ? nf(best, 1) : '—'}<small>kg</small></span></div><div class="metric"><span class="k">Plus lourd</span><span class="v">${heaviest ? nf(heaviest, 2) : '—'}<small>kg</small></span></div></div>
      ${lineChart(h.map((x) => ({ x: x.startedAt, y: x.best })), 'kg')}</div>
      ${h.length ? `<div class="section"><div class="section-h">Dernières séances</div><div class="group">${h.slice().reverse().slice(0, 8).map((x) => cell({ t: fmtShort(x.date), s: x.sets.map((s) => `${nf(s.kg, 2)}×${s.reps}`).join(' · '), chev: false })).join('')}</div></div>` : ''}
      <button class="btn tinted block" data-a="platesFrom" data-kg="${heaviest || 60}">Disques à charger</button>
      ${ex.custom ? '<button class="btn red block" data-a="exDelete">Supprimer cet exercice</button>' : ''}`,
  });
}
function platesFor(total, bar) {
  let side = (total - bar) / 2; const out = [];
  if (side < 0) return { out, rest: 0 };
  [25, 20, 15, 10, 5, 2.5, 1.25].forEach((p) => { while (side >= p - 1e-9) { out.push(p); side -= p; } });
  return { out, rest: Math.round(side * 2 * 100) / 100 };
}
function platesSheet(kg) {
  openSheet({
    kg: kg || 60, bar: S.settings.bar,
    result() {
      if (this.kg < this.bar) return `<div class="empty" style="text-align:center">La barre seule pèse déjà ${this.bar} kg.</div>`;
      const { out, rest } = platesFor(this.kg, this.bar);
      const pl = (p) => `<span class="plate k${String(p).replace('.', '-')}">${nf(p, 2)}</span>`;
      return `<div class="barbell" aria-hidden="true"><span class="sleeve"></span>${out.slice().reverse().map(pl).join('')}<span class="shaft"></span>${out.map(pl).join('')}<span class="sleeve"></span></div>
        <div style="text-align:center"><div class="foot">De chaque côté</div><div class="metric" style="align-items:center"><span class="v" style="font-size:28px">${out.length ? out.map((p) => nf(p, 2)).join(' + ') + ' kg' : 'Barre seule'}</span></div>${rest > 0 ? `<div class="foot" style="color:var(--red)">Il manque ${nf(rest, 2)} kg pour tomber juste.</div>` : ''}</div>`;
    },
    render() {
      return `${sheetHead('Disques à charger')}<div class="form-group"><div class="fr"><label for="pl-kg">Charge totale</label><input type="text" inputmode="decimal" id="pl-kg" value="${nf(this.kg, 2)}" data-in="plateKg"><span class="u">kg</span></div>
        <div class="fr"><label for="pl-bar">Barre</label><select id="pl-bar" data-change="plateBar" style="width:auto;background:transparent">${[20, 15, 10].map((v) => `<option value="${v}" ${this.bar === v ? 'selected' : ''}>${v} kg</option>`).join('')}</select></div></div>
        <div id="plRes">${this.result()}</div>`;
    },
  });
}
function daySheet(dayId) {
  openSheet({
    dayId,
    get dy() { const p = activeProgram(); return p && p.days.find((d) => d.id === this.dayId); },
    render() {
      const dy = this.dy; if (!dy) return sheetHead('');
      return `${sheetHead(esc(sName(dy.name)), '<button class="link b" data-a="dayEdit">Modifier</button>')}
        <div class="day-pills">${groupAbs(dy.exercises, (e) => `<button class="cell day-row ex-row" data-a="exNotes" data-x="${e.exId}">${exIcon(exById(e.exId))}<span class="main"><span class="t">${esc(exById(e.exId).name)}</span>${notesFor(e.exId)[0] ? `<span class="s ex-row-note">${esc(notesFor(e.exId)[0].text)}</span>` : ''}</span><span class="row-note${notesFor(e.exId).length ? ' has' : ''}">${ICON.note}${notesFor(e.exId).length ? `<b>${notesFor(e.exId).length}</b>` : ''}</span></button>`) || '<div class="empty">Aucun exercice.</div>'}</div>
        <button class="btn filled block" data-a="startWorkout" data-p="${activeProgram().id}" data-d="${dy.id}">${ICON.play} Commencer</button>`;
    },
  });
}
function dayEditSheet(dayId) {
  const progId = activeProgram().id;
  openSheet({
    progId, dayId,
    get prog() { return S.programs.find((p) => p.id === this.progId); },
    get dy() { const p = this.prog; return p && p.days.find((d) => d.id === this.dayId); },
    onClose() { render(); const under = topSheet(); if (under) paintSheet(under); },
    render() {
      const dy = this.dy; if (!dy) return sheetHead('Journée supprimée');
      const rows = dy.exercises.map((e, i) => `<div class="section"><div class="row" style="padding:0 4px"><b class="grow">${esc(exById(e.exId).name)}</b>
          <button class="icon-btn plain" data-a="dayMove" data-i="${i}" data-v="-1" aria-label="Monter" ${i === 0 ? 'disabled style="opacity:.3"' : ''}>${ICON.up}</button>
          <button class="icon-btn plain" data-a="dayMove" data-i="${i}" data-v="1" aria-label="Descendre" style="transform:rotate(180deg);${i === dy.exercises.length - 1 ? 'opacity:.3' : ''}" ${i === dy.exercises.length - 1 ? 'disabled' : ''}>${ICON.up}</button>
          <button class="icon-btn plain" data-a="dayExDel" data-i="${i}" aria-label="Retirer" style="color:var(--red)">${ICON.x}</button></div>
        <div class="form-group">
          <div class="fr"><label for="de-${i}-s">Séries</label><input type="text" inputmode="numeric" id="de-${i}-s" value="${e.sets}" data-in="dayEx" data-i="${i}" data-f="sets"></div>
          <div class="fr"><label for="de-${i}-r">Répétitions</label><input type="text" id="de-${i}-r" value="${esc(e.reps)}" data-in="dayEx" data-i="${i}" data-f="reps"></div>
          <div class="fr"><label for="de-${i}-k">Charge cible</label><input type="text" inputmode="decimal" id="de-${i}-k" value="${e.kg ? nf(e.kg, 2) : ''}" placeholder="—" data-in="dayEx" data-i="${i}" data-f="kg"><span class="u">kg</span></div>
          <div class="fr"><label for="de-${i}-t">Repos</label><input type="text" inputmode="numeric" id="de-${i}-t" value="${e.rest}" data-in="dayEx" data-i="${i}" data-f="rest"><span class="u">s</span></div>
          <div class="fr"><label for="de-${i}-n">Note</label><input type="text" id="de-${i}-n" value="${esc(e.note || '')}" placeholder="1-2 RIR…" data-in="dayEx" data-i="${i}" data-f="note" style="flex-basis:190px"></div>
        </div></div>`).join('');
      return `${sheetHead('Modifier', '<button class="link b" data-a="closeSheet">OK</button>')}
        <div class="form-group"><div class="fr"><label for="day-name">Nom</label><input type="text" id="day-name" value="${esc(dy.name)}" data-in="dayName" style="flex-basis:200px"></div>
        <div class="fr"><label for="day-wd">Jour</label><select id="day-wd" data-change="dayWd" style="width:auto;background:transparent">${['Aucun', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'].map((n, v) => `<option value="${v}" ${Number(dy.weekday || 0) === v ? 'selected' : ''}>${n}</option>`).join('')}</select></div></div>
        ${rows}
        <button class="btn tinted block" data-a="dayExAdd">Ajouter un exercice</button>
        <button class="btn red block" data-a="dayDelete">Supprimer la journée</button>`;
    },
  });
}
function programsSheet() {
  openSheet({
    render: () => `${sheetHead('Programmes')}<div class="group">${S.programs.map((p) => cell({ a: 'progPick', data: `data-id="${p.id}"`, t: esc(p.name), s: `${p.days.length} jour${p.days.length > 1 ? 's' : ''}${p.coach ? ' · envoyé par ton coach' : ''}`, v: p.id === (activeProgram() || {}).id ? `<span style="color:var(--blue)">${ICON.check.replace('<svg', '<svg width="18" height="18"')}</span>` : '', chev: false })).join('')}<button class="cell center" data-a="progNew">Nouveau programme</button></div>
      ${activeProgram() ? `<div class="group">${cell({ a: 'progRename', t: 'Renommer le programme actif' })}<button class="cell danger" data-a="progDelete">Supprimer le programme actif</button></div>` : ''}`,
  });
}
function textSheet({ title, label, value = '', onOk }) {
  openSheet({
    onOk,
    render: () => `${sheetHead(title)}<form class="stack" data-submit="textSheet"><div class="field"><label for="ts-v">${label}</label><input type="text" id="ts-v" name="v" value="${esc(value)}" required></div><button class="btn filled block" type="submit">Enregistrer</button></form>`,
    after: (el) => setTimeout(() => { const i = el.querySelector('#ts-v'); if (i) i.focus(); }, 300),
  });
}
function sessionSheet(id) {
  const s = S.sessions.find((x) => x.id === id); if (!s) return;
  openSheet({
    sid: id,
    render: () => `${sheetHead(esc(sName(s.name)))}<div class="foot" style="text-align:center;margin-top:-10px">${cap(fmtDay(s.date))}${s.duration ? ' · ' + fmtDur(s.duration) : ''} · ${nf(sessionVolume(s))} kg soulevés</div>
      ${s.exercises.map((e) => `<div class="section"><div class="section-h">${esc(exById(e.exId).name)}${(s.prs || []).includes(e.exId) ? ' · record' : ''}</div><div class="group">${e.sets.map((st, i) => cell({ t: `Série ${i + 1}`, v: `${nf(st.kg, 2)} kg × ${st.reps}`, chev: false })).join('')}</div></div>`).join('')}
      <button class="btn red block" data-a="sessionDel">Supprimer cette séance</button>`,
  });
}
function settingsSheet() {
  openSheet({
    render: () => `${sheetHead('Réglages')}
      <div class="group">${cell({ a: 'menuFree', t: 'Séance libre' })}${cell({ a: 'menuLib', t: 'Exercices et records' })}${cell({ a: 'menuProgs', t: 'Programmes' })}${activeProgram() ? cell({ a: 'menuDayAdd', t: 'Ajouter une journée' }) : ''}</div>
      <div class="section"><div class="section-h">Séance</div><div class="form-group">
        <div class="fr"><label for="s-rest">Repos par défaut</label><select id="s-rest" data-change="setting" data-k="rest" style="width:auto;background:transparent">${[45, 60, 90, 120, 150, 180, 240].map((v) => `<option value="${v}" ${S.settings.rest === v ? 'selected' : ''}>${fmtRest(v)}</option>`).join('')}</select></div>
        <div class="fr"><label for="s-bar">Barre</label><select id="s-bar" data-change="setting" data-k="bar" style="width:auto;background:transparent">${[20, 15, 10].map((v) => `<option value="${v}" ${S.settings.bar === v ? 'selected' : ''}>${v} kg</option>`).join('')}</select></div></div></div>
      <div class="section"><div class="section-h">Notifications</div><div class="form-group">
        <div class="fr"><label for="s-push">Notifier la fin du repos</label><input type="checkbox" class="switch" id="s-push" data-change="pushToggle" ${pushOn() ? 'checked' : ''}></div></div>
        ${pushOn() ? `<div class="group" style="margin-top:8px">${cell({ a: 'pushTest', t: '<span style="color:var(--blue)">Tester (notif dans 5 s)</span>', chev: false })}</div>` : ''}
        <div class="section-f">Une notification HusoFit arrive à la fin de chaque repos, même téléphone verrouillé.</div></div>
      <div class="section"><div class="section-h">Minuteur iPhone</div><div class="form-group">
        <div class="fr"><label for="s-ios">Utiliser le minuteur de l’iPhone</label><input type="checkbox" class="switch" id="s-ios" data-change="iosTimer" ${S.settings.iosTimer ? 'checked' : ''}></div></div>
        <div class="group" style="margin-top:8px">${cell({ a: 'timerGuide', t: 'Créer le raccourci (une seule fois)' })}</div>
        <div class="section-f">Le repos s’affiche dans la Dynamic Island et l’iPhone sonne quand c’est le moment de reprendre, même verrouillé.</div></div>
      <div class="section"><div class="section-h">Apparence</div><div class="segment">${[['auto', 'Auto'], ['light', 'Clair'], ['dark', 'Sombre']].map(([v, n]) => `<button class="${S.settings.theme === v ? 'on' : ''}" data-a="theme" data-v="${v}">${n}</button>`).join('')}</div>
        <div class="accents" role="radiogroup" aria-label="Couleur principale">${ACCENTS.map((a) => `<button class="sw${(S.settings.accent || 'blue') === a.id ? ' on' : ''}" role="radio" aria-checked="${(S.settings.accent || 'blue') === a.id}" aria-label="${a.name}" data-a="accent" data-v="${a.id}" style="--c:${a.light};--cd:${a.dark}"></button>`).join('')}</div></div>
      <div class="section"><div class="section-h">Coach IA</div><div class="group">${cell({ a: 'aiSummary', t: '<span style="color:var(--blue)">Copier pour mon coach IA</span>', chev: false })}</div>
        <div class="section-f">Copie un résumé de tes mesures, de ton programme et de tes séances. Colle-le dans Claude pour demander conseil.</div></div>
      <div class="section"><div class="section-h">Sauvegarde</div><div class="group">${cell({ a: 'exportData', t: '<span style="color:var(--blue)">Exporter mes données</span>', chev: false })}<label class="cell" style="cursor:pointer"><span class="main"><span class="t" style="color:var(--blue)">Importer une sauvegarde</span></span><input class="vh" type="file" accept="application/json,.json" data-change="importData"></label></div>
        <div class="section-f">Tes données restent sur cet iPhone. Exporte-les de temps en temps vers Fichiers ou iCloud Drive.</div></div>
      <div class="group"><button class="cell danger" data-a="wipe">Effacer toutes les données</button></div>
      <div class="section-f" style="text-align:center">HusoFit · version ${APP_VERSION.replace('husofit-v', '')}</div>`,
  });
}

// ---------- Notifications HusoFit (fin du repos) ----------
// Un petit serveur (dossier push/) envoie la notif au bon moment, même appli fermée.
const PUSH_URL = 'https://husofit-push.husofit.workers.dev';
let pushAt = null;
const pushOn = () => !!(PUSH_URL && S.settings.push && S.pushSub);
function pushPost(path, body) {
  return fetch(PUSH_URL + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), keepalive: true });
}
// Appelée à chaque sauvegarde : (re)programme ou annule la notif si l'heure de fin du repos a changé.
function pushSync() {
  if (!pushOn()) return;
  const at = S.live && S.live.restEnd && S.live.restPause == null ? S.live.restEnd : null;
  if (at === pushAt) return;
  pushAt = at;
  if (!at) { pushPost('/cancel', { endpoint: S.pushSub.endpoint }).catch(() => {}); return; }
  let body = 'C’est reparti !';
  for (const e of S.live.exercises) {
    const k = e.sets.findIndex((s) => !s.done);
    if (k >= 0) { body = `${exById(e.exId).name} · série ${k + 1}`; break; }
  }
  pushPost('/schedule', { sub: S.pushSub, at, title: 'Repos terminé', body }).catch(() => {});
}
const keyBytes = (str) => Uint8Array.from(atob(str.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (str.length % 4)) % 4)), (c) => c.charCodeAt(0));
async function pushEnable() {
  if (!PUSH_URL) { toast('Le serveur de notifications n’est pas encore installé'); return false; }
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) { toast('Ouvre HusoFit depuis l’écran d’accueil pour activer les notifications'); return false; }
  // iOS veut la demande d'autorisation tout de suite après le toucher
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') { toast('Notifications refusées : autorise-les dans Réglages › Notifications › HusoFit'); return false; }
  try {
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      const { key } = await (await fetch(PUSH_URL + '/key')).json();
      sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(key) });
    }
    S.pushSub = sub.toJSON(); S.settings.push = true; pushAt = null; save();
    return true;
  } catch (e) { toast('Impossible d’activer les notifications, réessaie avec du réseau'); return false; }
}
// Au lancement : garde l'abonnement à jour (iOS peut le renouveler)
async function pushRefresh() {
  if (!PUSH_URL || !S.settings.push || !('serviceWorker' in navigator)) return;
  try {
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (!sub) { S.settings.push = false; S.pushSub = null; save(); return; }
    if (!S.pushSub || S.pushSub.endpoint !== sub.endpoint) { S.pushSub = sub.toJSON(); pushAt = null; save(); }
  } catch (e) { /* rien */ }
}

// Lance le raccourci « HusoFit Repos » qui démarre le minuteur de l'iPhone (Dynamic Island + sonnerie)
const SHORTCUT = 'HusoFit Repos';
function runIosTimer(sec) {
  try { window.location.href = `shortcuts://run-shortcut?name=${encodeURIComponent(SHORTCUT)}&input=text&text=${Math.round(sec)}`; } catch (e) { toast('Impossible d’ouvrir Raccourcis'); }
}
function timerGuideSheet() {
  const step = (n, html) => `<div class="cell" style="align-items:flex-start"><span class="badge blue" style="border-radius:50%;width:26px;height:26px">${n}</span><span class="main"><span class="t" style="display:block">${html}</span></span></div>`;
  openSheet({
    render: () => `${sheetHead('Minuteur iPhone')}
      <p class="muted small" style="margin:0">À faire une seule fois. Ensuite, chaque série validée lance le minuteur de l’iPhone : il s’affiche dans la Dynamic Island et sonne à la fin du repos, même téléphone verrouillé.</p>
      <div class="group">
        ${step(1, 'Ouvre l’appli <b>Raccourcis</b> et touche <b>+</b> en haut à droite.')}
        ${step(2, 'Touche le nom en haut et renomme le raccourci exactement <b>HusoFit Repos</b>.')}
        ${step(3, 'Touche <b>Ajouter une action</b>, cherche <b>Démarrer le minuteur</b> et ajoute-la.')}
        ${step(4, 'Touche le chiffre (<b>30</b>), puis choisis <b>Entrée du raccourci</b>.')}
        ${step(5, 'Touche <b>minutes</b> et choisis <b>secondes</b>. Touche <b>OK</b>.')}
      </div>
      <button class="btn tinted block" data-a="timerTest">Tester (10 secondes)</button>
      <div class="section-f">Après chaque série, l’iPhone passe une seconde par Raccourcis : glisse la barre du bas vers la droite pour revenir sur HusoFit. La première fois, iOS te demande l’autorisation : touche « Autoriser ».</div>`,
  });
}

function applyTheme() {
  const t = S.settings.theme;
  if (t === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', t);
  const dark = t === 'dark' || (t === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  const m = $('meta[name="theme-color"]'); if (m) m.setAttribute('content', dark ? '#121212' : '#f2f2f2');
  const ac = ACCENTS.find((a) => a.id === (S.settings.accent || 'blue')) || ACCENTS[0];
  if (ac.id !== 'blue') document.documentElement.style.setProperty('--blue', dark ? ac.dark : ac.light);
  else document.documentElement.style.removeProperty('--blue');
  document.documentElement.setAttribute('data-accent', ac.id);
}
// Couleurs principales au choix (teintes système d'Apple, version claire / sombre)
const ACCENTS = [
  { id: 'blue', name: 'Bleu', light: '#3570d4', dark: '#417cda' },
  { id: 'indigo', name: 'Indigo', light: '#5856d6', dark: '#5e5ce6' },
  { id: 'orange', name: 'Orange', light: '#ff9500', dark: '#ff9f0a' },
  { id: 'pink', name: 'Rose', light: '#ff2d55', dark: '#ff375f' },
  { id: 'teal', name: 'Bleu canard', light: '#0a84a0', dark: '#40c8e0' },
];

// ---------- Actions ----------
const A = {
  tab(el) { ui.tab = el.dataset.t; render(); window.scrollTo(0, 0); },
  closeSheet() { closeSheet(); },
  confirmOk() { const c = topSheet(); closeSheet(); c.onOk(); },
  settings() { settingsSheet(); },
  moreMenu() {
    const row = (a, ic, t) => `<button class="cell day-row" data-a="${a}"><span class="line-ic">${ic}</span><span class="main"><span class="t">${t}</span></span><span class="chev">${ICON.chev}</span></button>`;
    openSheet({ render: () => `${sheetHead('Plus')}<div class="day-pills">
      ${row('menuFree', ICON.play, 'Séance libre')}
      ${row('menuLib', ICON.trophy, 'Exercices et records')}
      ${row('menuProgs', ICON.list, 'Programmes')}
      ${activeProgram() ? row('menuDayAdd', lineIcon('plus', 22), 'Ajouter une journée') : ''}
    </div>` });
  },
  menuFree() { closeSheet(); unlockAudio(); startWorkout(null, null); },
  menuLib() { closeSheet(); exSearchSheet({ title: 'Exercices' }); },
  menuProgs() { closeSheet(); programsSheet(); },
  menuDayAdd() { closeSheet(); A.dayAdd(); },
  swipeDel(el) { swipeDelete(el.closest('.swipe')); },
  timerGuide() { timerGuideSheet(); },
  pushTest() {
    if (!pushOn()) return;
    pushPost('/schedule', { sub: S.pushSub, at: Date.now() + 5000, title: 'Repos terminé', body: 'Test réussi, c’est reparti !' })
      .then((r) => toast(r.ok ? 'Verrouille ton iPhone, la notif arrive dans 5 s' : 'Le serveur a refusé, réessaie'))
      .catch(() => toast('Pas de réseau'));
  },
  timerTest() { if (!S.settings.iosTimer) { S.settings.iosTimer = true; save(); } runIosTimer(10); },

  startWorkout(el) { unlockAudio(); startWorkout(el.dataset.p, el.dataset.d); },
  startFree() { unlockAudio(); startWorkout(null, null); },
  liveOpen(el) {
    const bar = $('#rest'), r = bar && !bar.hidden && bar.classList.contains('mini') ? bar.getBoundingClientRect() : null;
    ui.liveOpen = true; render(); wakeLock();
    if (r) liveGrowFrom(r);
  },
  liveMin() { liveShrink($('.live')); },
  liveToggle(el) {
    unlockAudio();
    const L = S.live, e = L.exercises[+el.dataset.e], j = +el.dataset.s, s = e.sets[j];
    if (s.done) { s.done = false; save(); renderLive(); const t = $(`.live [data-a="liveToggle"][data-e="${el.dataset.e}"][data-s="${j}"]`); if (t) t.classList.add('unjust'); return; }
    const prev = (lastSetsFor(e.exId) || [])[j];
    if (s.kg === '') s.kg = suggestKg(e, j);
    if (s.reps === '') s.reps = prev ? String(prev.reps) : j > 0 && e.sets[j - 1].reps !== '' ? e.sets[j - 1].reps : (e.repsT || '');
    if (!(num(s.reps) > 0)) { s.reps = ''; toast('Indique le nombre de répétitions'); const i = $(`#ls-${el.dataset.e}-${j}-reps`); if (i) i.focus(); return; }
    if (s.kg === '') s.kg = '0';
    s.done = true; haptic();
    // Record battu pendant la séance ?
    if (!e.prShown && num(s.kg) > 0) {
      const h = exerciseHistory(e.exId), best = h.length ? Math.max(...h.map((x) => x.best)) : 0;
      if (best > 0 && e1rm(num(s.kg), Math.round(num(s.reps))) > best + 0.01) { e.prShown = true; setTimeout(() => { celebrate(); toast(`Record battu : ${exById(e.exId).name}`); }, 120); }
    }
    // En circuit : pas de repos entre les exercices d'un même tour, le repos part à la fin du tour
    const circ = absCircuitOf(+el.dataset.e);
    const tourLeft = circ && circ.some((i) => L.exercises[i].sets[j] && !L.exercises[i].sets[j].done);
    if (tourLeft) { L.restEnd = null; }
    else { L.restTotal = e.rest; L.restEnd = Date.now() + e.rest * 1000; L.restPause = null; }
    if (!circ && e.sets.every((x) => x.done)) {
      e.collapsed = true; save();
      morph(`.live [data-ex="${el.dataset.e}"]`, renderLive);
    } else {
      save(); renderLive();
      const t = $(`.live [data-a="liveToggle"][data-e="${el.dataset.e}"][data-s="${j}"]`); if (t) t.classList.add('just');
    }
    if (!tourLeft && S.settings.iosTimer) runIosTimer(e.rest);
  },
  holdStart(el) { holdStart(+el.dataset.e, el.dataset.s != null ? +el.dataset.s : undefined); },
  // Valide les 3 exercices du tour d'un coup, puis lance le repos
  tourDone(el) {
    unlockAudio();
    const L = S.live, k = +el.dataset.k, c = absCircuitOf(+el.dataset.e) || [+el.dataset.e];
    for (const i of c) {
      const e = L.exercises[i], s = e.sets[k]; if (!s || s.done) continue;
      const prev = (lastSetsFor(e.exId) || [])[k];
      if (s.kg === '') s.kg = suggestKg(e, k);
      if (s.reps === '') s.reps = prev ? String(prev.reps) : k > 0 && e.sets[k - 1].reps !== '' ? e.sets[k - 1].reps : (e.repsT || '');
      if (!(num(s.reps) > 0)) { s.reps = ''; save(); renderLive(); toast(`Indique les reps de ${exById(e.exId).name}`); const f = $(`#ls-${i}-${k}-reps`); if (f) f.focus(); return; }
      if (s.kg === '') s.kg = '0';
    }
    c.forEach((i) => { const s = L.exercises[i].sets[k]; if (s) s.done = true; }); haptic();
    const e = L.exercises[c[c.length - 1]];
    L.restTotal = e.rest; L.restEnd = Date.now() + e.rest * 1000; L.restPause = null;
    const allDone = c.length > 1 && c.every((i) => L.exercises[i].sets.every((st) => st.done));
    if (allDone && L.absOpen) delete L.absOpen[c[0]];
    save(); morph(allDone ? `.live [data-absg="${c[0]}"]` : `.live [data-tour="${c[0]}-${k}"]`, renderLive);
    if (S.settings.iosTimer) runIosTimer(e.rest);
  },
  tourUndo(el) { const k = +el.dataset.k; (absCircuitOf(+el.dataset.e) || []).forEach((i) => { const s = S.live.exercises[i].sets[k]; if (s) s.done = false; }); if (ui.tourOpen) delete ui.tourOpen[`${el.dataset.e}-${k}`]; save(); renderLive(); },
  tourOpen(el) { ui.tourOpen = ui.tourOpen || {}; ui.tourOpen[el.dataset.k] = !ui.tourOpen[el.dataset.k]; morph(`.live [data-tour="${el.dataset.k}"]`, renderLive); },
  tourAdd(el) { const c = absCircuitOf(+el.dataset.e) || [+el.dataset.e]; c.forEach((i) => S.live.exercises[i].sets.push({ kg: '', reps: '', done: false })); save(); renderLive(); },
  holdStop() { holdClose(); },
  holdAdd(el) {
    if (!hold) return; const d = Number(el.dataset.v);
    if (hold.phase === 'pause') hold.left = Math.max(1, hold.left + d);
    else hold.end = Math.max(Date.now() + 1000, hold.end + d * 1000);
    if (hold.phase !== 'switch' && hold.paused !== 'switch') hold.dur = Math.max(hold.dur, Math.ceil(hold.phase === 'pause' ? hold.left : (hold.end - Date.now()) / 1000));
    holdUpdate();
  },
  // Passe directement à l'étape suivante (côté suivant ou fin)
  holdSkip() { if (!hold) return; if (hold.phase === 'pause') { hold.phase = hold.paused; } hold.end = Date.now(); holdUpdate(); },
  holdPause() {
    if (!hold) return;
    if (hold.phase === 'pause') { hold.phase = hold.paused; hold.end = Date.now() + hold.left * 1000; }
    else { hold.left = Math.max(0, (hold.end - Date.now()) / 1000); hold.paused = hold.phase; hold.phase = 'pause'; }
    holdUpdate();
  },
  absExpand(el) { S.live.absOpen = { ...(S.live.absOpen || {}), [el.dataset.e]: true }; save(); morph(`.live [data-absg="${el.dataset.e}"]`, renderLive); },
  absCollapse(el) { if (S.live.absOpen) delete S.live.absOpen[el.dataset.e]; save(); morph(`.live [data-absg="${el.dataset.e}"]`, renderLive); },
  liveExpand(el) { S.live.exercises[+el.dataset.e].collapsed = false; save(); morph(`.live [data-ex="${el.dataset.e}"]`, renderLive); },
  liveCollapse(el) { S.live.exercises[+el.dataset.e].collapsed = true; save(); morph(`.live [data-ex="${el.dataset.e}"]`, renderLive); },
  exHist(el) { exHistSheet(+el.dataset.e); },
  liveAddSet(el) { const e = S.live.exercises[+el.dataset.e]; e.sets.push({ kg: '', reps: '', done: false }); e.collapsed = false; save(); renderLive(); },
  liveDelSet(el) { const e = S.live.exercises[+el.dataset.e]; if (e.sets.length > 1) e.sets.pop(); save(); if (sheets.length) closeSheet(); renderLive(); },
  liveRemoveEx(el) {
    const i = +el.dataset.e, e = S.live.exercises[i];
    const go = () => { S.live.exercises.splice(i, 1); save(); closeAllSheets(); renderLive(); };
    if (e.sets.some((s) => s.done)) confirmSheet({ title: `Retirer ${esc(exById(e.exId).name)} ?`, text: 'Les séries validées seront perdues.', ok: 'Retirer', onOk: go }); else go();
  },
  liveAddEx() { exSearchSheet({ title: 'Exercice', onPick: (id) => { S.live.exercises.push(mkLiveEx(id, null)); save(); renderLive(); setTimeout(() => { const l = $('.live'); if (l) l.scrollTo({ top: l.scrollHeight, behavior: 'smooth' }); }, 50); } }); },
  liveFinish() {
    const done = S.live.exercises.reduce((a, e) => a + e.sets.filter((s) => s.done).length, 0);
    const total = S.live.exercises.reduce((a, e) => a + e.sets.length, 0);
    openSheet({ render: () => `${sheetHead('')}<div style="text-align:center" class="stack"><h2>Terminer la séance ?</h2><p class="muted small" style="margin:0">${done} série${done > 1 ? 's' : ''} validée${done > 1 ? 's' : ''} sur ${total}. Seules les séries validées sont enregistrées.</p></div><div class="stack"><button class="btn filled block" data-a="liveSave">Terminer</button><button class="btn block" data-a="closeSheet">Continuer la séance</button></div>` });
  },
  liveSave() { finishWorkout(); },
  liveCancel() { confirmSheet({ title: 'Abandonner la séance ?', text: 'Rien ne sera enregistré.', ok: 'Abandonner', onOk: () => { S.live = null; save(); render(); } }); },
  restPause() {
    const L = S.live; if (!L || !L.restEnd) return;
    if (L.restPause != null) { L.restEnd = Date.now() + L.restPause; L.restPause = null; }
    else L.restPause = Math.max(1000, L.restEnd - Date.now());
    save(); renderRest();
  },
  restAdd(el) { const L = S.live; if (!L || !L.restEnd) return; const d = Number(el.dataset.v); if (L.restPause != null) { L.restPause = Math.max(1000, L.restPause + d * 1000); L.restEnd = Date.now() + L.restPause; L.restTotal = Math.max(L.restTotal + d, 1); save(); renderRest(); return; } L.restEnd += d * 1000; L.restTotal = Math.max(L.restTotal + d, 1); if (L.restEnd <= Date.now()) L.restEnd = null; save(); renderRest(); },
  restSkip() { if (S.live) { S.live.restEnd = null; S.live.restPause = null; save(); } renderRest(); },
  platesLive(el) { const e = S.live.exercises[+el.dataset.e]; const f = e.sets.filter((s) => s.kg !== '').pop(); const p = lastSetsFor(e.exId); platesSheet(f ? num(f.kg) : e.kg || (p ? p[0].kg : 60)); },
  platesFrom(el) { platesSheet(num(el.dataset.kg)); },

  dayOpen(el) {
    // la carte s'agrandit sur place (les autres séances se décalent) ; un second appui la referme
    const id = el.dataset.d, acc = el.closest('.day-acc'); if (!acc) { daySheet(id); return; }
    const open = ui.dayOpenId !== id; ui.dayOpenId = open ? id : null;
    document.querySelectorAll('.day-acc').forEach((a) => { const on = open && a === acc; a.classList.toggle('open', on); const b = a.querySelector('.day-row'); if (b) b.setAttribute('aria-expanded', on); });
    if (open && !reduceMotion()) setTimeout(() => { const r = acc.getBoundingClientRect(), bot = window.innerHeight - 100; if (r.bottom > bot) window.scrollBy({ top: Math.min(r.bottom - bot, r.top - 80), behavior: 'smooth' }); }, 380);
  },
  dayEditId(el) { dayEditSheet(el.dataset.d); },
  dayEdit() { dayEditSheet(topSheet().dayId); },
  dayAdd() { const p = activeProgram(); if (!p) return; const d = { id: uid(), name: `Jour ${p.days.length + 1}`, exercises: [] }; p.days.push(d); save(); render(); dayEditSheet(d.id); },
  dayMove(el) { const c = topSheet(), ex = c.dy.exercises, i = +el.dataset.i, j = i + Number(el.dataset.v); if (j < 0 || j >= ex.length) return; [ex[i], ex[j]] = [ex[j], ex[i]]; save(); paintSheet(c); },
  dayExDel(el) { const c = topSheet(); c.dy.exercises.splice(+el.dataset.i, 1); save(); paintSheet(c); },
  dayExAdd() { const c = topSheet(); exSearchSheet({ title: 'Exercice', onPick: (id) => { c.dy.exercises.push({ exId: id, sets: 3, reps: '8-12', rest: S.settings.rest, kg: 0, note: '' }); save(); paintSheet(c); } }); },
  dayDelete() { const c = topSheet(); confirmSheet({ title: `Supprimer « ${esc(sName(c.dy.name))} » ?`, onOk: () => { const p = c.prog; p.days = p.days.filter((d) => d.id !== c.dayId); save(); closeAllSheets(); render(); } }); },
  pick(el) { const c = topSheet(); closeSheet(); c.onPick(el.dataset.id); },
  pickMuscle(el) { const c = topSheet(); c.muscle = el.dataset.v; paintSheet(c); },
  exLibrary() { exSearchSheet({ title: 'Exercices' }); },
  exOpen(el) { exSheet(el.dataset.id); },
  exCreate() { exCreateSheet(); },
  exDelete() { const c = topSheet(); confirmSheet({ title: 'Supprimer cet exercice ?', text: 'Tes séances passées le gardent.', onOk: () => { S.customExercises = S.customExercises.filter((e) => e.id !== c.exId); save(); closeAllSheets(); render(); } }); },
  programs() { programsSheet(); },
  progPick(el) { S.activeProgramId = el.dataset.id; save(); closeSheet(); render(); },
  progNew() { textSheet({ title: 'Nouveau programme', label: 'Nom', onOk: (v) => { const p = { id: uid(), name: v, days: [] }; S.programs.push(p); S.activeProgramId = p.id; save(); closeAllSheets(); render(); } }); },
  progRename() { const p = activeProgram(); textSheet({ title: 'Renommer', label: 'Nom', value: p.name, onOk: (v) => { p.name = v; save(); closeAllSheets(); render(); } }); },
  progDelete() { const p = activeProgram(); confirmSheet({ title: `Supprimer « ${esc(p.name)} » ?`, text: 'Tes séances passées restent dans l’historique.', onOk: () => { S.programs = S.programs.filter((x) => x.id !== p.id); S.activeProgramId = S.programs[0] ? S.programs[0].id : null; save(); closeAllSheets(); render(); } }); },
  sessionOpen(el) { sessionSheet(el.dataset.id); },
  exNotes(el) { notesSheet(el.dataset.x); },
  noteAdd() {
    const ta = $('#note-new'), text = ta ? ta.value.trim() : ''; if (!text) { if (ta) ta.focus(); return; }
    const exId = topSheet().exId; S.exNotes = S.exNotes || {};
    (S.exNotes[exId] = S.exNotes[exId] || []).push({ id: uid(), text, at: Date.now() });
    haptic(); notesChanged(); paintSheet(); toast('Note ajoutée');
  },
  noteEdit(el) { noteEditSheet(el.dataset.x, el.dataset.id); },
  noteSave() {
    const sh = topSheet(), ta = $('#note-edit'), text = ta ? ta.value.trim() : '';
    const n = (S.exNotes[sh.exId] || []).find((x) => x.id === sh.noteId); if (!n) return;
    if (!text) { A.noteDel(); return; }
    n.text = text; notesChanged(); closeSheet(); paintSheet(); toast('Note modifiée');
  },
  noteDel() {
    const sh = topSheet();
    confirmSheet({ title: 'Supprimer la note ?', text: 'Elle sera effacée pour de bon.', ok: 'Supprimer', onOk: () => {
      S.exNotes[sh.exId] = (S.exNotes[sh.exId] || []).filter((x) => x.id !== sh.noteId);
      notesChanged(); closeSheet(); paintSheet(); toast('Note supprimée');
    } });
  },
  calNav(el) {
    const [y, mo] = (ui.calMonth || dkey().slice(0, 7)).split('-').map(Number);
    const d = new Date(y, mo - 1 + Number(el.dataset.v), 1);
    const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (k > dkey().slice(0, 7)) return;
    ui.calMonth = k; render();
  },
  sessionDel() { const c = topSheet(); confirmSheet({ title: 'Supprimer cette séance ?', onOk: () => { S.sessions = S.sessions.filter((s) => s.id !== c.sid); save(); closeAllSheets(); render(); } }); },

  chart(el) { ui.chart = el.dataset.v; render(); },
  range(el) { ui.range = el.dataset.v; render(); },
  checkNew() { checkSheet(); },
  goalEdit() {
    const g = S.settings.goalKg, last = checksSorted().filter((c) => Number.isFinite(c.kg)).pop();
    openSheet({ render: () => `${sheetHead('Objectif de poids')}
      <form class="stack" data-submit="goalSave" style="gap:18px"><div class="form-group"><div class="fr"><label for="goal-kg">Poids visé</label><input type="text" inputmode="decimal" id="goal-kg" name="kg" value="${g ? nf1(g) : ''}" placeholder="${last ? nf1(Math.round(last.kg - 3)) : '75,0'}"><span class="u">kg</span></div></div>
      <button class="btn filled block" type="submit">Enregistrer</button>
      ${g ? '<button class="btn red block" type="button" data-a="goalDel">Retirer l’objectif</button>' : ''}</form>` });
  },
  goalDel() { delete S.settings.goalKg; delete S.settings.goalStart; save(); closeSheet(); render(); },
  checkEdit(el) { checkSheet(el.dataset.id); },
  checkDel() { const c = topSheet(); confirmSheet({ title: 'Supprimer cette mesure ?', onOk: () => { S.checks = S.checks.filter((x) => x.id !== c.id); save(); closeAllSheets(); render(); } }); },

  theme(el) { S.settings.theme = el.dataset.v; applyTheme(); save(); paintSheet(); },
  accent(el) { S.settings.accent = el.dataset.v; applyTheme(); save(); haptic(); paintSheet(); render(); },
  async aiSummary() {
    const txt = aiSummaryText();
    let ok = false;
    try { await navigator.clipboard.writeText(txt); ok = true; } catch (e) { /* on tente autrement */ }
    if (!ok) {
      try { const t = document.createElement('textarea'); t.value = txt; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); t.setSelectionRange(0, txt.length); ok = document.execCommand('copy'); t.remove(); } catch (e) { ok = false; }
    }
    if (ok) toast('Résumé copié, colle-le dans Claude');
    else if (navigator.share) { try { await navigator.share({ title: 'HusoFit', text: txt }); } catch (e) { /* annulé */ } }
    else toast('Impossible de copier');
  },
  async exportData() {
    const blob = new Blob([JSON.stringify({ app: 'HusoFit', version: 2, exportedAt: new Date().toISOString(), state: S })], { type: 'application/json' });
    const name = `husofit-${dkey()}.json`;
    try { const file = new File([blob], name, { type: 'application/json' }); if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Sauvegarde HusoFit' }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  },
  wipe() { confirmSheet({ title: 'Tout effacer ?', text: 'Séances et mesures seront supprimées de cet iPhone.', ok: 'Tout effacer', onOk: async () => { S = defaultState(); syncCoach(); await save(true); applyTheme(); closeAllSheets(); render(); } }); },
};

const IN = {
  circKg(el) { el.style.width = `${Math.max(1, el.value.length) * 0.62 + 0.05}em`; S.live.exercises[+el.dataset.e].sets.forEach((s) => { if (!s.done) s.kg = el.value.trim(); }); save(); },
  liveSet(el) {
    const e = S.live.exercises[+el.dataset.e]; e.sets[+el.dataset.s][el.dataset.f] = el.value.trim(); save();
    const r = el.closest('.row-wrap'); if (r) r.classList.toggle('up', beatsLast(e, +el.dataset.s)); // B : petit ↑ vert si tu fais mieux que la dernière fois
  },
  pickerQuery(el) { const c = topSheet(); c.query = el.value; $('#pickRes', c.el).innerHTML = c.results(); },
  plateKg(el) { const c = topSheet(); c.kg = num(el.value) || 0; $('#plRes', c.el).innerHTML = c.result(); },
  dayName(el) { const c = topSheet(); c.dy.name = el.value.trim() || c.dy.name; save(); },
  dayEx(el) {
    const c = topSheet(), e = c.dy.exercises[+el.dataset.i], f = el.dataset.f;
    if (f === 'reps') e.reps = el.value.trim() || e.reps;
    else if (f === 'note') e.note = el.value.trim();
    else if (f === 'kg') { const v = num(el.value); e.kg = v > 0 ? v : 0; }
    else { const v = Math.round(num(el.value)); if (v > 0) e[f] = v; }
    save();
  },
};
const CH = {
  setting(el) { S.settings[el.dataset.k] = Number(el.value); save(); },
  async pushToggle(el) {
    if (el.checked) { const ok = await pushEnable(); el.checked = ok; if (ok) toast('Notifications activées'); }
    else { if (S.pushSub) pushPost('/cancel', { endpoint: S.pushSub.endpoint }).catch(() => {}); S.settings.push = false; save(); }
    if (sheets.length) paintSheet();
  },
  iosTimer(el) { S.settings.iosTimer = el.checked; save(); if (el.checked) toast('Pense à créer le raccourci « HusoFit Repos »'); },
  plateBar(el) { const c = topSheet(); c.bar = Number(el.value); $('#plRes', c.el).innerHTML = c.result(); },
  dayWd(el) { const c = topSheet(); const v = Number(el.value); c.dy.weekday = v || undefined; save(); },
  importData(el) {
    const file = el.files && el.files[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      let data; try { data = JSON.parse(reader.result); } catch (e) { data = null; }
      if (!data || data.app !== 'HusoFit' || !data.state) { toast('Ce fichier n’est pas une sauvegarde HusoFit'); return; }
      confirmSheet({ title: 'Remplacer tes données ?', text: `La sauvegarde du ${new Date(data.exportedAt).toLocaleDateString('fr-FR')} remplacera ce qui est sur cet iPhone.`, ok: 'Importer', onOk: async () => { S = migrate(data.state); syncCoach(); await save(true); applyTheme(); closeAllSheets(); render(); toast('Sauvegarde importée'); } });
    };
    reader.readAsText(file); el.value = '';
  },
};
const SUB = {
  goalSave(form) {
    const kg = num(new FormData(form).get('kg')); if (!(kg > 25 && kg < 350)) { toast('Poids visé invalide'); return; }
    const last = checksSorted().filter((c) => Number.isFinite(c.kg)).pop();
    if (S.settings.goalKg !== kg) { S.settings.goalStart = last ? last.kg : kg; ui.goalSeen = false; } // départ = ton poids actuel
    S.settings.goalKg = kg; save(); closeSheet(); render();
  },
  checkSave(form) {
    const fd = new FormData(form), c = topSheet();
    const date = fd.get('date') || dkey(), kg = num(fd.get('kg')), waist = num(fd.get('waist'));
    const okKg = kg > 25 && kg < 350, okW = waist > 30 && waist < 250;
    if (!okKg && !okW) { toast('Entre ton poids et/ou ton tour de taille'); return; }
    const rec = { date }; if (okKg) rec.kg = Math.round(kg * 10) / 10; if (okW) rec.waist = Math.round(waist * 10) / 10;
    if (c.id) { const x = S.checks.find((y) => y.id === c.id); x.date = date; x.kg = rec.kg; x.waist = rec.waist; }
    else { const same = S.checks.find((y) => y.date === date); if (same) Object.assign(same, rec); else S.checks.push({ id: uid(), ...rec }); }
    save(); closeAllSheets(); ui.tab = 'track'; render(); toast('Mesure enregistrée');
  },
  textSheet(form) { const v = String(new FormData(form).get('v') || '').trim(); if (!v) return; const c = topSheet(); closeSheet(); c.onOk(v); },
  exCreate(form) {
    const fd = new FormData(form), name = String(fd.get('name') || '').trim(); if (!name) return;
    const ex = { id: 'c-' + uid(), name, muscle: fd.get('muscle'), equip: fd.get('equip'), custom: true };
    S.customExercises.push(ex); save(); closeSheet();
    const c = topSheet();
    if (c && c.onPick) { closeSheet(); c.onPick(ex.id); } else if (c && c.results) paintSheet(c);
    toast('Exercice créé');
  },
};

// ---------- Branchements ----------
document.addEventListener('click', (e) => { const el = e.target.closest('[data-a]'); if (!el || el.disabled) return; const f = A[el.dataset.a]; if (f) { e.preventDefault(); f(el, e); } });
// Bande violette du tour en cours : placée sur la bonne ligne, et glisse vers la suivante quand on valide un tour
const bandTop = {};
function placeBands() {
  document.querySelectorAll('.cband').forEach((b) => {
    const cw = b.parentElement, row = cw.querySelector(`.cc .cv:nth-of-type(${+b.dataset.k + 1})`);
    if (!row) return;
    const top = Math.round(row.getBoundingClientRect().top - cw.getBoundingClientRect().top);
    if (b.dataset.placed === String(top)) return;
    const key = b.dataset.band, prev = bandTop[key];
    if (prev !== undefined && prev !== top && !b.dataset.placed) {
      b.style.transition = 'none'; b.style.transform = `translateY(${prev}px)`; b.getBoundingClientRect();
      b.style.transition = '';
    } else if (!b.dataset.placed) b.style.transition = 'none';
    b.dataset.placed = String(top);
    requestAnimationFrame(() => { b.style.transform = `translateY(${top}px)`; requestAnimationFrame(() => { b.style.transition = ''; }); });
    bandTop[key] = top;
  });
}
new MutationObserver(() => requestAnimationFrame(placeBands)).observe(document.body, { childList: true, subtree: true });
addEventListener('resize', () => requestAnimationFrame(placeBands));
// Toucher une charge ou des reps du circuit sélectionne tout le chiffre, pour le remplacer directement
document.addEventListener('focusin', (e) => { const el = e.target.closest('.cs-pill input, .cc-in'); if (el) setTimeout(() => { try { el.setSelectionRange(0, el.value.length); } catch (_) { el.select(); } }, 0); });
document.addEventListener('input', (e) => { const el = e.target.closest('[data-in]'); if (el && IN[el.dataset.in]) IN[el.dataset.in](el); });
document.addEventListener('change', (e) => { const el = e.target.closest('[data-change]'); if (el && CH[el.dataset.change]) CH[el.dataset.change](el); });
document.addEventListener('submit', (e) => { const f = e.target.closest('[data-submit]'); if (!f) return; e.preventDefault(); if (SUB[f.dataset.submit]) SUB[f.dataset.submit](f); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && sheets.length) closeSheet(); });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') save(true);
  else { checkUpdate(); if (S.live && ui.liveOpen) wakeLock(); if (!sheets.length && !S.live) render(); }
});
if (window.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);

setInterval(() => {
  const L = S.live; if (!L) return;
  const el = ui.liveOpen ? $('#clock') : $('#liveBanner .clock');
  if (el) el.textContent = fmtClock((Date.now() - L.startedAt) / 1000);
  if (ui.liveOpen) drawPillRing();
  if (L.restEnd && L.restPause != null) L.restEnd = Date.now() + L.restPause; // repos en pause : le temps restant ne bouge pas
  if (L.restEnd && Date.now() >= L.restEnd) { L.restEnd = null; save(); beep(); toast('Repos terminé, c’est reparti !'); }
  renderRest();
}, 500);

// iOS 26 : dans l'appli installée, une page plus courte que l'écran reçoit une fenêtre trop petite
// (bande vide en bas). On donne à chaque page au moins la hauteur réelle de l'écran.
function fixViewportGap() {
  try {
    const standalone = window.navigator.standalone === true || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
    if (!standalone) return;
    const portrait = window.innerHeight >= window.innerWidth;
    const full = portrait ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height);
    document.documentElement.style.setProperty('--screen-h', full + 'px');
    document.documentElement.classList.add('standalone');
  } catch (e) { /* rien */ }
}
window.addEventListener('orientationchange', () => setTimeout(fixViewportGap, 300));

async function boot() {
  fixViewportGap();
  await Store.open();
  const saved = await Store.get('state');
  if (saved && typeof saved === 'object') S = migrate(saved);
  if (!S.settings.mood2) { if (!S.settings.accent || S.settings.accent === 'red') S.settings.accent = 'blue'; S.settings.mood2 = true; } // retour au bleu
  const msg = syncCoach();
  save();
  initTabbar();
  applyTheme(); render(); placeTabInd(false);
  if (msg && saved) toast(msg);
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* rien */ }
  try { if ('serviceWorker' in navigator && location.protocol === 'https:' && document.documentElement.classList.contains('pwa')) navigator.serviceWorker.register('sw.js'); } catch (e) { /* rien */ }
  pushRefresh();
  checkUpdate();
}
boot();
