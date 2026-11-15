import { useMemo, useState } from 'react';
import ClueCard from './ClueCard';
import MoleculeViewer from './MoleculeViewer';
import { buildClues, mergeStructures, pick } from '../../utils/chemistryItems';
import chemistry from '../../data/therapeutic_chemistry.json';
import structures from '../../data/structures.json';

export default function ClueListExample({ moleculeId, lang }) {
  const item = useMemo(
    () => mergeStructures(chemistry.molecules, structures).find((m) => m.id === moleculeId),
    [moleculeId]
  );
  const clues = useMemo(() => (item ? buildClues(item) : []), [item]);
  const [revealedCount, setRevealedCount] = useState(0);
  const [solved, setSolved] = useState(false);

  if (!item) return null;

  return (
    <section className="mx-auto w-full max-w-3xl space-y-3 p-3 sm:p-4">
      {clues.slice(0, Math.max(revealedCount + 1, 1)).map((c, i) => (
        <ClueCard
          key={c.key}
          item={item}
          clue={c}
          index={i}
          total={clues.length}
          lang={lang}
          revealed={i < revealedCount}
          onReveal={() => setRevealedCount((n) => Math.max(n, i + 1))}
        />
      ))}

      {solved && item.structure && (
        <div className="rounded-2xl border border-[#2F7D5B]/50 bg-[#2F7D5B]/10 p-4 text-center">
          <h3 className="mb-2 text-lg font-semibold text-[#F2EFE6]">{pick(item.names, lang)}</h3>
          <MoleculeViewer
            smiles={item.structure.smiles}
            imageUrl={item.structure.imageUrl}
            width={500}
            height={340}
            className="mx-auto aspect-[25/17] w-full max-w-md"
          />
        </div>
      )}

      <button className="text-xs text-[#F2EFE6]/50 underline" onClick={() => setSolved((v) => !v)}>
        toggle answer screen (demo)
      </button>
    </section>
  );
}