import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FAMILIES,
  buildClues,
  displayName,
  getBotanicalFamily,
  getClassLabel,
  normalize,
  pickText,
} from '../../utils/pharmacognosy';
import '../../tailwind.css';
import '../../detective.css';

const STATUS_FILTERS = [
  { id: 'all', en: 'All', fr: 'Tous' },
  { id: 'solved', en: 'Solved', fr: 'Résolus' },
  { id: 'unsolved', en: 'Unsolved', fr: 'Non résolus' },
];

// Couleur du titre de chaque thème dans la fiche détaillée
const THEME_COLORS = {
  botany: 'text-[#7fd1a6]',
  chemistry: 'text-[#5fc3c7]',
  biogenesis: 'text-[#8fb0d6]',
  extraction: 'text-[#B89A5A]',
  characterization: 'text-[#5fc3c7]',
  pharmacology: 'text-[#7fd1a6]',
  uses: 'text-[#8fb0d6]',
  toxicity: 'text-[#ff8f9a]',
};

// Lit l'historique de jeu enregistré dans le navigateur, drogue par drogue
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

const truncate = (text, max) => {
  const s = String(text || '');
  return s.length > max ? `${s.slice(0, max).trimEnd()}…` : s;
};

const PharmacognosyDirectory = ({ drugs, onBack, currentLang, userId, initialSearch = '', initialOpenId = null }) => {
  const lang = currentLang === 'fr' ? 'fr' : 'en';
  const t = (en, fr) => (currentLang === 'en' ? en : fr);

  const [query, setQuery] = useState(initialSearch || '');
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [status, setStatus] = useState('all');
  // initialOpenId : ouvre directement la fiche complète (bouton "View Full Archive Entry" de l'écran de résultat)
  const [selectedDrug, setSelectedDrug] = useState(() =>
    initialOpenId ? drugs.find((d) => d.id === initialOpenId) || null : null
  );
  const closeRef = useRef(null);

  const progress = useMemo(() => readProgress(userId), [userId]);
  const hasStats = Boolean(userId);

  const enriched = useMemo(
    () =>
      drugs.map((d) => {
        const p = progress[displayName(d)] || progress[d.names.en];
        return { drug: d, solved: Boolean(p && p.solved), stars: starsFor(p) };
      }),
    [drugs, progress]
  );

  const solvedTotal = enriched.filter((e) => e.solved).length;

  const visible = useMemo(() => {
    const q = normalize(query);
    return enriched.filter(({ drug: d, solved }) => {
      if (selectedCategory && d.category !== selectedCategory) return false;
      if (status === 'solved' && !solved) return false;
      if (status === 'unsolved' && solved) return false;
      if (!q) return true;
      return (
        normalize(d.names.en).includes(q) ||
        normalize(d.names.fr).includes(q) ||
        normalize(d.scientificName).includes(q) ||
        normalize(getClassLabel(d, 'en')).includes(q) ||
        normalize(getClassLabel(d, 'fr')).includes(q) ||
        normalize(getBotanicalFamily(d, 'en')).includes(q) ||
        normalize(getBotanicalFamily(d, 'fr')).includes(q)
      );
    });
  }, [enriched, query, selectedCategory, status]);

  // Fenêtre de détail : Échap pour fermer, focus sur le bouton Fermer
  useEffect(() => {
    if (!selectedDrug) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setSelectedDrug(null);
    };
    document.addEventListener('keydown', onKey);
    if (closeRef.current) closeRef.current.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, [selectedDrug]);

  const sel = selectedDrug;

  // Fiche détaillée : infos de base, puis les thèmes (un par thème renseigné), puis les fiches longues optionnelles
  const baseSections = sel
    ? [
        { icon: '🏷️', label: t('CHEMICAL CLASS', 'CLASSE CHIMIQUE'), text: getClassLabel(sel, lang), color: 'text-[#B89A5A]' },
        { icon: '🌱', label: t('BOTANICAL FAMILY', 'FAMILLE BOTANIQUE'), text: getBotanicalFamily(sel, lang), color: 'text-[#7fd1a6]' },
        { icon: '🍂', label: t('PART USED', 'PARTIE UTILISÉE'), text: pickText(sel.partUsed, lang), color: 'text-[#5fc3c7]' },
      ].filter((s) => s.text)
    : [];
  const themeSections = sel
    ? buildClues(sel, lang).map((c) => ({
        icon: c.icon,
        label: c.label.toUpperCase(),
        text: c.text,
        color: THEME_COLORS[c.id] || 'text-[#B89A5A]',
      }))
    : [];
  const extraSections = sel && Array.isArray(sel.details)
    ? sel.details
        .map((d) => ({ icon: '📌', label: pickText(d.label, lang).toUpperCase(), text: pickText(d.text, lang), color: 'text-[#8fb0d6]' }))
        .filter((s) => s.text)
    : [];

  const chipCls = (on) =>
    `rounded-full border px-3.5 py-2 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F2EFE6] ${
      on
        ? 'border-[#B89A5A] bg-[#B89A5A] text-[#0B0D0D]'
        : 'border-[#F2EFE6]/25 bg-transparent text-[#F2EFE6]/80 hover:border-[#B89A5A]/60'
    }`;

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
            🌾 {t('Pharmacognosy', 'Pharmacognosie')}
          </span>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6 sm:pt-10">
        <div className="dl-fade-in">
          <p className="inline-block rounded-full border border-[#B89A5A] bg-[#B89A5A]/10 px-3 py-1 text-[11px] font-semibold tracking-[0.14em] text-[#B89A5A]">
            📖 {t('MODULE ARCHIVE', 'LES ARCHIVES')}
          </p>
          <h1 className="dl-display mt-4 text-[1.65rem] font-bold leading-tight text-[#F2EFE6] sm:text-4xl">
            {t('Pharmacognosy Study Mode', 'Mode Étude - Pharmacognosie')}
          </h1>

          {hasStats && drugs.length > 0 && (
            <div className="mt-4 max-w-md">
              <p className="text-sm text-[#F2EFE6]/70">
                {t(
                  `${solvedTotal} of ${drugs.length} drugs solved`,
                  `${solvedTotal} drogues sur ${drugs.length} résolues`
                )}
              </p>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#F2EFE6]/10">
                <div
                  className="h-full rounded-full bg-[#2F7D5B] transition-all duration-700"
                  style={{ width: `${Math.round((solvedTotal / drugs.length) * 100)}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {drugs.length === 0 ? (
          <p className="mt-8 rounded-xl border border-dashed border-[#F2EFE6]/20 px-4 py-12 text-center text-sm text-[#F2EFE6]/60">
            {t(
              'The archive is empty for now. Pharmacognosy entries are added lesson by lesson.',
              'Les archives sont vides pour le moment. Les fiches de Pharmacognosie sont ajoutées leçon après leçon.'
            )}
          </p>
        ) : (
          <>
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
                  {t('Search drugs', 'Rechercher une drogue')}
                </label>
                <input
                  id="archive-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t('Search by name, class or family...', 'Rechercher par nom, classe ou famille...')}
                  autoComplete="off"
                  className="dl-input-bare"
                />
              </form>

              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-wrap gap-2" role="group" aria-label={t('Compound family', 'Famille de composés')}>
                  <button type="button" aria-pressed={!selectedCategory} onClick={() => setSelectedCategory(null)} className={chipCls(!selectedCategory)}>
                    {t('All', 'Tous')} ({drugs.length})
                  </button>
                  {FAMILIES.map((fam) => {
                    const count = drugs.filter((d) => d.category === fam.id).length;
                    if (count === 0) return null;
                    const on = selectedCategory === fam.id;
                    return (
                      <button key={fam.id} type="button" aria-pressed={on} onClick={() => setSelectedCategory(fam.id)} className={chipCls(on)}>
                        {fam[lang]} ({count})
                      </button>
                    );
                  })}
                </div>

                {hasStats && (
                  <div
                    role="radiogroup"
                    aria-label={t('Status', 'Statut')}
                    className="inline-flex self-start overflow-hidden rounded-lg border border-[#3F628C]"
                  >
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

              <p className="text-sm text-[#F2EFE6]/55" role="status" aria-live="polite">
                {visible.length} {visible.length === 1 ? t('drug', 'drogue') : t('drugs', 'drogues')}
              </p>
            </div>

            {/* ============ CARTES ============ */}
            {visible.length === 0 ? (
              <p className="mt-6 rounded-xl border border-dashed border-[#F2EFE6]/20 px-4 py-12 text-center text-sm text-[#F2EFE6]/60">
                {t('No drug matches your search.', 'Aucune drogue ne correspond à votre recherche.')}
              </p>
            ) : (
              <ul className="m-0 mt-4 grid list-none grid-cols-1 gap-4 p-0 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
                {visible.map(({ drug, solved, stars }) => {
                  const clues = buildClues(drug, lang);
                  const keyClue = clues.find((c) => c.id === 'characterization') || clues.find((c) => c.id === 'chemistry') || clues[0];
                  return (
                    <li key={drug.id}>
                      <article
                        className={`dl-lift flex h-full flex-col rounded-xl border p-5 ${
                          solved
                            ? 'border-[#2F7D5B]/70 bg-gradient-to-b from-[#24364b] to-[#1D2A3A]'
                            : 'border-[#B89A5A]/40 bg-gradient-to-b from-[#24364b] to-[#1D2A3A]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <h2 className="dl-display text-lg font-bold leading-snug text-[#F2EFE6]">{drug.names.en}</h2>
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
                        <p className="mt-0.5 text-xs italic text-[#F2EFE6]/50">
                          {drug.names.fr}
                          {drug.scientificName ? ` · ${drug.scientificName}` : ''}
                        </p>
                        <p className="mt-2 text-sm text-[#B89A5A]">{getClassLabel(drug, lang)}</p>

                        <div className="mt-3 flex-1 rounded-lg border-l-4 border-[#167C80] bg-[#0B0D0D]/35 px-3 py-2.5">
                          <p className="text-[10px] font-semibold tracking-[0.14em] text-[#5fc3c7]">
                            {keyClue ? `${keyClue.icon} ${keyClue.label.toUpperCase()}` : `🧪 ${t('KEY CLUE', 'INDICE CLÉ')}`}
                          </p>
                          <p className="mt-1 text-sm leading-relaxed text-[#F2EFE6]/80">
                            {keyClue ? truncate(keyClue.text, 110) : '—'}
                          </p>
                        </div>

                        <div className="mt-4 flex items-center justify-between gap-3">
                          {hasStats ? (
                            <div className="flex items-center gap-2">
                              <Stars
                                count={stars}
                                label={t(`Mastery: ${stars} of 3 stars`, `Maîtrise : ${stars} étoile(s) sur 3`)}
                              />
                              <span className="text-xs text-[#F2EFE6]/45">{t('mastery', 'maîtrise')}</span>
                            </div>
                          ) : (
                            <span />
                          )}
                          <button
                            type="button"
                            onClick={() => setSelectedDrug(drug)}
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
          </>
        )}
      </main>

      {/* ============ FICHE DÉTAILLÉE ============ */}
      {sel && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 sm:items-center sm:p-6"
          onClick={() => setSelectedDrug(null)}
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
                  {sel.names.en}
                </h2>
                <p className="mt-1 text-sm italic text-[#F2EFE6]/55">
                  {sel.names.fr}
                  {sel.scientificName ? ` · ${sel.scientificName}` : ''}
                </p>
              </div>
              <button
                ref={closeRef}
                type="button"
                onClick={() => setSelectedDrug(null)}
                aria-label={t('Close', 'Fermer')}
                className="rounded-lg border border-[#F2EFE6]/25 bg-transparent px-3 py-1.5 text-base text-[#B89A5A] hover:bg-[#B89A5A]/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B89A5A]"
              >
                ✕
              </button>
            </div>
            <div className="my-5 h-px bg-[#B89A5A]/40" />

            <div className="flex flex-col gap-5">
              {[...baseSections, ...themeSections, ...extraSections].map((s, idx) => (
                <section key={`${s.label}-${idx}`}>
                  <h3 className={`text-[11px] font-bold tracking-[0.14em] ${s.color}`}>
                    {s.icon} {s.label}:
                  </h3>
                  <p className="mt-1.5 text-[0.95rem] leading-relaxed text-[#F2EFE6]/90">{s.text || '—'}</p>
                </section>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setSelectedDrug(null)}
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

export default PharmacognosyDirectory;