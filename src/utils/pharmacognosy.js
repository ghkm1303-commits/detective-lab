/* ------------------------------------------------------------------ */
/*  Detective Labs — Outils partagés du module Pharmacognosie          */
/*  (utilisés par le jeu, les sélecteurs et les Archives)              */
/* ------------------------------------------------------------------ */

// Les 8 thèmes d'indices : chaque drogue peut avoir 1 micro-indice (15 à 25 mots) par thème.
export const THEMES = [
  { id: 'botany', icon: '🌿', en: 'Botany / Origin', fr: 'Botanique / Origine' },
  { id: 'chemistry', icon: '⚗️', en: 'Chemistry / Skeleton', fr: 'Chimie / Squelette' },
  { id: 'biogenesis', icon: '🧬', en: 'Biogenesis / Precursor', fr: 'Biogénèse / Précurseur' },
  { id: 'extraction', icon: '🧴', en: 'Extraction', fr: 'Extraction' },
  { id: 'characterization', icon: '🧪', en: 'Characterization / Lab tests', fr: 'Caractérisation / Réactions de TP' },
  { id: 'pharmacology', icon: '💊', en: 'Pharmacological action', fr: 'Action pharmacologique' },
  { id: 'uses', icon: '🩺', en: 'Therapeutic uses', fr: 'Emplois thérapeutiques' },
  { id: 'toxicity', icon: '☠️', en: 'Toxicity', fr: 'Toxicité' },
];

// Les grandes familles de composés (champ "category" de chaque drogue dans pharmacognosy.json)
export const FAMILIES = [
  { id: 'carbohydrates', icon: '🍯', en: 'Carbohydrates', fr: 'Glucides' },
  { id: 'lipids', icon: '🫒', en: 'Lipids', fr: 'Lipides' },
  { id: 'aminoacid_glycosides', icon: '🧅', en: 'Amino acid-derived glycosides', fr: "Hétérosides dérivés d'acides aminés" },
  { id: 'phenolics', icon: '🍇', en: 'Phenolic compounds', fr: 'Composés phénoliques' },
  { id: 'terpenes', icon: '🌿', en: 'Terpenic compounds', fr: 'Composés terpéniques' },
  { id: 'alkaloids', icon: '☘️', en: 'Alkaloids', fr: 'Alcaloïdes' },
  { id: 'marine', icon: '🌊', en: 'Marine natural products', fr: 'Produits naturels marins' },
];

export const familyLabel = (id, lang = 'en') => {
  const f = FAMILIES.find((x) => x.id === id);
  return f ? f[lang] || f.en : id;
};

/* ---------- Textes bilingues ---------- */

// Valeur bilingue {en, fr} ou simple texte
export const pickText = (value, lang) => {
  if (value && typeof value === 'object' && !Array.isArray(value)) return value[lang] || value.en || value.fr || '';
  return value || '';
};

// Nom de la classe chimique (objet {en, fr} ou simple texte)
export const getClassLabel = (drug, lang = 'en') => pickText(drug && drug.class, lang);

// Nom de la famille botanique (objet {en, fr} ou simple texte)
export const getBotanicalFamily = (drug, lang = 'en') => pickText(drug && drug.botanicalFamily, lang);

export const normalize = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/* ---------- Indices ---------- */

// Une drogue est jouable si elle a au moins un indice
export const hasClues = (drug) =>
  Boolean(
    drug &&
      drug.clues &&
      THEMES.some((th) => {
        const c = drug.clues[th.id];
        return c && (typeof c === 'string' ? c : c.en || c.fr);
      })
  );

// Liste des indices disponibles d'une drogue, dans l'ordre des thèmes (le jeu les mélange ensuite)
export const buildClues = (drug, lang) =>
  THEMES.map((th) => {
    const text = pickText(drug && drug.clues && drug.clues[th.id], lang);
    return text ? { id: th.id, icon: th.icon, label: th[lang] || th.en, text } : null;
  }).filter(Boolean);

export const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/* ---------- Filtres de la Recherche Ciblée ---------- */
// Plusieurs choix dans un même groupe = OU ; plusieurs groupes = ET
export const applyFilters = (list, filters) => {
  if (!filters) return list;
  const categories = filters.categories || [];
  const classes = filters.classes || [];
  const families = filters.families || [];
  return list.filter((d) => {
    if (categories.length > 0 && !categories.includes(d.category)) return false;
    if (classes.length > 0 && !classes.includes(getClassLabel(d, 'en'))) return false;
    if (families.length > 0 && !families.includes(getBotanicalFamily(d, 'en'))) return false;
    return true;
  });
};

/* ---------- Vérification de la réponse ---------- */
// La réponse attendue est le NOM SCIENTIFIQUE (genre + espèce) de la drogue, pas son nom courant.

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

// Découpe un texte scientifique ("Cassia angustifolia Vahl / Cassia acutifolia Del.",
// "Drimia maritima (L.) Stearn (= Urginea maritima)") en noms principaux et synonymes,
// sans les auteurs. Les genres seuls ("Laminaria") sont conservés.
const parseSci = (text) => {
  const primary = [];
  const synonyms = [];
  if (!text) return { primary, synonyms };
  let base = String(text);
  const addSegments = (str, bucket) => {
    str.split(/[\/,;]/).forEach((seg) => {
      const toks = seg.replace(/[().]/g, ' ').trim().split(/\s+/).filter(Boolean);
      if (!toks.length || !/^[A-Z]/.test(toks[0])) return;
      const genus = toks[0];
      if (toks.length === 1 || /^(spp|sp|ssp)$/i.test(toks[1])) {
        bucket.push(genus);
        return;
      }
      if (toks[1] === 'x' && toks[2] && /^[a-z]/.test(toks[2])) {
        bucket.push(`${genus} x ${toks[2]}`);
        return;
      }
      if (/^[a-z]/.test(toks[1])) bucket.push(`${genus} ${toks[1]}`);
    });
  };
  // synonymes explicites : (= Urginea maritima) ou (Chamaemelum nobile)
  base = base.replace(/\(\s*=\s*([^)]+)\)/g, (_, syn) => {
    addSegments(syn, synonyms);
    return ' ';
  });
  base = base.replace(/\(\s*([A-Z][a-z]+\s+[a-z]+[^)]*)\)/g, (_, syn) => {
    addSegments(syn, synonyms);
    return ' ';
  });
  base = base.replace(/\([^)]*\)/g, ' ');
  addSegments(base, primary);
  return { primary, synonyms };
};

const uniqueCI = (list) => {
  const seen = new Set();
  return list.filter((x) => {
    const k = x.toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
};

// Nom scientifique à afficher (sans auteurs) : "Atropa belladonna", ou "A / B" s'il y a plusieurs espèces
export const displayName = (drug) => {
  if (!drug) return '';
  const { primary } = parseSci(drug.scientificName);
  const list = uniqueCI(primary);
  return list.length > 0 ? list.join(' / ') : (drug.names && drug.names.en) || '';
};

// Toutes les réponses scientifiques acceptées (normalisées) : noms principaux, synonymes, et forme abrégée « A. belladonna »
export const acceptedAnswers = (drug) => {
  if (!drug) return [];
  const out = new Set();
  const aliasText = Array.isArray(drug.aliases) ? drug.aliases.join(' / ') : '';
  const { primary, synonyms } = parseSci(drug.scientificName);
  const extra = parseSci(aliasText.replace(/(^|\s\/\s)([a-z])/g, (m, a, b) => `${a}${b.toUpperCase()}`));
  [...primary, ...synonyms, ...extra.primary].forEach((name) => {
    const n = normalize(name);
    if (!n) return;
    out.add(n);
    const parts = n.split(' ');
    if (parts.length >= 2) out.add(`${parts[0][0]} ${parts.slice(1).join(' ')}`);
  });
  return [...out];
};

export const checkGuess = (guess, drug) => {
  const g = normalize(guess);
  if (!g) return false;
  return acceptedAnswers(drug).some((a) => {
    if (g === a) return true;
    if (a.length >= 12) return levenshtein(g, a) <= 2;
    if (a.length >= 6) return levenshtein(g, a) <= 1;
    return false;
  });
};

// Numéro de dossier à 4 chiffres, stable pour une drogue donnée (ne révèle pas son nom)
export const caseNumberFor = (drug) => {
  if (!drug) return '0000';
  const source = String(drug.id !== undefined ? drug.id : (drug.names && drug.names.en) || '');
  let hash = 7;
  for (let i = 0; i < source.length; i += 1) {
    hash = (hash * 31 + source.charCodeAt(i)) % 9000;
  }
  return String(hash + 1).padStart(4, '0');
};