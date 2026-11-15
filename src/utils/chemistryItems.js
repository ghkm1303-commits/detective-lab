export const pick = (v, lang) => (v && (v[lang] ?? v.fr ?? v.en)) || '';

export const CLUE_ORDER = [
  'skeleton', 'mechanism', 'synthesis', 'sar',
  'physchem', 'metabolism', 'indications', 'toxicity',
];

export const CLUE_META = {
  skeleton:    { fr: 'Classe chimique & squelette', en: 'Chemical class & skeleton' },
  mechanism:   { fr: "Mécanisme d'action",          en: 'Mechanism of action' },
  synthesis:   { fr: 'Synthèse / origine',          en: 'Synthesis / origin' },
  sar:         { fr: 'Relation structure-activité', en: 'Structure-activity relationship' },
  physchem:    { fr: 'Propriétés physico-chimiques', en: 'Physicochemical properties' },
  metabolism:  { fr: 'Métabolisme',                 en: 'Metabolism' },
  indications: { fr: 'Indications cliniques',       en: 'Clinical indications' },
  toxicity:    { fr: 'Effets indésirables',         en: 'Adverse effects' },
};

const DEFAULT_VISUAL = { skeleton: 'scaffold', sar: 'pharmacophore' };

export function mergeStructures(molecules, overlay) {
  return molecules.map((m) => ({ ...m, structure: overlay[m.id] }));
}

export function buildClues(item) {
  const s = item.structure;
  return CLUE_ORDER.filter((k) => item.clues[k]).map((key) => {
    let visual = DEFAULT_VISUAL[key] ?? 'none';
    if (visual === 'scaffold' && !(s && s.scaffoldSmiles)) visual = 'none';
    if (
      visual === 'pharmacophore' &&
      !((s && s.pharmacophore && s.pharmacophore.smiles) || (s && s.sarAnnotations && s.sarAnnotations.length))
    )
      visual = 'none';
    return { key, text: item.clues[key], visual };
  });
}