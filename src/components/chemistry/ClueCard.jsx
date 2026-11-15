import { useMemo, useState } from 'react';
import {
  Hexagon, Zap, FlaskConical, Layers, Droplets, Activity, Stethoscope, Skull,
  Lock, Eye, ZoomIn,
} from 'lucide-react';
import MoleculeViewer from './MoleculeViewer';
import MoleculeModal from './MoleculeModal';
import { CLUE_META, pick } from '../../utils/chemistryItems';

const ICONS = {
  skeleton: Hexagon, mechanism: Zap, synthesis: FlaskConical, sar: Layers,
  physchem: Droplets, metabolism: Activity, indications: Stethoscope, toxicity: Skull,
};

const DOT = {
  essential: 'bg-[#B89A5A]',
  modulable: 'bg-[#167C80]',
  toxicophore: 'bg-[#D9534F]',
  'prodrug-site': 'bg-[#3F628C]',
};

const VISUAL_LABEL = {
  scaffold:      { fr: 'Squelette de base', en: 'Core scaffold' },
  pharmacophore: { fr: 'Pharmacophore & RSA', en: 'Pharmacophore & SAR' },
  full:          { fr: 'Structure complète', en: 'Full structure' },
};

export function SarLegend({ items, lang }) {
  return (
    <ul className="space-y-2">
      {items.map((a, i) => (
        <li key={i} className="flex gap-2 text-xs leading-relaxed text-[#F2EFE6]/80">
          <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${DOT[a.type] || DOT.modulable}`} />
          <span>
            <strong className="text-[#F2EFE6]">{pick(a.label, lang)}</strong> — {pick(a.text, lang)}
          </span>
        </li>
      ))}
    </ul>
  );
}

export default function ClueCard({ item, clue, index, total, lang, revealed, onReveal }) {
  const [zoomOpen, setZoomOpen] = useState(false);
  const Icon = ICONS[clue.key];
  const s = item.structure;

  const visual = useMemo(() => {
    if (!s || clue.visual === 'none') return null;
    if (clue.visual === 'scaffold') return { smiles: s.scaffoldSmiles, hl: undefined, notes: undefined };
    if (clue.visual === 'pharmacophore') {
      const hl = (s.sarAnnotations || []).flatMap((a) => a.atomIndices || []);
      return {
        smiles: (s.pharmacophore && s.pharmacophore.smiles) || s.smiles,
        hl: hl.length ? hl : undefined,
        notes: s.sarAnnotations,
      };
    }
    return { smiles: s.smiles, hl: undefined, notes: undefined };
  }, [s, clue.visual]);

  const label = clue.visual !== 'none' ? VISUAL_LABEL[clue.visual][lang] : '';

  return (
    <article
      className={`relative overflow-hidden rounded-2xl border bg-[#1D2A3A]/60 backdrop-blur transition-all ${
        revealed ? 'border-[#B89A5A]/40' : 'border-[#B89A5A]/15'
      }`}
    >
      <header className="flex items-center justify-between gap-3 border-b border-[#B89A5A]/15 px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#B89A5A]/15 text-[#B89A5A]">
            <Icon size={16} />
          </span>
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-[0.18em] text-[#B89A5A]">
              {lang === 'fr' ? 'Indice' : 'Clue'} {index + 1}/{total}
            </p>
            <h4 className="truncate text-sm font-semibold text-[#F2EFE6]">{CLUE_META[clue.key][lang]}</h4>
          </div>
        </div>
        {!revealed && <Lock size={16} className="shrink-0 text-[#F2EFE6]/40" />}
      </header>

      <div className="relative">
        <div
          className={`flex flex-col gap-4 p-4 md:flex-row md:items-stretch ${
            revealed ? '' : 'pointer-events-none select-none blur-md'
          }`}
          aria-hidden={!revealed}
        >
          <p className="flex-1 text-sm leading-relaxed text-[#F2EFE6]/90 md:text-[15px]">
            {pick(clue.text, lang)}
          </p>

          {visual && visual.smiles && (
            <figure className="w-full shrink-0 md:w-72">
              <div className="group relative rounded-xl border border-[#B89A5A]/25 bg-[#0B0D0D]/70 p-2">
                <MoleculeViewer
                  smiles={visual.smiles}
                  imageUrl={clue.visual === 'full' && s ? s.imageUrl : undefined}
                  width={400}
                  height={280}
                  highlightAtoms={visual.hl}
                  className="aspect-[10/7] w-full"
                  alt={label}
                />
                <button
                  type="button"
                  onClick={() => setZoomOpen(true)}
                  className="absolute right-2 top-2 rounded-lg border border-[#B89A5A]/30 bg-[#0B0D0D]/80 p-1.5 text-[#F2EFE6] opacity-100 transition hover:bg-[#B89A5A]/20 md:opacity-0 md:group-hover:opacity-100"
                  aria-label={lang === 'fr' ? 'Agrandir' : 'Enlarge'}
                >
                  <ZoomIn size={14} />
                </button>
              </div>
              <figcaption className="mt-1.5 text-center text-[11px] text-[#F2EFE6]/50">
                {label}
                {clue.visual === 'scaffold' && s && s.scaffoldName ? ` — ${pick(s.scaffoldName, lang)}` : ''}
              </figcaption>
            </figure>
          )}
        </div>

        {!revealed && (
          <div className="absolute inset-0 flex items-center justify-center">
            <button
              type="button"
              onClick={onReveal}
              className="inline-flex items-center gap-2 rounded-xl border border-[#B89A5A]/60 bg-[#B89A5A] px-5 py-2.5 text-sm font-semibold text-[#0B0D0D] shadow-lg transition hover:brightness-110 active:scale-95"
            >
              <Eye size={16} />
              {lang === 'fr' ? "Révéler l'indice" : 'Reveal clue'}
            </button>
          </div>
        )}
      </div>

      {visual && visual.smiles && (
        <MoleculeModal
          open={zoomOpen}
          onClose={() => setZoomOpen(false)}
          title={`${CLUE_META[clue.key][lang]} — ${label}`}
          smiles={visual.smiles}
          imageUrl={clue.visual === 'full' && s ? s.imageUrl : undefined}
          highlightAtoms={visual.hl}
          footer={visual.notes && visual.notes.length ? <SarLegend items={visual.notes} lang={lang} /> : undefined}
        />
      )}
    </article>
  );
}