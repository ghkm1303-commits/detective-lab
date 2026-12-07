import React, { useEffect, useMemo, useState } from 'react';
import '../../tailwind.css';
import '../../detective.css';

/* ------------------------------------------------------------------ */
/*  Archives — Atlas visuel (Atlas · Dossier · Comparateur)            */
/*  Toutes les données viennent de parasites.json. Champ OPTIONNEL     */
/*  que tu peux ajouter petit à petit à un organisme :                 */
/*    "examPearl": { "en": "...", "fr": "..." }  → « Point clé d'examen » */
/*    "classification": { kingdom, phylum, class, subclass, order,     */
/*       superfamily, family, genus, species }  → section Classification */
/*       (chaque niveau : {en, fr} ou texte ; **gras** et _italique_)   */
/*  Sans ce champ, la carte affiche l'indice diagnostique clé.         */
/* ------------------------------------------------------------------ */

// --- Outil : nom de la classe d'un organisme (objet {en, fr} ou simple texte) ---
const getClassLabel = (organism, lang = 'en') => {
  const c = organism && organism.class;
  if (!c) return '';
  if (typeof c === 'string') return c;
  return c[lang] || c.en || '';
};

const CATEGORIES = [
  { id: 'protozoa', enName: 'Protozoa', frName: 'Protozoaires' },
  { id: 'helminth', enName: 'Helminths', frName: 'Helminthes' },
  { id: 'fungal', enName: 'Mycology', frName: 'Mycologie' },
  { id: 'entomology', enName: 'Entomology', frName: 'Entomologie' },
  { id: 'overview', enName: 'Overview', frName: "Vue d'ensemble" },
];

const STATUS_FILTERS = [
  { id: 'all', en: 'All', fr: 'Tous' },
  { id: 'solved', en: 'Solved', fr: 'Résolus' },
  { id: 'unsolved', en: 'Unsolved', fr: 'Non résolus' },
];

// Niveaux de la classification (ordre d'affichage)
const TAXON_LEVELS = [
  { key: 'kingdom', en: 'Kingdom', fr: 'Règne' },
  { key: 'phylum', en: 'Phylum', fr: 'Embranchement' },
  { key: 'class', en: 'Class', fr: 'Classe' },
  { key: 'subclass', en: 'Subclass', fr: 'Sous-classe' },
  { key: 'order', en: 'Order', fr: 'Ordre' },
  { key: 'superfamily', en: 'Superfamily', fr: 'Super-famille' },
  { key: 'family', en: 'Family', fr: 'Famille' },
  { key: 'genus', en: 'Genus', fr: 'Genre', italic: true },
  { key: 'species', en: 'Medically important species', fr: 'Espèces médicalement importantes', italic: true },
];

const normalize = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

// Lit l'historique de jeu enregistré dans le navigateur, organisme par organisme
const readProgress = (userId) => {
  const map = {};
  if (!userId) return map;
  try {
    const raw = JSON.parse(localStorage.getItem(`stats_${userId}`));
    ((raw && raw.gameHistory) || []).forEach((g) => {
      const key = g.drugName;
      if (!key) return;
      if (!map[key]) map[key] = { attempts: 0, solved: 0, cluesSum: 0 };
      map[key].attempts += 1;
      if ((g.score || 0) > 0) {
        map[key].solved += 1;
        map[key].cluesSum += g.cluesUsed || 0;
      }
    });
  } catch (err) {
    // pas de stats : on affiche simplement tout comme "non résolu"
  }
  return map;
};

// Maîtrise : jamais résolu = 0 étoile ; sinon selon le nombre moyen d'indices nécessaires
const starsFor = (p) => {
  if (!p || !p.solved) return 0;
  const avg = p.cluesSum / p.solved;
  if (avg <= 2) return 3;
  if (avg <= 5) return 2;
  return 1;
};

const Stars = ({ count, label }) => (
  <span className="inline-flex gap-0.5 text-base leading-none" role="img" aria-label={label}>
    {[1, 2, 3].map((n) => (
      <span key={n} className={n <= count ? 'text-[#B89A5A]' : 'text-[#F2EFE6]/25'} aria-hidden="true">
        {n <= count ? '★' : '☆'}
      </span>
    ))}
  </span>
);

// Petite valeur bilingue ou texte simple
const pick = (value, lang) => (value && typeof value === 'object' && !Array.isArray(value) ? value[lang] || value.en : value);

const truncate = (text, max) => {
  const s = String(text || '');
  return s.length > max ? `${s.slice(0, max).trimEnd()}…` : s;
};

// Première proposition d'un texte (pour les petites pastilles)
const clause = (text, max) => {
  const s = String(text || '').trim();
  if (!s) return '';
  const first = s.split(/[;.:]/)[0].trim();
  return truncate(first || s, max);
};

// Découpe un texte de cycle en étapes (phrases, ou flèches « → » si c'est une seule phrase)
const splitSteps = (text) => {
  const s = String(text || '').trim();
  if (!s) return [];
  const raw = s.split(/\.\s+(?=[A-ZÀ-ÝÉ0-9])/);
  const merged = [];
  raw.forEach((piece) => {
    if (merged.length && /(^|[\s(])[A-Za-z]$/.test(merged[merged.length - 1])) {
      merged[merged.length - 1] += `. ${piece}`;
    } else {
      merged.push(piece);
    }
  });
  let steps = merged.map((x) => x.trim().replace(/\.$/, '')).filter(Boolean);
  if (steps.length === 1 && steps[0].includes('→')) {
    steps = steps[0].split('→').map((x) => x.trim()).filter(Boolean);
  }
  if (steps.length > 8) steps = [...steps.slice(0, 7), steps.slice(7).join(' · ')];
  return steps;
};

// Texte enrichi : **gras** et _italique_ ; italicAll met tout le texte en italique (noms scientifiques)
const renderRich = (text, italicAll = false) => {
  const parts = String(text || '').split(/(\*\*[^*]+\*\*|_[^_]+_)/g).filter(Boolean);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={i} className={`font-bold text-[#F2EFE6] ${italicAll ? 'italic' : ''}`}>
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('_') && part.endsWith('_') && part.length > 2) {
      return <em key={i}>{part.slice(1, -1)}</em>;
    }
    return italicAll ? <em key={i}>{part}</em> : <React.Fragment key={i}>{part}</React.Fragment>;
  });
};

// Lignes de la classification d'un organisme (sans champ « classification » : on affiche seulement la classe)
const buildTaxonomy = (o, lang, t) => {
  const c = o && o.classification;
  let rows = [];
  if (c && typeof c === 'object') {
    rows = TAXON_LEVELS.map((lvl) => {
      let v = pick(c[lvl.key], lang);
      if (Array.isArray(v)) v = v.join(', ');
      return { key: lvl.key, label: t(lvl.en, lvl.fr), text: String(v || '').trim(), italic: Boolean(lvl.italic) };
    }).filter((r) => r.text);
  }
  if (rows.length === 0) {
    const cl = getClassLabel(o, lang);
    if (cl) rows = [{ key: 'class', label: t('Class', 'Classe'), text: cl, italic: false }];
  }
  return rows;
};

// Toutes les rubriques d'une fiche, dans l'ordre d'affichage (utilisé par la comparaison)
const buildFields = (o, lang, t) => {
  const manifestations = Array.isArray(o.clinicalManifestations)
    ? o.clinicalManifestations
    : (o.clinicalManifestations && o.clinicalManifestations[lang]) || [];
  return [
    { key: 'class', icon: '🏷️', label: t('CLASS', 'CLASSE'), color: 'text-[#B89A5A]', kind: 'text', value: getClassLabel(o, lang) },
    { key: 'morphology', icon: '🔬', label: t('MORPHOLOGY', 'MORPHOLOGIE'), color: 'text-[#5fc3c7]', kind: 'text', value: pick(o.morphology, lang) },
    { key: 'transmission', icon: '🦟', label: 'TRANSMISSION', color: 'text-[#7fd1a6]', kind: 'text', value: pick(o.transmission, lang) },
    { key: 'lifecycle', icon: '🔄', label: t('LIFE CYCLE', 'CYCLE DE VIE'), color: 'text-[#8fb0d6]', kind: 'text', value: pick(o.lifecycle, lang) },
    { key: 'clinical', icon: '⚠️', label: t('CLINICAL MANIFESTATIONS', 'MANIFESTATIONS CLINIQUES'), color: 'text-[#8fb0d6]', kind: 'list', value: manifestations },
    { key: 'diagnosis', icon: '🧪', label: t('DIAGNOSIS', 'DIAGNOSTIC'), color: 'text-[#B89A5A]', kind: 'text', value: pick(o.diagnosis, lang) },
    { key: 'treatment', icon: '💊', label: t('TREATMENT', 'TRAITEMENT'), color: 'text-[#5fc3c7]', kind: 'text', value: pick(o.treatment, lang) },
    {
      key: 'geo',
      icon: '🌍',
      label: t('GEOGRAPHIC DISTRIBUTION', 'RÉPARTITION GÉOGRAPHIQUE'),
      color: 'text-[#7fd1a6]',
      kind: 'text',
      value: pick(o.geographicDistribution, lang),
    },
    {
      key: 'eosinophilia',
      icon: '🩸',
      label: t('EOSINOPHILIA', 'HYPERÉOSINOPHILIE'),
      color: 'text-[#B89A5A]',
      kind: 'bool',
      value: typeof o.eosinophilia === 'boolean' ? o.eosinophilia : null,
    },
  ];
};

// Valeur comparable d'une rubrique (pour savoir si deux fiches disent la même chose)
const comparableValue = (f) => {
  if (f.kind === 'list') return normalize((f.value || []).join(' | '));
  if (f.kind === 'bool') return String(f.value);
  return normalize(f.value);
};

const FieldValue = ({ field, t }) => {
  if (field.kind === 'list') {
    if (!field.value || field.value.length === 0) return <p className="text-[0.95rem] text-[#F2EFE6]/90">—</p>;
    return (
      <ul className="m-0 list-disc space-y-1 pl-5 text-[0.95rem] leading-relaxed text-[#F2EFE6]/90">
        {field.value.map((m, idx) => (
          <li key={idx}>{m}</li>
        ))}
      </ul>
    );
  }
  if (field.kind === 'bool') {
    return (
      <p className="text-[0.95rem] text-[#F2EFE6]/90">
        {field.value === null ? '—' : field.value ? t('Yes', 'Oui') : t('No', 'Non')}
      </p>
    );
  }
  return <p className="text-[0.95rem] leading-relaxed text-[#F2EFE6]/90">{field.value || '—'}</p>;
};

/* ---------- Illustrations de spécimens (SVG) ---------- */

// Schémas dessinés pour quelques organismes (clé = id dans parasites.json)
const SPECIMENS = {
  'plasmodium-falciparum': (
    <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
      <defs>
        <radialGradient id="dlRbcGrad" cx="40%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#8b2635" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#4a121b" stopOpacity="0.85" />
        </radialGradient>
      </defs>
      <circle cx="34" cy="40" r="24" fill="url(#dlRbcGrad)" stroke="#d96b7a" strokeWidth="1.5" />
      <circle cx="34" cy="40" r="14" fill="none" stroke="#d96b7a" strokeOpacity="0.25" strokeWidth="1" />
      <circle cx="27" cy="34" r="6.5" fill="none" stroke="#5fc3c7" strokeWidth="1.8" />
      <circle cx="22" cy="30" r="2.2" fill="#B89A5A" />
      <circle cx="32" cy="30" r="2" fill="#B89A5A" />
      <path d="M 48 16 C 68 22, 70 54, 48 64 C 58 50, 58 30, 48 16 Z" fill="#167C80" fillOpacity="0.75" stroke="#5fc3c7" strokeWidth="1.5" />
      <circle cx="57" cy="40" r="3" fill="#B89A5A" />
    </svg>
  ),
  'entamoeba-histolytica': (
    <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
      <path d="M18 38 C14 24, 30 14, 44 20 C56 14, 68 24, 64 38 C68 52, 54 66, 38 62 C22 66, 12 52, 18 38 Z" fill="#167C80" fillOpacity="0.35" stroke="#5fc3c7" strokeWidth="1.6" />
      <circle cx="33" cy="34" r="7" fill="#0B0D0D" stroke="#B89A5A" strokeWidth="1.5" />
      <circle cx="33" cy="34" r="2" fill="#B89A5A" />
      <circle cx="49" cy="42" r="4.5" fill="#c94a5a" fillOpacity="0.85" />
      <circle cx="43" cy="51" r="4" fill="#c94a5a" fillOpacity="0.7" />
      <circle cx="52" cy="31" r="3.5" fill="#c94a5a" fillOpacity="0.65" />
    </svg>
  ),
  'giardia-intestinalis': (
    <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
      <path d="M40 12 C56 12, 62 28, 56 44 C51 56, 44 64, 40 70 C36 64, 29 56, 24 44 C18 28, 24 12, 40 12 Z" fill="#167C80" fillOpacity="0.35" stroke="#5fc3c7" strokeWidth="1.6" />
      <ellipse cx="33" cy="29" rx="4.5" ry="5.5" fill="#0B0D0D" stroke="#B89A5A" strokeWidth="1.4" />
      <circle cx="33" cy="29" r="1.8" fill="#B89A5A" />
      <ellipse cx="47" cy="29" rx="4.5" ry="5.5" fill="#0B0D0D" stroke="#B89A5A" strokeWidth="1.4" />
      <circle cx="47" cy="29" r="1.8" fill="#B89A5A" />
      <path d="M35 43 Q40 46 45 43" stroke="#B89A5A" strokeWidth="2" fill="none" />
      <path d="M24 42 Q12 48 10 56" stroke="#5fc3c7" strokeWidth="1.2" fill="none" />
      <path d="M56 42 Q68 48 70 56" stroke="#5fc3c7" strokeWidth="1.2" fill="none" />
      <path d="M37 66 L33 76 M43 66 L47 76" stroke="#5fc3c7" strokeWidth="1.2" />
    </svg>
  ),
  'schistosoma-mansoni': (
    <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
      <path d="M28 16 C44 12, 58 24, 58 40 C58 44, 57 47, 56 50 L67 56 L53 56 C48 64, 38 68, 28 64 C16 59, 14 23, 28 16 Z" fill="#B89A5A" fillOpacity="0.22" stroke="#B89A5A" strokeWidth="1.8" />
      <ellipse cx="36" cy="40" rx="13" ry="17" fill="#167C80" fillOpacity="0.4" stroke="#5fc3c7" strokeDasharray="3 2" strokeWidth="1.2" />
      <circle cx="36" cy="36" r="4" fill="#5fc3c7" fillOpacity="0.6" />
    </svg>
  ),
  'echinococcus-granulosus': (
    <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
      <circle cx="40" cy="40" r="27" fill="#167C80" fillOpacity="0.2" stroke="#B89A5A" strokeWidth="2" />
      <circle cx="40" cy="40" r="22" fill="none" stroke="#5fc3c7" strokeDasharray="4 2" strokeWidth="1.2" />
      <circle cx="31" cy="33" r="6" fill="#0B0D0D" stroke="#B89A5A" strokeWidth="1.3" />
      <circle cx="48" cy="34" r="5" fill="#0B0D0D" stroke="#5fc3c7" strokeWidth="1.3" />
      <circle cx="39" cy="49" r="6.5" fill="#0B0D0D" stroke="#B89A5A" strokeWidth="1.3" />
      <circle cx="31" cy="33" r="1.5" fill="#B89A5A" />
      <circle cx="48" cy="34" r="1.5" fill="#5fc3c7" />
      <circle cx="39" cy="49" r="1.5" fill="#B89A5A" />
    </svg>
  ),
  'taenia-solium': (
    <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
      <path d="M32 68 L30 44 C22 40, 20 26, 28 20 C34 14, 46 14, 52 20 C60 26, 58 40, 50 44 L48 68 Z" fill="#B89A5A" fillOpacity="0.22" stroke="#B89A5A" strokeWidth="1.6" />
      <path d="M32 16 L35 11 L40 15 L45 11 L48 16" stroke="#5fc3c7" strokeWidth="1.6" fill="none" />
      <circle cx="31" cy="30" r="5" fill="#0B0D0D" stroke="#5fc3c7" strokeWidth="1.5" />
      <circle cx="49" cy="30" r="5" fill="#0B0D0D" stroke="#5fc3c7" strokeWidth="1.5" />
      <line x1="31" y1="52" x2="49" y2="52" stroke="#B89A5A" strokeWidth="1.3" />
      <line x1="31" y1="60" x2="49" y2="60" stroke="#B89A5A" strokeWidth="1.3" />
    </svg>
  ),
  'aspergillus-spp': (
    <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
      <path d="M40 70 L40 42 L22 22 M40 42 L58 22 M29 30 L16 32 M51 30 L64 32" stroke="#5fc3c7" strokeWidth="3" strokeLinecap="round" fill="none" />
      <line x1="37" y1="56" x2="43" y2="56" stroke="#0B0D0D" strokeWidth="1.5" />
      <line x1="29" y1="32" x2="33" y2="28" stroke="#0B0D0D" strokeWidth="1.5" />
      <line x1="47" y1="28" x2="51" y2="32" stroke="#0B0D0D" strokeWidth="1.5" />
      <circle cx="22" cy="20" r="4" fill="#B89A5A" />
      <circle cx="58" cy="20" r="4" fill="#B89A5A" />
      <circle cx="15" cy="14" r="2" fill="#7fd1a6" />
      <circle cx="22" cy="12" r="2" fill="#7fd1a6" />
      <circle cx="58" cy="12" r="2" fill="#7fd1a6" />
      <circle cx="65" cy="14" r="2" fill="#7fd1a6" />
    </svg>
  ),
  'leishmania-donovani-infantum': (
    <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
      <circle cx="40" cy="40" r="26" fill="#167C80" fillOpacity="0.22" stroke="#5fc3c7" strokeWidth="1.5" />
      <circle cx="28" cy="30" r="7" fill="#0B0D0D" stroke="#5fc3c7" strokeOpacity="0.5" strokeWidth="1.2" />
      <ellipse cx="46" cy="31" rx="5.5" ry="3.8" fill="#B89A5A" fillOpacity="0.3" stroke="#B89A5A" strokeWidth="1.3" />
      <circle cx="45" cy="31" r="1.4" fill="#F2EFE6" />
      <line x1="48" y1="29.5" x2="48" y2="32.5" stroke="#5fc3c7" strokeWidth="1.5" />
      <ellipse cx="48" cy="46" rx="5.5" ry="3.8" fill="#B89A5A" fillOpacity="0.3" stroke="#B89A5A" strokeWidth="1.3" />
      <circle cx="47" cy="46" r="1.4" fill="#F2EFE6" />
      <line x1="50" y1="44.5" x2="50" y2="47.5" stroke="#5fc3c7" strokeWidth="1.5" />
      <ellipse cx="34" cy="50" rx="5.5" ry="3.8" fill="#B89A5A" fillOpacity="0.3" stroke="#B89A5A" strokeWidth="1.3" />
      <circle cx="33" cy="50" r="1.4" fill="#F2EFE6" />
      <line x1="36" y1="48.5" x2="36" y2="51.5" stroke="#5fc3c7" strokeWidth="1.5" />
    </svg>
  ),
};

// Schémas génériques par catégorie (pour tous les organismes sans dessin dédié)
const CATEGORY_SPECIMENS = {
  protozoa: (
    <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
      <path d="M18 38 C14 24, 30 14, 44 20 C56 14, 68 24, 64 38 C68 52, 54 66, 38 62 C22 66, 12 52, 18 38 Z" fill="#167C80" fillOpacity="0.3" stroke="#5fc3c7" strokeWidth="1.6" />
      <circle cx="36" cy="38" r="8" fill="#0B0D0D" stroke="#B89A5A" strokeWidth="1.5" />
      <circle cx="36" cy="38" r="2.2" fill="#B89A5A" />
      <circle cx="52" cy="46" r="3" fill="#5fc3c7" fillOpacity="0.6" />
    </svg>
  ),
  helminth: (
    <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
      <path d="M12 56 C22 28, 32 28, 40 44 C48 60, 58 60, 68 28" stroke="#B89A5A" strokeWidth="7" strokeLinecap="round" fill="none" strokeOpacity="0.85" />
      <path d="M12 56 C22 28, 32 28, 40 44 C48 60, 58 60, 68 28" stroke="#0B0D0D" strokeWidth="1.5" strokeDasharray="2 6" strokeLinecap="round" fill="none" />
      <circle cx="68" cy="28" r="4.5" fill="#5fc3c7" />
    </svg>
  ),
  fungal: (
    <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
      <path d="M40 70 L40 44 L24 26 M40 44 L56 26 M32 35 L18 36 M48 35 L62 36" stroke="#5fc3c7" strokeWidth="3" strokeLinecap="round" fill="none" />
      <circle cx="24" cy="24" r="4" fill="#B89A5A" />
      <circle cx="56" cy="24" r="4" fill="#B89A5A" />
      <circle cx="17" cy="36" r="3" fill="#7fd1a6" />
      <circle cx="63" cy="36" r="3" fill="#7fd1a6" />
    </svg>
  ),
  entomology: (
    <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
      <ellipse cx="40" cy="44" rx="9" ry="16" fill="#167C80" fillOpacity="0.4" stroke="#5fc3c7" strokeWidth="1.6" />
      <circle cx="40" cy="24" r="6" fill="#0B0D0D" stroke="#B89A5A" strokeWidth="1.5" />
      <path d="M31 38 L14 32 M31 46 L12 48 M31 54 L16 64 M49 38 L66 32 M49 46 L68 48 M49 54 L64 64" stroke="#B89A5A" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M36 19 L30 10 M44 19 L50 10" stroke="#5fc3c7" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  ),
  overview: (
    <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
      <circle cx="40" cy="40" r="22" fill="none" stroke="#B89A5A" strokeWidth="2" />
      <circle cx="40" cy="40" r="8" fill="#167C80" fillOpacity="0.5" stroke="#5fc3c7" strokeWidth="1.5" />
      <path d="M40 10 L40 18 M40 62 L40 70 M10 40 L18 40 M62 40 L70 40" stroke="#5fc3c7" strokeWidth="2" strokeLinecap="round" />
    </svg>
  ),
};

const Specimen = ({ organism, size = 'md' }) => {
  const dims = size === 'lg' ? 'h-24 w-24' : size === 'sm' ? 'h-10 w-10' : 'h-14 w-14';
  const art = SPECIMENS[organism.id] || CATEGORY_SPECIMENS[organism.category] || CATEGORY_SPECIMENS.overview;
  return (
    <div
      className={`${dims} relative flex shrink-0 items-center justify-center rounded-2xl border border-[#B89A5A]/40 bg-gradient-to-br from-[#0B0D0D] to-[#162231] p-1.5 shadow-inner`}
    >
      {art}
    </div>
  );
};

/* ---------- Classification (liste à puces) ---------- */
const Taxonomy = ({ organism, lang, t }) => {
  const rows = buildTaxonomy(organism, lang, t);
  if (rows.length === 0) return null;
  return (
    <section className="rounded-3xl border border-[#B89A5A]/35 bg-[#131D29]/90 p-6 shadow-xl">
      <h2 className="text-base font-bold text-[#F2EFE6]">
        <span className="underline decoration-[#B89A5A]/70 underline-offset-4">🧬 {t('Classification', 'Classification')}</span> :
      </h2>
      <ul className="m-0 mt-3 list-disc space-y-1.5 pl-8 text-[0.95rem] leading-relaxed text-[#F2EFE6]/90 marker:text-[#B89A5A]">
        {rows.map((r) => (
          <li key={r.key}>
            <strong className="font-bold text-[#F2EFE6]">{r.label}</strong> : {renderRich(r.text, r.italic)}
          </li>
        ))}
      </ul>
    </section>
  );
};

/* ---------- Carte « auto-test » du dossier ---------- */
const RecallCard = ({ id, title, color, border, quizMode, revealed, onToggle, hint, children }) => {
  const hidden = quizMode && !revealed;
  const interactive = quizMode;
  return (
    <div
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-expanded={interactive ? Boolean(revealed) : undefined}
      onClick={interactive ? () => onToggle(id) : undefined}
      onKeyDown={
        interactive
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onToggle(id);
              }
            }
          : undefined
      }
      className={`rounded-2xl border bg-[#15212F]/95 p-5 shadow-lg transition-all ${border} ${
        interactive ? 'cursor-pointer hover:border-[#B89A5A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B89A5A]' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className={`text-xs font-extrabold uppercase tracking-[0.14em] ${color}`}>{title}</h3>
        {interactive && (
          <span className="shrink-0 rounded bg-[#B89A5A]/20 px-2 py-0.5 text-[10px] font-bold text-[#B89A5A]">
            {revealed ? '👁' : '🙈'}
          </span>
        )}
      </div>
      {hidden ? (
        <div className="mt-4 flex h-24 items-center justify-center rounded-xl border border-dashed border-[#B89A5A]/40 bg-[#0B0D0D]/60 px-3 text-center text-xs font-bold text-[#B89A5A]">
          {hint}
        </div>
      ) : (
        <div className="mt-3">{children}</div>
      )}
    </div>
  );
};

const ParasiteDirectory = ({ organisms, onBack, currentLang, userId, initialSearch = '', initialOpenId = null }) => {
  const lang = currentLang === 'fr' ? 'fr' : 'en';
  const t = (en, fr) => (currentLang === 'en' ? en : fr);

  const startOrganism = initialOpenId ? organisms.find((o) => o.id === initialOpenId) || null : null;

  const [view, setView] = useState(startOrganism ? 'dossier' : 'atlas'); // atlas | dossier | diff
  const [query, setQuery] = useState(initialSearch || '');
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [status, setStatus] = useState('all');
  const [layout, setLayout] = useState('cards'); // cards | list

  // Dossier
  const [selectedId, setSelectedId] = useState(startOrganism ? startOrganism.id : organisms[0] ? organisms[0].id : null);
  const [quizMode, setQuizMode] = useState(false);
  const [revealed, setRevealed] = useState({});
  const [indexQuery, setIndexQuery] = useState('');

  // Comparaison : jusqu'à 2 organismes
  const [compareIds, setCompareIds] = useState([]);
  const [diffOnly, setDiffOnly] = useState(false);

  const progress = useMemo(() => readProgress(userId), [userId]);
  const hasStats = Boolean(userId);

  const enriched = useMemo(
    () =>
      organisms.map((o) => {
        const p = progress[o.names.en];
        return { organism: o, solved: Boolean(p && p.solved), stars: starsFor(p) };
      }),
    [organisms, progress]
  );

  const solvedTotal = enriched.filter((e) => e.solved).length;

  const visible = useMemo(() => {
    const q = normalize(query);
    return enriched.filter(({ organism: o, solved }) => {
      if (selectedCategory && o.category !== selectedCategory) return false;
      if (status === 'solved' && !solved) return false;
      if (status === 'unsolved' && solved) return false;
      if (!q) return true;
      return (
        normalize(o.names.en).includes(q) ||
        normalize(o.names.fr).includes(q) ||
        normalize(getClassLabel(o, 'en')).includes(q) ||
        normalize(getClassLabel(o, 'fr')).includes(q) ||
        normalize(pick(o.treatment, 'en')).includes(q) ||
        normalize(pick(o.treatment, 'fr')).includes(q) ||
        normalize(pick(o.transmission, 'en')).includes(q) ||
        normalize(pick(o.transmission, 'fr')).includes(q)
      );
    });
  }, [enriched, query, selectedCategory, status]);

  const sortedOrganisms = useMemo(
    () => [...organisms].sort((a, b) => a.names.en.localeCompare(b.names.en)),
    [organisms]
  );

  const indexList = useMemo(() => {
    const q = normalize(indexQuery);
    return enriched
      .filter(({ organism: o }) => !q || normalize(o.names.en).includes(q) || normalize(o.names.fr).includes(q))
      .sort((a, b) => a.organism.names.en.localeCompare(b.organism.names.en));
  }, [enriched, indexQuery]);

  const activeEntry = enriched.find((e) => e.organism.id === selectedId) || enriched[0] || null;

  const openDossier = (id) => {
    setSelectedId(id);
    setRevealed({});
    setView('dossier');
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const stepDossier = (dir) => {
    if (!activeEntry) return;
    const idx = sortedOrganisms.findIndex((o) => o.id === activeEntry.organism.id);
    const next = sortedOrganisms[(idx + dir + sortedOrganisms.length) % sortedOrganisms.length];
    if (next) {
      setSelectedId(next.id);
      setRevealed({});
    }
  };

  const toggleReveal = (key) => setRevealed((prev) => ({ ...prev, [key]: !prev[key] }));

  const toggleCompare = (id) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  // Comparaison : on a toujours deux spécimens affichés (par défaut les deux premiers)
  const effA = organisms.find((o) => o.id === compareIds[0]) || organisms[0] || null;
  const effB =
    organisms.find((o) => o.id === compareIds[1] && (!effA || o.id !== effA.id)) ||
    organisms.find((o) => !effA || o.id !== effA.id) ||
    null;

  const setCompareSlot = (slot, id) => {
    const next = [effA ? effA.id : null, effB ? effB.id : null];
    next[slot] = id;
    setCompareIds(next.filter(Boolean));
  };

  const compareRows =
    effA && effB
      ? (() => {
          const fa = buildFields(effA, lang, t);
          const fb = buildFields(effB, lang, t);
          return fa.map((f, i) => ({ a: f, b: fb[i], same: comparableValue(f) === comparableValue(fb[i]) }));
        })()
      : [];
  const diffCount = compareRows.filter((r) => !r.same).length;
  const shownRows = diffOnly ? compareRows.filter((r) => !r.same) : compareRows;

  useEffect(() => {
    if (view === 'dossier' && !activeEntry) setView('atlas');
  }, [view, activeEntry]);

  const chipCls = (on) =>
    `rounded-full border px-3.5 py-2 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F2EFE6] ${
      on
        ? 'border-[#B89A5A] bg-[#B89A5A] text-[#0B0D0D]'
        : 'border-[#F2EFE6]/25 bg-transparent text-[#F2EFE6]/80 hover:border-[#B89A5A]/60'
    }`;

  const compareBtnCls = (on) =>
    `rounded-lg border px-3 py-2 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F2EFE6] ${
      on
        ? 'border-[#B89A5A] bg-[#B89A5A]/20 text-[#B89A5A]'
        : 'border-[#F2EFE6]/30 bg-transparent text-[#F2EFE6]/80 hover:border-[#B89A5A]/70'
    }`;

  const selectCls =
    'w-full min-w-0 rounded-lg border border-[#B89A5A]/50 bg-[#1D2A3A] px-3 py-2.5 text-sm font-semibold text-[#F2EFE6] focus:border-[#B89A5A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B89A5A]/60';

  const tabs = [
    { id: 'atlas', label: `🗂️ ${t('Atlas', 'Atlas')}` },
    { id: 'dossier', label: `📖 ${t('Dossier', 'Fiche')}` },
    { id: 'diff', label: `⚖️ ${t('Compare', 'Comparer')}${compareIds.length ? ` (${compareIds.length}/2)` : ''}` },
  ];

  // Contenu de l'indice « point clé » d'une carte
  const hookFor = (o) => {
    const pearl = pick(o.examPearl, lang);
    if (pearl) return { label: t('HIGH-YIELD EXAM HOOK', "POINT CLÉ D'EXAMEN"), icon: '⚡', text: pearl, long: true };
    return {
      label: t('KEY DIAGNOSTIC CLUE', 'INDICE DIAGNOSTIQUE CLÉ'),
      icon: '🧪',
      text: truncate(pick(o.diagnosis, lang), 140) || '—',
      long: false,
    };
  };

  const eosPill = (o) =>
    typeof o.eosinophilia === 'boolean' ? (
      <span
        className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
          o.eosinophilia ? 'bg-[#B89A5A]/20 text-[#B89A5A]' : 'bg-[#F2EFE6]/10 text-[#F2EFE6]/55'
        }`}
      >
        {o.eosinophilia ? t('Eos +', 'Éos +') : t('Eos −', 'Éos −')}
      </span>
    ) : null;

  return (
    <div className="dl-app relative isolate overflow-x-clip">
      <div className="dl-app-bg" aria-hidden="true" />

      <header className="sticky top-0 z-30 border-b border-[#B89A5A]/25 bg-[#1D2A3A]/95 shadow-lg shadow-black/30 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 rounded-lg border border-[#F2EFE6]/25 bg-transparent px-3.5 py-2 text-sm font-medium text-[#F2EFE6] transition-colors hover:border-[#B89A5A] hover:text-[#B89A5A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B89A5A]"
          >
            <span aria-hidden="true">←</span> {t('Back to Game Modes', 'Retour aux modes de jeu')}
          </button>

          <nav
            aria-label={t('Archive views', 'Vues des Archives')}
            className="order-3 flex w-full items-center rounded-xl border border-[#B89A5A]/30 bg-[#0B0D0D]/80 p-1 sm:order-2 sm:w-auto"
          >
            {tabs.map((tab) => {
              const active = view === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setView(tab.id)}
                  className={`flex-1 rounded-lg border-0 px-3 py-1.5 text-xs font-bold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F2EFE6] sm:flex-none sm:px-4 sm:text-sm ${
                    active
                      ? 'bg-gradient-to-r from-[#B89A5A] to-[#cbb074] text-[#0B0D0D] shadow-[0_0_16px_rgba(184,154,90,0.35)]'
                      : 'bg-transparent text-[#F2EFE6]/75 hover:text-[#F2EFE6]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          <span className="order-2 hidden text-sm font-semibold text-[#B89A5A] md:block sm:order-3">
            🦠 {t('Parasitology - Mycology', 'Parasitologie - Mycologie')}
          </span>
        </div>
      </header>

      {/* ====================================================================
          VUE 1 — ATLAS
         ==================================================================== */}
      {view === 'atlas' && (
        <main className={`relative z-10 mx-auto max-w-6xl px-4 pt-6 sm:px-6 sm:pt-10 ${compareIds.length > 0 ? 'pb-40' : 'pb-16'}`}>
          <div className="dl-fade-in relative overflow-hidden rounded-3xl border border-[#B89A5A]/35 bg-gradient-to-br from-[#1D2A3A]/95 via-[#15202E]/95 to-[#0E141D]/95 p-6 shadow-[0_20px_50px_rgba(0,0,0,0.65)] sm:p-8">
            <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-[#167C80]/20 blur-3xl" />
            <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
              <div className="max-w-2xl">
                <p className="inline-block rounded-full border border-[#B89A5A]/45 bg-[#B89A5A]/10 px-3 py-1 text-[11px] font-bold tracking-[0.15em] text-[#B89A5A]">
                  📖 {t('MODULE ARCHIVE', 'LES ARCHIVES')}
                </p>
                <h1 className="dl-display mt-3 text-2xl font-bold leading-tight text-[#F2EFE6] sm:text-4xl">
                  {t('Master Every Pathogen at a Glance', "Maîtrisez Chaque Pathogène en un Coup d'Œil")}
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-[#F2EFE6]/75">
                  {t(
                    'Specimen diagrams, step-by-step life cycles, side-by-side comparison and an active-recall self-test mode.',
                    'Schémas de spécimens, cycles évolutifs étape par étape, comparaison côte à côte et mode auto-test.'
                  )}
                </p>
              </div>

              {hasStats && organisms.length > 0 && (
                <div className="w-full rounded-2xl border border-[#B89A5A]/30 bg-[#0B0D0D]/65 p-4 lg:w-80">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#B89A5A]">🏅 {t('Study mastery', 'Progression')}</span>
                    <span className="text-sm font-extrabold text-[#7fd1a6]">
                      {solvedTotal} / {organisms.length}
                    </span>
                  </div>
                  <div className="mt-2.5 h-2.5 overflow-hidden rounded-full bg-[#1D2A3A]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#167C80] via-[#2F7D5B] to-[#7fd1a6] transition-all duration-500"
                      style={{ width: `${Math.round((solvedTotal / organisms.length) * 100)}%` }}
                    />
                  </div>
                  <p className="mt-2 text-[11px] text-[#F2EFE6]/55">
                    {t('Open any card to see its full dossier and self-test mode.', 'Ouvrez une carte pour voir sa fiche complète et le mode auto-test.')}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Recherche et filtres */}
          <div className="mt-6 flex flex-col gap-4">
            <form
              role="search"
              onSubmit={(e) => e.preventDefault()}
              className="flex items-center gap-2 rounded-lg border border-[#F2EFE6]/20 bg-[#0B0D0D]/60 px-3 transition-colors focus-within:border-[#B89A5A]"
            >
              <span className="shrink-0 text-[#F2EFE6]/55" aria-hidden="true">
                🔍
              </span>
              <label htmlFor="archive-search" className="sr-only">
                {t('Search organisms', 'Rechercher un organisme')}
              </label>
              <input
                id="archive-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('Search by name, class, drug or transmission...', 'Rechercher par nom, classe, médicament ou transmission...')}
                autoComplete="off"
                className="dl-input-bare"
              />
            </form>

            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap gap-2" role="group" aria-label={t('Category', 'Catégorie')}>
                <button type="button" aria-pressed={!selectedCategory} onClick={() => setSelectedCategory(null)} className={chipCls(!selectedCategory)}>
                  {t('All', 'Tous')} ({organisms.length})
                </button>
                {CATEGORIES.map((cat) => {
                  const count = organisms.filter((o) => o.category === cat.id).length;
                  if (count === 0) return null;
                  const on = selectedCategory === cat.id;
                  return (
                    <button key={cat.id} type="button" aria-pressed={on} onClick={() => setSelectedCategory(cat.id)} className={chipCls(on)}>
                      {t(cat.enName, cat.frName)} ({count})
                    </button>
                  );
                })}
              </div>

              {hasStats && (
                <div role="radiogroup" aria-label={t('Status', 'Statut')} className="inline-flex self-start overflow-hidden rounded-lg border border-[#3F628C]">
                  {STATUS_FILTERS.map((s) => {
                    const on = status === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        onClick={() => setStatus(s.id)}
                        className={`border-0 px-4 py-2.5 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#F2EFE6] ${
                          on ? 'bg-[#3F628C] text-[#F2EFE6]' : 'bg-transparent text-[#F2EFE6]/75 hover:bg-[#3F628C]/30'
                        }`}
                      >
                        {t(s.en, s.fr)}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-[#F2EFE6]/55" role="status" aria-live="polite">
                {visible.length} {visible.length === 1 ? t('organism', 'organisme') : t('organisms', 'organismes')}
              </p>
              <div role="radiogroup" aria-label={t('Layout', 'Affichage')} className="inline-flex overflow-hidden rounded-lg border border-[#F2EFE6]/25">
                {[
                  { id: 'cards', label: `▦ ${t('Cards', 'Cartes')}` },
                  { id: 'list', label: `☰ ${t('List', 'Liste')}` },
                ].map((l) => {
                  const on = layout === l.id;
                  return (
                    <button
                      key={l.id}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => setLayout(l.id)}
                      className={`border-0 px-3.5 py-2 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#F2EFE6] ${
                        on ? 'bg-[#B89A5A] text-[#0B0D0D]' : 'bg-transparent text-[#F2EFE6]/75 hover:bg-[#F2EFE6]/10'
                      }`}
                    >
                      {l.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Résultats */}
          {visible.length === 0 ? (
            <p className="mt-6 rounded-xl border border-dashed border-[#F2EFE6]/20 px-4 py-12 text-center text-sm text-[#F2EFE6]/60">
              {t('No organism matches your search.', 'Aucun organisme ne correspond à votre recherche.')}
            </p>
          ) : layout === 'cards' ? (
            <ul className="m-0 mt-4 grid list-none grid-cols-1 gap-5 p-0 md:grid-cols-2 xl:grid-cols-3">
              {visible.map(({ organism, solved, stars }) => {
                const inCompare = compareIds.includes(organism.id);
                const hook = hookFor(organism);
                return (
                  <li key={organism.id}>
                    <article
                      onClick={() => openDossier(organism.id)}
                      className={`group relative flex h-full cursor-pointer flex-col overflow-hidden rounded-2xl border bg-gradient-to-b from-[#1F2E40] via-[#182433] to-[#111924] p-5 shadow-[0_14px_34px_rgba(0,0,0,0.55)] transition-all duration-300 hover:-translate-y-1 ${
                        inCompare
                          ? 'border-[#B89A5A] ring-2 ring-[#B89A5A]/50'
                          : solved
                            ? 'border-[#2F7D5B]/70 hover:border-[#B89A5A]/80'
                            : 'border-[#B89A5A]/30 hover:border-[#B89A5A]/80'
                      }`}
                    >
                      <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-[#167C80]/15 blur-2xl" />

                      <div className="flex items-start gap-3.5">
                        <Specimen organism={organism} size="md" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#5fc3c7]">
                              {truncate(getClassLabel(organism, lang), 38)}
                            </span>
                            {hasStats &&
                              (solved ? (
                                <span className="shrink-0 rounded-full bg-[#2F7D5B] px-2 py-0.5 text-[10px] font-bold text-[#F2EFE6]">
                                  ✓ {t('SOLVED', 'RÉSOLU')}
                                </span>
                              ) : (
                                <span className="shrink-0 rounded-full border border-[#F2EFE6]/20 px-2 py-0.5 text-[10px] font-semibold text-[#F2EFE6]/55">
                                  {t('NEW', 'NOUVEAU')}
                                </span>
                              ))}
                          </div>
                          <h2 className="dl-display mt-1 text-lg font-bold leading-snug text-[#F2EFE6] transition-colors group-hover:text-[#B89A5A]">
                            {organism.names.en}
                          </h2>
                          <p className="text-xs italic text-[#F2EFE6]/50">{organism.names.fr}</p>
                          <div className="mt-1.5 flex items-center gap-2">
                            {hasStats && (
                              <Stars count={stars} label={t(`Mastery: ${stars} of 3 stars`, `Maîtrise : ${stars} étoile(s) sur 3`)} />
                            )}
                            {eosPill(organism)}
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 flex-1 rounded-xl border border-[#B89A5A]/30 bg-gradient-to-r from-[#B89A5A]/12 to-transparent p-3">
                        <p className="text-[10px] font-extrabold tracking-[0.14em] text-[#B89A5A]">
                          {hook.icon} {hook.label}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-[#F2EFE6]/90">{hook.text}</p>
                      </div>

                      <div className="mt-3.5 grid grid-cols-2 gap-2 text-[11px]">
                        <div className="flex items-center gap-1.5 rounded-lg border border-[#F2EFE6]/10 bg-[#0B0D0D]/55 px-2.5 py-1.5 text-[#7fd1a6]">
                          <span aria-hidden="true">🦟</span>
                          <span className="truncate font-semibold">{clause(pick(organism.transmission, lang), 40) || '—'}</span>
                        </div>
                        <div className="flex items-center gap-1.5 rounded-lg border border-[#F2EFE6]/10 bg-[#0B0D0D]/55 px-2.5 py-1.5 text-[#5fc3c7]">
                          <span aria-hidden="true">💊</span>
                          <span className="truncate font-semibold">{clause(pick(organism.treatment, lang), 40) || '—'}</span>
                        </div>
                      </div>

                      <div
                        className="mt-4 flex items-center justify-between gap-2 border-t border-[#F2EFE6]/10 pt-3"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button type="button" aria-pressed={inCompare} onClick={() => toggleCompare(organism.id)} className={compareBtnCls(inCompare)}>
                          {inCompare ? `✓ ${t('Added', 'Ajouté')}` : `⚖️ ${t('Compare', 'Comparer')}`}
                        </button>
                        <button
                          type="button"
                          onClick={() => openDossier(organism.id)}
                          className="rounded-lg border-0 bg-[#167C80] px-4 py-2.5 text-sm font-semibold text-[#F2EFE6] transition-colors hover:bg-[#1a9096] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F2EFE6]"
                        >
                          {t('Study dossier', 'Ouvrir la fiche')} →
                        </button>
                      </div>
                    </article>
                  </li>
                );
              })}
            </ul>
          ) : (
            <ul className="m-0 mt-4 flex list-none flex-col gap-2 p-0">
              {visible.map(({ organism, solved, stars }) => {
                const inCompare = compareIds.includes(organism.id);
                return (
                  <li key={organism.id}>
                    <article
                      className={`flex flex-col gap-3 rounded-xl border bg-[#1D2A3A]/80 px-4 py-3 sm:flex-row sm:items-center sm:justify-between ${
                        inCompare ? 'border-[#B89A5A] ring-2 ring-[#B89A5A]/50' : solved ? 'border-[#2F7D5B]/70' : 'border-[#B89A5A]/30'
                      }`}
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <Specimen organism={organism} size="sm" />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="dl-display text-base font-bold text-[#F2EFE6]">{organism.names.en}</h2>
                            {hasStats && solved && (
                              <span className="rounded-full bg-[#2F7D5B] px-2 py-0.5 text-[10px] font-bold text-[#F2EFE6]">✓ {t('SOLVED', 'RÉSOLU')}</span>
                            )}
                            {hasStats && <Stars count={stars} label={t(`Mastery: ${stars} of 3 stars`, `Maîtrise : ${stars} étoile(s) sur 3`)} />}
                          </div>
                          <p className="mt-0.5 truncate text-sm text-[#B89A5A]">{getClassLabel(organism, lang)}</p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <button type="button" aria-pressed={inCompare} onClick={() => toggleCompare(organism.id)} className={compareBtnCls(inCompare)}>
                          {inCompare ? `✓ ${t('Added', 'Ajouté')}` : `⚖️ ${t('Compare', 'Comparer')}`}
                        </button>
                        <button
                          type="button"
                          onClick={() => openDossier(organism.id)}
                          className="rounded-lg border-0 bg-[#167C80] px-4 py-2 text-sm font-semibold text-[#F2EFE6] transition-colors hover:bg-[#1a9096] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F2EFE6]"
                        >
                          {t('Study dossier', 'Ouvrir la fiche')} →
                        </button>
                      </div>
                    </article>
                  </li>
                );
              })}
            </ul>
          )}
        </main>
      )}

      {/* ====================================================================
          VUE 2 — DOSSIER (fiche complète + auto-test)
         ==================================================================== */}
      {view === 'dossier' && activeEntry && (
        <main className="relative z-10 mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Index (grand écran) / liste déroulante (téléphone) */}
            <aside className="lg:col-span-3">
              <div className="lg:hidden">
                <label htmlFor="dossier-select" className="sr-only">
                  {t('Choose an organism', 'Choisir un organisme')}
                </label>
                <select
                  id="dossier-select"
                  value={activeEntry.organism.id}
                  onChange={(e) => {
                    setSelectedId(e.target.value);
                    setRevealed({});
                  }}
                  className={selectCls}
                >
                  {sortedOrganisms.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.names.en}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sticky top-24 hidden rounded-2xl border border-[#B89A5A]/25 bg-[#15202E]/90 p-3 shadow-xl lg:block">
                <p className="px-2 pb-2 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#B89A5A]">
                  {t('Atlas index', "Index de l'Atlas")} ({organisms.length})
                </p>
                <label htmlFor="dossier-index-search" className="sr-only">
                  {t('Filter the index', "Filtrer l'index")}
                </label>
                <input
                  id="dossier-index-search"
                  type="search"
                  value={indexQuery}
                  onChange={(e) => setIndexQuery(e.target.value)}
                  placeholder={t('Filter...', 'Filtrer...')}
                  autoComplete="off"
                  className="mb-2 w-full rounded-lg border border-[#F2EFE6]/20 bg-[#0B0D0D]/60 px-3 py-2 text-sm text-[#F2EFE6] placeholder-[#F2EFE6]/40 focus:border-[#B89A5A] focus:outline-none"
                />
                <div className="max-h-[60vh] space-y-1.5 overflow-y-auto pr-1">
                  {indexList.map(({ organism: o, solved }) => {
                    const active = o.id === activeEntry.organism.id;
                    return (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() => {
                          setSelectedId(o.id);
                          setRevealed({});
                        }}
                        className={`flex w-full items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B89A5A] ${
                          active
                            ? 'border-[#B89A5A] bg-gradient-to-r from-[#B89A5A]/20 to-[#167C80]/20 text-[#F2EFE6]'
                            : 'border-transparent bg-transparent text-[#F2EFE6]/70 hover:bg-[#0B0D0D]/50 hover:text-[#F2EFE6]'
                        }`}
                      >
                        <Specimen organism={o} size="sm" />
                        <span className="dl-display min-w-0 flex-1 truncate text-xs font-bold">{o.names.en}</span>
                        {hasStats && solved && <span className="shrink-0 text-[#2F7D5B]">✓</span>}
                      </button>
                    );
                  })}
                  {indexList.length === 0 && <p className="px-2 py-3 text-xs text-[#F2EFE6]/50">{t('No match.', 'Aucun résultat.')}</p>}
                </div>
              </div>
            </aside>

            {/* Fiche */}
            <div className="space-y-6 lg:col-span-9">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setView('atlas')}
                    className="rounded-lg border border-[#F2EFE6]/25 bg-transparent px-3.5 py-2 text-sm font-medium text-[#F2EFE6] hover:border-[#B89A5A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B89A5A]"
                  >
                    ← {t('Back to the Atlas', "Retour à l'Atlas")}
                  </button>
                  <button
                    type="button"
                    onClick={() => stepDossier(-1)}
                    aria-label={t('Previous organism', 'Organisme précédent')}
                    className="rounded-lg border border-[#F2EFE6]/25 bg-transparent px-3 py-2 text-sm text-[#F2EFE6] hover:border-[#B89A5A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B89A5A]"
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    onClick={() => stepDossier(1)}
                    aria-label={t('Next organism', 'Organisme suivant')}
                    className="rounded-lg border border-[#F2EFE6]/25 bg-transparent px-3 py-2 text-sm text-[#F2EFE6] hover:border-[#B89A5A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B89A5A]"
                  >
                    ›
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    aria-pressed={quizMode}
                    onClick={() => {
                      setQuizMode(!quizMode);
                      setRevealed({});
                    }}
                    className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-extrabold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F2EFE6] ${
                      quizMode
                        ? 'border-[#B89A5A] bg-[#B89A5A] text-[#0B0D0D] shadow-[0_0_20px_rgba(184,154,90,0.45)]'
                        : 'border-[#B89A5A]/50 bg-[#1D2A3A] text-[#B89A5A] hover:bg-[#B89A5A]/15'
                    }`}
                  >
                    {quizMode ? '🙈' : '👁'}{' '}
                    {quizMode ? t('Self-test ON (tap a card to reveal)', 'Auto-test actif (touchez une carte)') : t('Enable self-test mode', "Activer l'auto-test")}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCompareIds((prev) => {
                        const id = activeEntry.organism.id;
                        if (prev.includes(id)) return prev;
                        if (prev.length >= 2) return [prev[1], id];
                        return [...prev, id];
                      });
                      setView('diff');
                    }}
                    className="rounded-xl border border-[#167C80] bg-[#167C80]/20 px-3.5 py-2 text-xs font-bold text-[#5fc3c7] hover:bg-[#167C80] hover:text-[#F2EFE6] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F2EFE6]"
                  >
                    ⚖️ {t('Compare', 'Comparer')}
                  </button>
                </div>
              </div>

              {/* En-tête de la fiche */}
              <section className="relative overflow-hidden rounded-3xl border-2 border-[#B89A5A]/50 bg-gradient-to-br from-[#1E2D3F] via-[#162230] to-[#0D131C] p-6 shadow-[0_24px_60px_rgba(0,0,0,0.7)] sm:p-8">
                <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-[#B89A5A]/15 blur-3xl" />
                <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center">
                  <Specimen organism={activeEntry.organism} size="lg" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full border border-[#5fc3c7]/40 bg-[#167C80]/20 px-3 py-0.5 text-[11px] font-bold tracking-wide text-[#5fc3c7]">
                        {truncate(getClassLabel(activeEntry.organism, lang), 90)}
                      </span>
                      {hasStats && (
                        <Stars
                          count={activeEntry.stars}
                          label={t(`Mastery: ${activeEntry.stars} of 3 stars`, `Maîtrise : ${activeEntry.stars} étoile(s) sur 3`)}
                        />
                      )}
                    </div>
                    <h1 className="dl-display mt-2 text-3xl font-bold text-[#F2EFE6] sm:text-4xl">{activeEntry.organism.names.en}</h1>
                    <p className="text-sm italic text-[#F2EFE6]/55">{activeEntry.organism.names.fr}</p>

                    <div className="mt-3.5 flex flex-wrap gap-2">
                      {clause(pick(activeEntry.organism.transmission, lang), 70) && (
                        <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#7fd1a6]/40 bg-[#7fd1a6]/10 px-3 py-1 text-xs font-bold text-[#7fd1a6]">
                          🦟 {clause(pick(activeEntry.organism.transmission, lang), 70)}
                        </span>
                      )}
                      {typeof activeEntry.organism.eosinophilia === 'boolean' && (
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 text-xs font-bold ${
                            activeEntry.organism.eosinophilia
                              ? 'border-[#B89A5A]/50 bg-[#B89A5A]/15 text-[#B89A5A]'
                              : 'border-[#F2EFE6]/20 bg-[#0B0D0D]/50 text-[#F2EFE6]/60'
                          }`}
                        >
                          🩸{' '}
                          {activeEntry.organism.eosinophilia
                            ? t('Eosinophilia: POSITIVE', 'Hyperéosinophilie : POSITIVE')
                            : t('Eosinophilia: NEGATIVE', 'Hyperéosinophilie : NÉGATIVE')}
                        </span>
                      )}
                      {clause(pick(activeEntry.organism.geographicDistribution, lang), 70) && (
                        <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#F2EFE6]/15 bg-[#0B0D0D]/50 px-3 py-1 text-xs font-semibold text-[#F2EFE6]/80">
                          🌍 {clause(pick(activeEntry.organism.geographicDistribution, lang), 70)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {(() => {
                  const hook = hookFor(activeEntry.organism);
                  return (
                    <div className="mt-6 rounded-2xl border border-[#B89A5A]/50 bg-gradient-to-r from-[#B89A5A]/20 via-[#B89A5A]/10 to-transparent p-4">
                      <p className="text-xs font-extrabold tracking-[0.15em] text-[#B89A5A]">
                        ✨ {hook.long ? t('EXAM MASTER TAKEAWAY', "SYNTHÈSE CLÉ POUR L'EXAMEN") : hook.label}
                      </p>
                      <p className="mt-1.5 text-sm font-medium leading-relaxed text-[#F2EFE6]">
                        {hook.long ? hook.text : truncate(pick(activeEntry.organism.diagnosis, lang), 260) || '—'}
                      </p>
                    </div>
                  );
                })()}
              </section>

              {/* Classification (liste à puces, comme dans le cours) */}
              <Taxonomy organism={activeEntry.organism} lang={lang} t={t} />

              {/* Schéma du cycle (étapes automatiques à partir du texte du cycle) */}
              {(() => {
                const steps = splitSteps(pick(activeEntry.organism.lifecycle, lang));
                if (steps.length === 0) return null;
                return (
                  <section className="rounded-3xl border border-[#167C80]/45 bg-[#131D29]/90 p-6 shadow-xl">
                    <div className="mb-4 flex items-center justify-between gap-2">
                      <h2 className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#5fc3c7]">
                        🔄 {t('Life cycle & transmission, step by step', 'Cycle & transmission, étape par étape')}
                      </h2>
                      <span className="text-xs text-[#F2EFE6]/50">
                        {steps.length} {steps.length === 1 ? t('step', 'étape') : t('steps', 'étapes')}
                      </span>
                    </div>
                    <ol className="m-0 grid list-none grid-cols-1 gap-4 p-0 sm:grid-cols-2 xl:grid-cols-4">
                      {steps.map((step, idx) => (
                        <li key={idx} className="relative rounded-2xl border border-[#B89A5A]/30 bg-gradient-to-b from-[#1D2A3A] to-[#0E151E] p-4 shadow-md">
                          <div className="flex items-center justify-between gap-2">
                            <span className="rounded-md bg-[#B89A5A]/20 px-2 py-0.5 text-[10px] font-extrabold text-[#B89A5A]">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            {idx < steps.length - 1 && (
                              <span className="hidden text-[#B89A5A] xl:block" aria-hidden="true">
                                →
                              </span>
                            )}
                          </div>
                          <p className="mt-2 text-xs leading-relaxed text-[#F2EFE6]/85">{step}</p>
                        </li>
                      ))}
                    </ol>
                  </section>
                );
              })()}

              {/* Cartes d'étude (avec auto-test) */}
              <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <RecallCard
                  id="morph"
                  title={`🔬 ${t('1. Morphology & microscopy', '1. Morphologie & microscopie')}`}
                  color="text-[#5fc3c7]"
                  border="border-[#5fc3c7]/40"
                  quizMode={quizMode}
                  revealed={revealed.morph}
                  onToggle={toggleReveal}
                  hint={t('Recall the key microscopic features...', 'Rappelez-vous les signes microscopiques...')}
                >
                  <p className="text-sm leading-relaxed text-[#F2EFE6]/90">{pick(activeEntry.organism.morphology, lang) || '—'}</p>
                </RecallCard>

                <RecallCard
                  id="clin"
                  title={`🩺 ${t('2. Clinical picture', '2. Tableaux cliniques')}`}
                  color="text-[#8fb0d6]"
                  border="border-[#8fb0d6]/40"
                  quizMode={quizMode}
                  revealed={revealed.clin}
                  onToggle={toggleReveal}
                  hint={t('Recall the hallmark clinical signs...', 'Rappelez-vous les signes cliniques...')}
                >
                  <FieldValue
                    field={{
                      kind: 'list',
                      value: Array.isArray(activeEntry.organism.clinicalManifestations)
                        ? activeEntry.organism.clinicalManifestations
                        : (activeEntry.organism.clinicalManifestations && activeEntry.organism.clinicalManifestations[lang]) || [],
                    }}
                    t={t}
                  />
                </RecallCard>

                <RecallCard
                  id="diag"
                  title={`🧪 ${t('3. Diagnosis', '3. Diagnostic')}`}
                  color="text-[#B89A5A]"
                  border="border-[#B89A5A]/45"
                  quizMode={quizMode}
                  revealed={revealed.diag}
                  onToggle={toggleReveal}
                  hint={t('Recall the confirmatory test...', "Rappelez-vous l'examen diagnostique clé...")}
                >
                  <p className="text-sm leading-relaxed text-[#F2EFE6]/90">{pick(activeEntry.organism.diagnosis, lang) || '—'}</p>
                </RecallCard>

                <RecallCard
                  id="tx"
                  title={`💊 ${t('4. Treatment', '4. Traitement')}`}
                  color="text-[#7fd1a6]"
                  border="border-[#2F7D5B]/55"
                  quizMode={quizMode}
                  revealed={revealed.tx}
                  onToggle={toggleReveal}
                  hint={t('Recall the first-line drug...', 'Rappelez-vous le traitement de 1ère intention...')}
                >
                  <p className="text-sm leading-relaxed text-[#F2EFE6]/90">{pick(activeEntry.organism.treatment, lang) || '—'}</p>
                </RecallCard>

                <RecallCard
                  id="trans"
                  title={`🦟 ${t('5. Transmission', '5. Transmission')}`}
                  color="text-[#7fd1a6]"
                  border="border-[#7fd1a6]/35"
                  quizMode={quizMode}
                  revealed={revealed.trans}
                  onToggle={toggleReveal}
                  hint={t('Recall how it is transmitted...', 'Rappelez-vous le mode de transmission...')}
                >
                  <p className="text-sm leading-relaxed text-[#F2EFE6]/90">{pick(activeEntry.organism.transmission, lang) || '—'}</p>
                </RecallCard>

                <RecallCard
                  id="geo"
                  title={`🌍 ${t('6. Distribution & eosinophilia', '6. Répartition & éosinophilie')}`}
                  color="text-[#B89A5A]"
                  border="border-[#B89A5A]/35"
                  quizMode={quizMode}
                  revealed={revealed.geo}
                  onToggle={toggleReveal}
                  hint={t('Recall where it occurs and the eosinophilia...', "Rappelez-vous la répartition et l'éosinophilie...")}
                >
                  <p className="text-sm leading-relaxed text-[#F2EFE6]/90">{pick(activeEntry.organism.geographicDistribution, lang) || '—'}</p>
                  {typeof activeEntry.organism.eosinophilia === 'boolean' && (
                    <p className="mt-2 text-sm font-semibold text-[#B89A5A]">
                      🩸 {t('Eosinophilia', 'Hyperéosinophilie')}: {activeEntry.organism.eosinophilia ? t('Yes', 'Oui') : t('No', 'Non')}
                    </p>
                  )}
                </RecallCard>
              </section>
            </div>
          </div>
        </main>
      )}

      {/* ====================================================================
          VUE 3 — COMPARATEUR
         ==================================================================== */}
      {view === 'diff' && effA && effB && (
        <main className="relative z-10 mx-auto max-w-6xl px-4 py-6 pb-16 sm:px-6 sm:py-8">
          <div className="rounded-3xl border border-[#B89A5A]/40 bg-[#15202E]/95 p-5 shadow-2xl sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F2EFE6]/10 pb-4">
              <div>
                <p className="text-[11px] font-extrabold tracking-[0.16em] text-[#B89A5A]">
                  ⚖️ {t('DIFFERENTIAL COMPARISON', 'COMPARAISON DIFFÉRENTIELLE')}
                </p>
                <h1 className="dl-display mt-1 text-2xl font-bold text-[#F2EFE6]">{t('Side-by-side comparison', 'Comparaison côte à côte')}</h1>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#B89A5A]/45 bg-[#0B0D0D]/70 px-3.5 py-2 text-xs font-bold text-[#B89A5A]">
                <input type="checkbox" checked={diffOnly} onChange={(e) => setDiffOnly(e.target.checked)} className="h-4 w-4 accent-[#B89A5A]" />
                {t('Show only differences', 'Afficher seulement les différences')} ({diffCount}/{compareRows.length})
              </label>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
              {[
                { slot: 0, org: effA, other: effB, border: 'border-[#B89A5A]/60', tint: 'text-[#B89A5A]', label: t('SPECIMEN A', 'SPÉCIMEN A'), id: 'compare-a' },
                { slot: 1, org: effB, other: effA, border: 'border-[#5fc3c7]/60', tint: 'text-[#5fc3c7]', label: t('SPECIMEN B', 'SPÉCIMEN B'), id: 'compare-b' },
              ].map(({ slot, org, other, border, tint, label, id }) => (
                <div key={slot} className={`flex items-center gap-3.5 rounded-2xl border ${border} bg-[#0B0D0D]/70 p-3.5`}>
                  <Specimen organism={org} size="md" />
                  <div className="min-w-0 flex-1">
                    <label htmlFor={id} className={`text-[10px] font-extrabold tracking-[0.15em] ${tint}`}>
                      {label}
                    </label>
                    <select id={id} value={org.id} onChange={(e) => setCompareSlot(slot, e.target.value)} className={`${selectCls} mt-1`}>
                      {sortedOrganisms.map((o) => (
                        <option key={o.id} value={o.id} disabled={o.id === other.id}>
                          {o.names.en}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ))}
            </div>

            {shownRows.length === 0 ? (
              <p className="mt-6 rounded-xl border border-dashed border-[#2F7D5B]/60 px-4 py-10 text-center text-sm text-[#7fd1a6]">
                {t('These two sheets say the same thing in every section.', 'Ces deux fiches disent la même chose dans toutes les rubriques.')}
              </p>
            ) : (
              <div className="mt-6 space-y-4">
                {shownRows.map(({ a, b, same }) => (
                  <section
                    key={a.key}
                    className={`rounded-2xl border p-4 sm:p-5 ${same ? 'border-[#2F7D5B]/35 bg-[#1D2A3A]/40' : 'border-[#B89A5A]/45 bg-[#1D2A3A]/85'}`}
                  >
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <h3 className={`text-[11px] font-bold tracking-[0.14em] ${a.color}`}>
                        {a.icon} {a.label}
                      </h3>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold tracking-wider ${
                          same ? 'bg-[#2F7D5B]/25 text-[#7fd1a6]' : 'bg-[#B89A5A]/20 text-[#B89A5A]'
                        }`}
                      >
                        {same ? `= ${t('SAME', 'IDENTIQUE')}` : `≠ ${t('DIFFERENT', 'DIFFÉRENT')}`}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:divide-x md:divide-[#F2EFE6]/10">
                      <div className="min-w-0">
                        <p className="mb-1 text-xs font-bold text-[#B89A5A]">{effA.names.en}</p>
                        <FieldValue field={a} t={t} />
                      </div>
                      <div className="min-w-0 md:pl-5">
                        <p className="mb-1 text-xs font-bold text-[#5fc3c7]">{effB.names.en}</p>
                        <FieldValue field={b} t={t} />
                      </div>
                    </div>
                  </section>
                ))}
              </div>
            )}
          </div>
        </main>
      )}

      {/* ====================================================================
          BARRE DE COMPARAISON (Atlas)
         ==================================================================== */}
      {view === 'atlas' && compareIds.length > 0 && (
        <div
          className="fixed inset-x-0 bottom-0 z-40 border-t border-[#B89A5A]/50 bg-[#1D2A3A]/95 shadow-[0_-10px_30px_-10px_rgba(0,0,0,0.8)] backdrop-blur"
          role="region"
          aria-label={t('Comparison', 'Comparaison')}
        >
          <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-[#B89A5A]">⚖️ {t('Compare', 'Comparer')}</span>
              {compareIds.map((id) => {
                const o = organisms.find((x) => x.id === id);
                if (!o) return null;
                return (
                  <span
                    key={id}
                    className="inline-flex max-w-full items-center gap-2 rounded-full border border-[#B89A5A]/60 bg-[#B89A5A]/10 py-1 pl-3 pr-1 text-sm text-[#F2EFE6]"
                  >
                    <span className="truncate">{o.names.en}</span>
                    <button
                      type="button"
                      onClick={() => toggleCompare(id)}
                      aria-label={t(`Remove ${o.names.en}`, `Retirer ${o.names.en}`)}
                      className="rounded-full border-0 bg-transparent px-2 py-0.5 text-[#F2EFE6]/70 hover:text-[#B89A5A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B89A5A]"
                    >
                      ✕
                    </button>
                  </span>
                );
              })}
              {compareIds.length === 1 && <span className="text-xs text-[#F2EFE6]/60">{t('Pick one more to compare.', 'Choisissez-en un deuxième.')}</span>}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCompareIds([])}
                className="rounded-lg border border-[#F2EFE6]/25 bg-transparent px-3 py-2 text-sm font-medium text-[#F2EFE6]/80 hover:border-[#B89A5A] hover:text-[#B89A5A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B89A5A]"
              >
                {t('Clear', 'Vider')}
              </button>
              <button
                type="button"
                disabled={compareIds.length < 2}
                onClick={() => setView('diff')}
                className="rounded-lg border-0 bg-[#167C80] px-5 py-2.5 text-sm font-semibold text-[#F2EFE6] transition-colors hover:bg-[#1a9096] disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F2EFE6]"
              >
                {t('Compare now', 'Comparer')} →
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ParasiteDirectory;