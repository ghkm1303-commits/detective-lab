import React, { useEffect, useMemo, useRef, useState } from 'react';
import { THEMES, chapterLabel, getClassLabel, normalize, pickText } from '../../utils/therapeuticChemistry';
import '../../tailwind.css';
import '../../detective.css';

// Lit l'historique de jeu enregistré dans le navigateur, molécule par molécule
const readSolved = (userId) => {
  const solved = new Set();
  if (!userId) return solved;
  try {
    const raw = JSON.parse(localStorage.getItem(`stats_${userId}`));
    ((raw && raw.gameHistory) || []).forEach((g) => {
      if (g.drugName && (g.score || 0) > 0) solved.add(g.drugName);
    });
  } catch (err) {
    // pas de stats : tout s'affiche comme "nouveau"
  }
  return solved;
};

const truncate = (text, max) => {
  const s = String(text || '');
  return s.length > max ? `${s.slice(0, max).trimEnd()}…` : s;
};

const ChemistryDirectory = ({
  molecules = [],
  chapters = [],
  onBack,
  currentLang,
  userId,
  initialSearch = '',
  initialOpenId = null,
}) => {
  const lang = currentLang === 'fr' ? 'fr' : 'en';
  const t = (en, fr) => (currentLang === 'en' ? en : fr);

  const [query, setQuery] = useState(initialSearch || '');
  const [selectedChapter, setSelectedChapter] = useState(null);
  const [selected, setSelected] = useState(() =>
    initialOpenId ? molecules.find((m) => m.id === initialOpenId) || null : null
  );
  const closeRef = useRef(null);

  const solvedSet = useMemo(() => readSolved(userId), [userId]);
  const hasStats = Boolean(userId);

  const visible = useMemo(() => {
    const q = normalize(query);
    return molecules.filter((m) => {
      if (selectedChapter && m.lessonId !== selectedChapter) return false;
      if (!q) return true;
      return (
        normalize(m.names && m.names.en).includes(q) ||
        normalize(m.names && m.names.fr).includes(q) ||
        normalize(getClassLabel(m, 'en')).includes(q) ||
        normalize(getClassLabel(m, 'fr')).includes(q)
      );
    });
  }, [molecules, query, selectedChapter]);

  useEffect(() => {
    if (!selected) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setSelected(null);
    };
    document.addEventListener('keydown', onKey);
    if (closeRef.current) closeRef.current.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, [selected]);

  const chipCls = (on) =>
    `rounded-full border px-3.5 py-2 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F2EFE6] ${
      on
        ? 'border-[#B89A5A] bg-[#B89A5A] text-[#0B0D0D]'
        : 'border-[#F2EFE6]/25 bg-transparent text-[#F2EFE6]/80 hover:border-[#B89A5A]/60'
    }`;

  const solvedTotal = molecules.filter((m) => solvedSet.has(m.names.en)).length;

  return (
    <div className="dl-app relative isolate overflow-x-clip">
      <div className="dl-app-bg" aria-hidden="true" />

      <header className="sticky top-0 z-30 border-b border-[#B89A5A]/25 bg-[#1D2A3A]/95 shadow-lg shadow-black/30 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 rounded-lg border border-[#F2EFE6]/25 bg-transparent px-3.5 py-2 text-sm font-medium text-[#F2EFE6] transition-colors hover:border-[#B89A5A] hover:text-[#B89A5A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B89A5A]"
          >
            <span aria-hidden="true">←</span> {t('Back to Game Modes', 'Retour aux modes de jeu')}
          </button>
          <span className="hidden text-sm font-semibold text-[#B89A5A] sm:block">
            💊 {t('Therapeutic Chemistry', 'Chimie Thérapeutique')}
          </span>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6 sm:pt-10">
        <div className="dl-fade-in">
          <p className="inline-block rounded-full border border-[#B89A5A] bg-[#B89A5A]/10 px-3 py-1 text-[11px] font-semibold tracking-[0.14em] text-[#B89A5A]">
            📖 {t('MODULE ARCHIVE', 'LES ARCHIVES')}
          </p>
          <h1 className="dl-display mt-4 text-[1.65rem] font-bold leading-tight text-[#F2EFE6] sm:text-4xl">
            {t('Therapeutic Chemistry Study Mode', 'Mode Étude - Chimie Thérapeutique')}
          </h1>

          {hasStats && molecules.length > 0 && (
            <div className="mt-4 max-w-md">
              <p className="text-sm text-[#F2EFE6]/70">
                {t(
                  `${solvedTotal} of ${molecules.length} compounds solved`,
                  `${solvedTotal} molécules sur ${molecules.length} résolues`
                )}
              </p>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#F2EFE6]/10">
                <div
                  className="h-full rounded-full bg-[#2F7D5B] transition-all duration-700"
                  style={{ width: `${Math.round((solvedTotal / molecules.length) * 100)}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* ============ RECHERCHE ET FILTRES ============ */}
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
              {t('Search compounds', 'Rechercher une molécule')}
            </label>
            <input
              id="archive-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('Search by name or class...', 'Rechercher par nom ou classe...')}
              autoComplete="off"
              className="dl-input-bare"
            />
          </form>

          <div className="flex flex-wrap gap-2" role="group" aria-label={t('Chapter', 'Chapitre')}>
            <button type="button" aria-pressed={!selectedChapter} onClick={() => setSelectedChapter(null)} className={chipCls(!selectedChapter)}>
              {t('All', 'Tous')} ({molecules.length})
            </button>
            {chapters.map((c) => {
              const count = molecules.filter((m) => m.lessonId === c.id).length;
              if (count === 0) return null;
              const on = selectedChapter === c.id;
              return (
                <button key={c.id} type="button" aria-pressed={on} onClick={() => setSelectedChapter(c.id)} className={chipCls(on)}>
                  {c.id}. {pickText(c.names, lang)} ({count})
                </button>
              );
            })}
          </div>

          <p className="text-sm text-[#F2EFE6]/55" role="status" aria-live="polite">
            {visible.length} {visible.length === 1 ? t('compound', 'molécule') : t('compounds', 'molécules')}
          </p>
        </div>

        {/* ============ CARTES ============ */}
        {visible.length === 0 ? (
          <p className="mt-6 rounded-xl border border-dashed border-[#F2EFE6]/20 px-4 py-12 text-center text-sm text-[#F2EFE6]/60">
            {molecules.length === 0
              ? t('No compound yet. Chapters are being filled in.', "Aucune molécule pour l'instant. Les chapitres sont en cours de remplissage.")
              : t('No compound matches your search.', 'Aucune molécule ne correspond à votre recherche.')}
          </p>
        ) : (
          <ul className="m-0 mt-4 grid list-none grid-cols-1 gap-4 p-0 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
            {visible.map((m) => {
              const solved = solvedSet.has(m.names.en);
              return (
                <li key={m.id}>
                  <article
                    className={`dl-lift flex h-full flex-col rounded-xl border p-5 ${
                      solved ? 'border-[#2F7D5B]/70' : 'border-[#B89A5A]/40'
                    } bg-gradient-to-b from-[#24364b] to-[#1D2A3A]`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <h2 className="dl-display text-lg font-bold leading-snug text-[#F2EFE6]">{m.names.en}</h2>
                      {hasStats &&
                        (solved ? (
                          <span className="shrink-0 rounded-full bg-[#2F7D5B] px-2.5 py-1 text-[10px] font-bold tracking-wide text-[#F2EFE6]">
                            ✓ {t('SOLVED', 'RÉSOLU')}
                          </span>
                        ) : (
                          <span className="shrink-0 rounded-full border border-[#F2EFE6]/25 px-2.5 py-1 text-[10px] font-semibold tracking-wide text-[#F2EFE6]/55">
                            {t('NEW', 'NOUVEAU')}
                          </span>
                        ))}
                    </div>
                    <p className="mt-0.5 text-xs italic text-[#F2EFE6]/50">{m.names.fr}</p>
                    <p className="mt-2 text-sm text-[#B89A5A]">{getClassLabel(m, lang)}</p>

                    <div className="mt-3 flex-1 rounded-lg border-l-4 border-[#167C80] bg-[#0B0D0D]/35 px-3 py-2.5">
                      <p className="text-[10px] font-semibold tracking-[0.14em] text-[#5fc3c7]">
                        🩺 {t('CLINICAL INDICATIONS', 'INDICATIONS CLINIQUES')}
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-[#F2EFE6]/80">
                        {truncate(pickText(m.clues && m.clues.indications, lang), 110) || '—'}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-3">
                      <span className="text-xs text-[#F2EFE6]/45">
                        {t('Chapter', 'Chapitre')} {m.lessonId}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelected(m)}
                        className="rounded-lg border-0 bg-[#167C80] px-4 py-2.5 text-sm font-semibold text-[#F2EFE6] transition-colors hover:bg-[#1a9096] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F2EFE6]"
                      >
                        {t('See More', 'Voir Plus')} →
                      </button>
                    </div>
                  </article>
                </li>
              );
            })}
          </ul>
        )}
      </main>

      {/* ============ FICHE DÉTAILLÉE ============ */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 sm:items-center sm:p-6"
          onClick={() => setSelected(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="archive-detail-title"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-2xl border-2 border-[#B89A5A] bg-[#1D2A3A] p-5 shadow-2xl shadow-black sm:rounded-2xl sm:p-7"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="archive-detail-title" className="dl-display text-2xl font-bold text-[#F2EFE6]">
                  {selected.names.en}
                </h2>
                <p className="mt-1 text-sm italic text-[#F2EFE6]/55">{selected.names.fr}</p>
              </div>
              <button
                ref={closeRef}
                type="button"
                onClick={() => setSelected(null)}
                aria-label={t('Close', 'Fermer')}
                className="rounded-lg border border-[#F2EFE6]/25 bg-transparent px-3 py-1.5 text-base text-[#B89A5A] hover:bg-[#B89A5A]/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B89A5A]"
              >
                ✕
              </button>
            </div>
            <div className="my-5 h-px bg-[#B89A5A]/40" />

            <div className="flex flex-col gap-5">
              <section>
                <h3 className="text-[11px] font-bold tracking-[0.14em] text-[#B89A5A]">
                  🏷️ {t('CHAPTER', 'CHAPITRE')}:
                </h3>
                <p className="mt-1.5 text-[0.95rem] leading-relaxed text-[#F2EFE6]/90">
                  {chapterLabel(chapters, selected.lessonId, lang) || '—'}
                </p>
              </section>
              <section>
                <h3 className="text-[11px] font-bold tracking-[0.14em] text-[#B89A5A]">
                  🧬 {t('CLASS', 'CLASSE')}:
                </h3>
                <p className="mt-1.5 text-[0.95rem] leading-relaxed text-[#F2EFE6]/90">
                  {getClassLabel(selected, lang) || '—'}
                </p>
              </section>
              {THEMES.map((th) => (
                <section key={th.id}>
                  <h3 className="text-[11px] font-bold tracking-[0.14em] text-[#5fc3c7]">
                    {th.icon} {th[lang].toUpperCase()}:
                  </h3>
                  <p className="mt-1.5 text-[0.95rem] leading-relaxed text-[#F2EFE6]/90">
                    {pickText(selected.clues && selected.clues[th.id], lang) || '—'}
                  </p>
                </section>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setSelected(null)}
              className="mt-7 w-full rounded-lg border-0 bg-[#167C80] px-4 py-3 text-base font-semibold text-[#F2EFE6] transition-colors hover:bg-[#1a9096] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F2EFE6]"
            >
              {t('Close', 'Fermer')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ChemistryDirectory;
