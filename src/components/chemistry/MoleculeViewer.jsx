import { memo, useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';

// OpenChemLib est chargé à la demande (une seule fois), pour ne pas alourdir le démarrage de l'app
let oclPromise = null;
const loadOCL = () => {
  if (!oclPromise) oclPromise = import('openchemlib').then((m) => m.default || m);
  return oclPromise;
};

// Couleurs adaptées au fond sombre (le noir des liaisons devient crème)
const DARK_MAP = {
  'rgb(0,0,0)': 'rgb(232,228,216)',
  'rgb(48,80,248)': 'rgb(120,170,255)',
  'rgb(255,13,13)': 'rgb(255,120,120)',
};

const recolor = (svg, theme) =>
  theme === 'dark' ? Object.keys(DARK_MAP).reduce((acc, k) => acc.split(k).join(DARK_MAP[k]), svg) : svg;

function MoleculeViewerBase({
  smiles,
  imageUrl,
  width = 400,
  height = 300,
  theme = 'dark',
  highlightAtoms,
  className = '',
  alt = 'Chemical structure',
}) {
  const [svg, setSvg] = useState(null);
  const [error, setError] = useState(null);
  const hlKey = highlightAtoms ? highlightAtoms.join(',') : '';

  useEffect(() => {
    setSvg(null);
    setError(null);
    if (!smiles) return undefined;
    let cancelled = false;

    loadOCL()
      .then((OCL) => {
        if (cancelled) return;
        const mol = OCL.Molecule.fromSmiles(smiles);

        // Surbrillance de certains atomes (ex. groupes importants pour la RSA)
        try {
          (highlightAtoms || []).forEach((i) => mol.setAtomColor(i, OCL.Molecule.cAtomColorOrange));
        } catch (e) {
          /* surbrillance facultative */
        }

        const id = `m${Math.random().toString(36).slice(2, 9)}`;
        let out = mol.toSVG(width, height, id, {
          autoCrop: true,
          autoCropMargin: 8,
          strokeWidth: 1.5,
          suppressChiralText: true,
          suppressCIPParity: true,
          suppressESR: true,
          noStereoProblem: true,
        });

        // Le SVG remplit son conteneur (le ratio est conservé grâce au viewBox)
        out = out.replace(
          /(<svg[^>]*?)\swidth="[^"]*"\s+height="[^"]*"/,
          '$1 style="width:100%;height:100%;display:block"'
        );
        if (!cancelled) setSvg(recolor(out, theme));
      })
      .catch((e) => {
        console.error('[MoleculeViewer] échec pour', smiles, e);
        if (!cancelled) setError(String((e && e.message) || e));
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [smiles, width, height, theme, hlKey]);

  if ((!smiles || error) && imageUrl) {
    return <img src={imageUrl} alt={alt} className={`object-contain ${className}`} loading="lazy" />;
  }
  if (!smiles || error) {
    return (
      <div className={`flex flex-col items-center justify-center gap-1 p-2 text-center text-xs text-[#F2EFE6]/60 ${className}`}>
        <span className="inline-flex items-center gap-2">
          <AlertTriangle size={14} /> Structure unavailable
        </span>
        {error && <span className="break-all text-[10px] opacity-80">{error}</span>}
      </div>
    );
  }
  if (!svg) {
    return <div className={className} aria-busy="true" />;
  }
  return (
    <div
      role="img"
      aria-label={alt}
      className={`flex items-center justify-center ${className}`}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}

const MoleculeViewer = memo(MoleculeViewerBase);
export { MoleculeViewer };
export default MoleculeViewer;