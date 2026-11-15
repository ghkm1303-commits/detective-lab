/* ------------------------------------------------------------------ */
/*  Detective Labs — Outils partagés du module Chimie Thérapeutique    */
/*  (utilisés par le jeu, le sélecteur et les Archives)                */
/*                                                                      */
/*  Format d'une molécule dans data/therapeutic_chemistry.json :        */
/*  {                                                                   */
/*    "id": "amoxicilline",                                             */
/*    "lessonId": 4,                         // numéro du chapitre      */
/*    "names": { "en": "Amoxicillin", "fr": "Amoxicilline" },           */
/*    "aliases": ["Amoxicilline trihydrate"],  // réponses acceptées    */
/*    "class": { "en": "...", "fr": "..." },   // classe chimique       */
/*    "clues": { "skeleton": {en, fr}, "mechanism": {en, fr}, ...8 }    */
/*  }                                                                   */
/* ------------------------------------------------------------------ */

// Les 8 thèmes d'indices : chaque molécule a 1 micro-indice (15 à 25 mots) par thème.
export const THEMES = [
  { id: 'skeleton', icon: '⚗️', en: 'Chemical class & skeleton', fr: 'Classe chimique & squelette' },
  { id: 'mechanism', icon: '🎯', en: 'Mechanism of action', fr: "Mécanisme d'action" },
  { id: 'synthesis', icon: '🏭', en: 'Synthesis / Origin', fr: 'Synthèse / Origine' },
  { id: 'sar', icon: '🔗', en: 'Structure-Activity (SAR)', fr: 'Relations structure-activité (RSA)' },
  { id: 'physchem', icon: '🧪', en: 'Physicochemical properties', fr: 'Propriétés physico-chimiques' },
  { id: 'metabolism', icon: '🔄', en: 'Metabolism', fr: 'Métabolisme' },
  { id: 'indications', icon: '🩺', en: 'Clinical indications', fr: 'Indications cliniques' },
  { id: 'toxicity', icon: '☠️', en: 'Adverse effects / Toxicity', fr: 'Effets indésirables / Toxicité' },
];

/* ---------- Textes bilingues ---------- */

export const pickText = (value, lang) => {
  if (value && typeof value === 'object' && !Array.isArray(value)) return value[lang] || value.en || value.fr || '';
  return value || '';
};

export const getClassLabel = (molecule, lang = 'en') => pickText(molecule && molecule.class, lang);

export const chapterLabel = (chapters, id, lang = 'en') => {
  const c = (chapters || []).find((x) => x.id === id);
  return c ? pickText(c.names, lang) : '';
};

export const normalize = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/* ---------- Indices ---------- */

// Une molécule est jouable si elle a au moins un indice
export const hasClues = (molecule) =>
  Boolean(
    molecule &&
      molecule.clues &&
      THEMES.some((th) => {
        const c = molecule.clues[th.id];
        return c && (typeof c === 'string' ? c : c.en || c.fr);
      })
  );

/* ---------- Découpage des indices trop longs ---------- */

// Au-delà de ce nombre de mots, un indice est coupé en deux indices consécutifs
const MAX_CLUE_WORDS = 16;
// Chaque moitié garde au moins ce nombre de mots
const MIN_PART_WORDS = 5;

const wordCount = (s) => s.trim().split(/\s+/).filter(Boolean).length;

const endWithPeriod = (s) => {
  const clean = s.trim().replace(/[,;:\s]+$/, '');
  return /[.!?]$/.test(clean) ? clean : `${clean}.`;
};

const startWithCapital = (s) => {
  const clean = s.trim().replace(/^(et|puis|and)\s+/i, '');
  return clean.charAt(0).toUpperCase() + clean.slice(1);
};

// Coupe un texte long en deux au meilleur endroit proche du milieu ; un texte court reste entier
const splitClueText = (text) => {
  const clean = String(text || '').trim();
  const total = wordCount(clean);
  if (total <= MAX_CLUE_WORDS) return [clean];

  const candidates = [];
  const addMatches = (regex, bonus) => {
    const re = new RegExp(regex.source, 'gi');
    let m = re.exec(clean);
    while (m !== null) {
      candidates.push({ index: m.index + m[0].length, bonus });
      if (m[0].length === 0) re.lastIndex += 1;
      m = re.exec(clean);
    }
  };
  // Fin de phrase, point-virgule ou deux-points : meilleure coupure
  addMatches(/[.;:]\s+/, 3);
  // Virgule
  addMatches(/,\s+/, 1.5);
  // Conjonctions et locutions (la coupure se fait juste avant)
  const conj = /\s(?=(?:et|puis|mais|car|alors que|tandis que|ce qui|d'où|donc|sauf|and|but|while|which)\s)/gi;
  let c = conj.exec(clean);
  while (c !== null) {
    candidates.push({ index: c.index + c[0].length, bonus: 0 });
    c = conj.exec(clean);
  }

  let best = null;
  candidates.forEach(({ index, bonus }) => {
    const first = clean.slice(0, index).trim();
    const second = clean.slice(index).trim();
    const n1 = wordCount(first);
    const n2 = wordCount(second);
    if (n1 < MIN_PART_WORDS || n2 < MIN_PART_WORDS) return;
    const score = Math.abs(n1 - total / 2) - bonus;
    if (!best || score < best.score) best = { score, first, second };
  });

  if (best) return [endWithPeriod(best.first), endWithPeriod(startWithCapital(best.second))];

  // Aucune coupure naturelle : on coupe au milieu des mots
  const words = clean.split(/\s+/);
  const mid = Math.ceil(words.length / 2);
  return [endWithPeriod(words.slice(0, mid).join(' ')), endWithPeriod(startWithCapital(words.slice(mid).join(' ')))];
};

// Indices disponibles d'une molécule, dans l'ordre des thèmes.
// Un tableau dans le JSON = un indice par élément ; un indice trop long est coupé en deux.
// Les morceaux d'un même thème se suivent et partagent le même `group` (le jeu les garde ensemble en mélangeant).
export const buildClues = (molecule, lang) => {
  const out = [];
  THEMES.forEach((th) => {
    const raw = pickText(molecule && molecule.clues && molecule.clues[th.id], lang);
    if (!raw) return;
    const units = Array.isArray(raw) ? raw : [raw];
    const pieces = [];
    units.forEach((u) => {
      const text = String(u || '').trim();
      if (text) splitClueText(text).forEach((p) => pieces.push(p));
    });
    const baseLabel = th[lang] || th.en;
    pieces.forEach((text, i) => {
      out.push({
        id: `${th.id}_${i + 1}`,
        group: th.id,
        part: i + 1,
        parts: pieces.length,
        icon: th.icon,
        label: pieces.length > 1 ? `${baseLabel} (${i + 1}/${pieces.length})` : baseLabel,
        text,
      });
    });
  });
  return out;
};

// Mélange l'ordre des indices sans jamais séparer les morceaux d'un même thème
export const shuffleClueGroups = (clues) => {
  const groups = [];
  const byGroup = {};
  clues.forEach((cl) => {
    if (!byGroup[cl.group]) {
      byGroup[cl.group] = [];
      groups.push(byGroup[cl.group]);
    }
    byGroup[cl.group].push(cl);
  });
  return shuffle(groups).flat();
};

/* ---------- Filtres de la Recherche Ciblée ---------- */
// filters = { chapters: [ids], classes: [noms EN] } — plusieurs choix d'un groupe = OU, plusieurs groupes = ET
export const applyFilters = (list, filters) => {
  if (!filters) return list;
  const chapters = filters.chapters || [];
  const classes = filters.classes || [];
  return list.filter((m) => {
    if (chapters.length > 0 && !chapters.includes(m.lessonId)) return false;
    if (classes.length > 0 && !classes.includes(getClassLabel(m, 'en'))) return false;
    return true;
  });
};

/* ---------- Vérification de la réponse ---------- */

const levenshtein = (a, b) => {
  if (a === b) return 0;
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i += 1) {
    const cur = [i];
    for (let j = 1; j <= n; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
    }
    prev = cur;
  }
  return prev[n];
};

// Réponses acceptées : nom FR, nom EN et alias (normalisés)
export const acceptedAnswers = (molecule) => {
  if (!molecule) return [];
  const out = new Set();
  const names = molecule.names || {};
  [names.fr, names.en, ...(Array.isArray(molecule.aliases) ? molecule.aliases : [])].forEach((n) => {
    const v = normalize(n);
    if (v) out.add(v);
  });
  return [...out];
};

export const checkGuess = (guess, molecule) => {
  const g = normalize(guess);
  if (!g) return false;
  return acceptedAnswers(molecule).some((a) => {
    if (g === a) return true;
    if (a.length >= 12) return levenshtein(g, a) <= 2;
    if (a.length >= 6) return levenshtein(g, a) <= 1;
    return false;
  });
};

// Numéro de dossier à 4 chiffres, stable pour une molécule donnée (ne révèle pas son nom)
export const caseNumberFor = (molecule) => {
  if (!molecule) return '0000';
  const source = String(molecule.id !== undefined ? molecule.id : (molecule.names && molecule.names.en) || '');
  let hash = 7;
  for (let i = 0; i < source.length; i += 1) {
    hash = (hash * 31 + source.charCodeAt(i)) % 9000;
  }
  return String(hash + 1).padStart(4, '0');
};