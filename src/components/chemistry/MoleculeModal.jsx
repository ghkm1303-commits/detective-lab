import { useCallback, useEffect, useState } from 'react';
import { X, ZoomIn, ZoomOut, Maximize2 } from 'lucide-react';
import MoleculeViewer from './MoleculeViewer';

const MIN = 0.6;
const MAX = 3;
const BASE_WIDTH = 520; // dimensions de la structure à 100 %
const BASE_HEIGHT = 380;

// Styles en ligne : ils passent devant le CSS global qui colore tous les <button> en blanc
const btnStyle = (disabled) => ({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 36,
  height: 36,
  padding: 0,
  background: 'rgba(184, 154, 90, 0.12)',
  border: '1px solid rgba(184, 154, 90, 0.5)',
  borderRadius: 8,
  color: '#F2EFE6',
  cursor: disabled ? 'not-allowed' : 'pointer',
  opacity: disabled ? 0.35 : 1,
  boxShadow: 'none',
});

export default function MoleculeModal({
  open, onClose, title, smiles, imageUrl, highlightAtoms, footer,
}) {
  const [zoom, setZoom] = useState(1);

  const onKey = useCallback(
    (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === '+' || e.key === '=') setZoom((z) => Math.min(MAX, z + 0.25));
      if (e.key === '-') setZoom((z) => Math.max(MIN, z - 0.25));
    },
    [onClose]
  );

  useEffect(() => {
    if (!open) return undefined;
    setZoom(1);
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onKey]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="flex max-h-full w-full max-w-3xl flex-col rounded-2xl border border-[#B89A5A]/30 bg-[#0B0D0D] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-[#B89A5A]/20 px-4 py-3">
          <h3 className="truncate text-sm font-semibold tracking-wide text-[#B89A5A]">{title}</h3>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              style={btnStyle(zoom <= MIN)}
              onClick={() => setZoom((z) => Math.max(MIN, z - 0.25))}
              disabled={zoom <= MIN}
              aria-label="Zoom out"
            >
              <ZoomOut size={18} color="#F2EFE6" />
            </button>
            <span className="w-12 text-center text-xs tabular-nums text-[#F2EFE6]/70">{Math.round(zoom * 100)}%</span>
            <button
              type="button"
              style={btnStyle(zoom >= MAX)}
              onClick={() => setZoom((z) => Math.min(MAX, z + 0.25))}
              disabled={zoom >= MAX}
              aria-label="Zoom in"
            >
              <ZoomIn size={18} color="#F2EFE6" />
            </button>
            <button type="button" style={btnStyle(false)} onClick={() => setZoom(1)} aria-label="Reset zoom">
              <Maximize2 size={18} color="#F2EFE6" />
            </button>
            <button type="button" style={btnStyle(false)} onClick={onClose} aria-label="Close">
              <X size={18} color="#F2EFE6" />
            </button>
          </div>
        </div>

        <div className="min-h-[40vh] flex-1 overflow-auto p-4" style={{ colorScheme: 'dark' }}>
          <div
            className="mx-auto"
            style={{ width: `${Math.round(BASE_WIDTH * zoom)}px`, height: `${Math.round(BASE_HEIGHT * zoom)}px` }}
          >
            <MoleculeViewer
              smiles={smiles}
              imageUrl={imageUrl}
              width={700}
              height={500}
              highlightAtoms={highlightAtoms}
              className="h-full w-full"
              alt={title}
            />
          </div>
        </div>

        {footer && (
          <div className="max-h-[30vh] overflow-auto border-t border-[#B89A5A]/20 p-4" style={{ colorScheme: 'dark' }}>
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}