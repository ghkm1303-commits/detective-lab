import React, { useMemo, useState } from 'react';
import { CATEGORY_SPECIMENS } from './Specimen';
import '../../tailwind.css';
import '../../detective.css';

// --- Outil : nom de la classe d'un organisme (objet {en, fr} ou simple texte) ---
const getClassLabel = (organism, lang = 'en') => {
  const c = organism && organism.class;
  if (!c) return '';
  if (typeof c === 'string') return c;
  return c[lang] || c.en || '';
};

// --- Outil : filtres de la Recherche Ciblée (plusieurs choix d'un groupe = OU, plusieurs groupes = ET) ---
const applyParasiteFilters = (list, filters) => {
  if (!filters) return list;
  const categories = filters.categories || [];
  const classes = filters.classes || [];
  const eosinophilia = filters.eosinophilia || 'any';
  return list.filter((o) => {
    if (categories.length > 0 && !categories.includes(o.category)) return false;
    if (classes.length > 0 && !classes.includes(getClassLabel(o, 'en'))) return false;
    if (eosinophilia === 'yes' && o.eosinophilia !== true) return false;
    if (eosinophilia === 'no' && o.eosinophilia !== false) return false;
    return true;
  });
};

// Mêmes catégories exclues du jeu qu'avant
const GAME_EXCLUDED_CATEGORIES = ['entomology', 'overview'];

const GROUPS = [
  {
    id: 'protozoa',
    enName: 'Protozoa',
    frName: 'Protozoaires',
    enSub: 'Single-celled organisms',
    frSub: 'Micro-organismes unicellulaires',
  },
  {
    id: 'helminth',
    enName: 'Helminths',
    frName: 'Helminthes',
    enSub: 'Parasitic worms',
    frSub: 'Vers parasites',
  },
  {
    id: 'fungal',
    enName: 'Mycology',
    frName: 'Mycologie',
    enSub: 'Yeasts, molds & fungi',
    frSub: 'Levures, moisissures & champignons',
  },
];

const EOSINO_OPTIONS = [
  {
    id: 'any',
    enLabel: 'Any Lab Profile',
    frLabel: 'Tout profil sanguin',
    enDesc: 'No restriction on eosinophil count',
    frDesc: 'Aucune contrainte sur les éosinophiles',
  },
  {
    id: 'yes',
    enLabel: 'Eosinophilia (+)',
    frLabel: 'Hyperéosinophilie (+)',
    enDesc: 'Elevated blood eosinophils clue',
    frDesc: 'Indice d’éosinophiles sanguins élevés',
  },
  {
    id: 'no',
    enLabel: 'No Eosinophilia (-)',
    frLabel: 'Sans hyperéosinophilie (-)',
    enDesc: 'Normal eosinophil levels',
    frDesc: 'Taux d’éosinophiles normal',
  },
];

// Vignette de spécimen d'un grand groupe (dessin partagé avec l'Atlas des Archives)
const GroupArt = ({ id, active, size = 'md' }) => {
  const dims = size === 'sm' ? 'h-10 w-10 p-1' : 'h-14 w-14 p-1.5';
  return (
    <div
      className={`${dims} relative flex shrink-0 items-center justify-center rounded-2xl border bg-gradient-to-br from-[#0B0D0D] to-[#162231] shadow-inner transition-colors ${
        active ? 'border-[#B89A5A]' : 'border-[#B89A5A]/35'
      }`}
    >
      {CATEGORY_SPECIMENS[id]}
    </div>
  );
};

const MicroscopeEmblem = () => (
  <svg viewBox="0 0 24 24" className="h-4 w-4 text-[#B89A5A]" fill="none" aria-hidden="true">
    <path
      d="M7 20h10M12 20v-3m-3-9 4 2-2.5 4.5-4-2L9 8Zm4.5 2.5 2 1M6 17h11"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const ParasiteClassSelector = ({ onSelectClass, onBack, currentLang, organisms = [] }) => {
  const lang = currentLang === 'fr' ? 'fr' : 'en';
  const t = (en, fr) => (lang === 'en' ? en : fr);

  const [categories, setCategories] = useState([]);
  const [eosinophilia, setEosinophilia] = useState('any');
  const [broadScopeOnly, setBroadScopeOnly] = useState(true);
  const [classes, setClasses] = useState([]);
  const [showAdvancedScope, setShowAdvancedScope] = useState(false);

  // Les mêmes organismes que le jeu (entomologie et vue d'ensemble exclus)
  const pool = useMemo(
    () => organisms.filter((o) => !GAME_EXCLUDED_CATEGORIES.includes(o.category)),
    [organisms]
  );

  // Classes proposées : celles qui existent dans les types choisis (optionnel si l'utilisateur veut un filtrage fin)
  const classOptions = useMemo(() => {
    const base = categories.length > 0 ? pool.filter((o) => categories.includes(o.category)) : pool;
    const map = new Map();
    base.forEach((o) => {
      const key = getClassLabel(o, 'en');
      if (!key) return;
      if (!map.has(key)) map.set(key, { key, label: getClassLabel(o, lang), count: 0 });
      map.get(key).count += 1;
    });
    return [...map.values()].sort((a, b) => a.label.localeCompare(b.label));
  }, [pool, categories, lang]);

  const activeClasses = broadScopeOnly
    ? []
    : classes.filter((c) => classOptions.some((o) => o.key === c));

  const filters = { categories, classes: activeClasses, eosinophilia };
  const matches = applyParasiteFilters(pool, filters).length;
  const hasFilters = categories.length > 0 || eosinophilia !== 'any' || activeClasses.length > 0;

  const toggleCategory = (id) =>
    setCategories((prev) => (prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id]));

  const toggleClass = (key) => {
    setBroadScopeOnly(false);
    setClasses((prev) => (prev.includes(key) ? prev.filter((v) => v !== key) : [...prev, key]));
  };

  const reset = () => {
    setCategories([]);
    setEosinophilia('any');
    setClasses([]);
    setBroadScopeOnly(true);
  };

  const launch = () => {
    if (matches === 0) return;
    onSelectClass(filters);
  };

  return (
    <div className="dl-app relative isolate min-h-screen overflow-x-clip">
      <div className="dl-app-bg" aria-hidden="true" />

      {/* Subtle top ambient highlight for layered depth */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-gradient-to-b from-[#3F628C]/20 via-[#167C80]/5 to-transparent"
        aria-hidden="true"
      />

      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-[#B89A5A]/25 bg-[#1D2A3A]/90 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.75)] backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 rounded-lg border border-[#F2EFE6]/20 bg-[#24364b]/60 px-3.5 py-2 text-sm font-medium text-[#F2EFE6] shadow-inner shadow-white/5 transition-all hover:border-[#B89A5A] hover:text-[#B89A5A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B89A5A]"
          >
            <span aria-hidden="true">←</span>
            <span>{t('Back to Game Modes', 'Retour aux modes de jeu')}</span>
          </button>

          <div className="flex items-center gap-2 rounded-full border border-[#B89A5A]/30 bg-[#0B0D0D]/35 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-[#B89A5A] sm:text-sm">
            <MicroscopeEmblem />
            <span>{t('Clinical Case Briefing', 'Briefing Clinique')}</span>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl px-4 pb-16 pt-7 sm:px-6 sm:pt-10">
        {/* Header Block */}
        <div className="dl-fade-in flex flex-col justify-between gap-4 border-b border-[#B89A5A]/20 pb-6 md:flex-row md:items-end">
          <div>
            <div className="inline-flex items-center gap-2 rounded-md border border-[#B89A5A]/50 bg-gradient-to-r from-[#B89A5A]/15 to-transparent px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-[#B89A5A]">
              <span>{t('Investigation Scope', 'Périmètre d’enquête')}</span>
            </div>
            <h1 className="dl-display mt-3 text-2xl font-bold tracking-tight text-[#F2EFE6] sm:text-4xl">
              {t('Set Your Case Parameters', 'Définissez le cadre du cas')}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#F2EFE6]/70 sm:text-base">
              {t(
                'Keep the mystery intact—choose a broad organism domain and lab clue without spoiling exact taxa. Leave any section open to draw from the full pool.',
                'Préservez le mystère : choisissez un grand groupe et un indice biologique sans dévoiler le taxon exact. Laissez ouvert pour tout inclure.'
              )}
            </p>
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={reset}
              className="self-start rounded-lg border border-[#F2EFE6]/20 bg-[#24364b]/70 px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-[#F2EFE6]/80 transition-colors hover:border-[#B89A5A] hover:text-[#B89A5A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B89A5A] md:self-auto"
            >
              {t('Reset Parameters', 'Réinitialiser')}
            </button>
          )}
        </div>

        {/* 2-Column Case Builder Layout */}
        <div className="mt-7 grid gap-6 lg:grid-cols-12 lg:items-start">
          {/* Left Column: Structured Scope & Clue Controls */}
          <div className="space-y-6 lg:col-span-8">
            {/* 01 // Organism Domain */}
            <section className="relative overflow-hidden rounded-2xl border border-[#B89A5A]/35 bg-gradient-to-b from-[#24364b] via-[#1f2f42] to-[#1D2A3A] p-5 shadow-[0_24px_50px_-22px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(242,239,230,0.08)] sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold tracking-[0.16em] text-[#B89A5A]">
                  01 // {t('ORGANISM DOMAIN', 'DOMAINE BIOLOGIQUE')}
                </span>
                <span className="text-xs text-[#F2EFE6]/50">
                  {categories.length === 0
                    ? t('All domains', 'Tous les domaines')
                    : t(`${categories.length} selected`, `${categories.length} sélectionné(s)`)}
                </span>
              </div>
              <p className="mt-1 text-xs text-[#F2EFE6]/65 sm:text-sm">
                {t(
                  'Select one or more broad groups to narrow the specimen pool.',
                  'Sélectionnez un ou plusieurs grands groupes pour cibler le bassin de cas.'
                )}
              </p>

              <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                {GROUPS.map((group) => {
                  const selected = categories.includes(group.id);
                  const count = pool.filter((o) => o.category === group.id).length;

                  return (
                    <button
                      key={group.id}
                      type="button"
                      role="checkbox"
                      aria-checked={selected}
                      onClick={() => toggleCategory(group.id)}
                      className={`group relative flex flex-col justify-between rounded-xl border p-4 text-left transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B89A5A] ${
                        selected
                          ? 'border-[#B89A5A] bg-gradient-to-b from-[#B89A5A]/20 to-[#1D2A3A]/90 shadow-[0_12px_28px_-10px_rgba(184,154,90,0.35),inset_0_1px_0_rgba(242,239,230,0.14)]'
                          : 'border-[#F2EFE6]/15 bg-[#0B0D0D]/35 shadow-[inset_0_1px_0_rgba(242,239,230,0.04)] hover:-translate-y-0.5 hover:border-[#B89A5A]/60 hover:bg-[#24364b]/60'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <GroupArt id={group.id} active={selected} />
                        <span
                          className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                            selected
                              ? 'border-[#B89A5A]/60 bg-[#B89A5A]/20 text-[#B89A5A]'
                              : 'border-[#F2EFE6]/15 bg-[#1D2A3A]/80 text-[#F2EFE6]/65'
                          }`}
                        >
                          {count}
                        </span>
                      </div>

                      <div className="mt-4">
                        <div className="text-base font-bold text-[#F2EFE6]">
                          {t(group.enName, group.frName)}
                        </div>
                        <div className="mt-0.5 text-xs leading-snug text-[#F2EFE6]/60">
                          {t(group.enSub, group.frSub)}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* 02 // Blood Clue (Eosinophilia) */}
            <section className="relative overflow-hidden rounded-2xl border border-[#B89A5A]/35 bg-gradient-to-b from-[#24364b] via-[#1f2f42] to-[#1D2A3A] p-5 shadow-[0_24px_50px_-22px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(242,239,230,0.08)] sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold tracking-[0.16em] text-[#B89A5A]">
                  02 // {t('LABORATORY CLUE', 'INDICE BIOLOGIQUE')}
                </span>
                <span className="text-xs text-[#F2EFE6]/50">
                  {t('Blood eosinophils', 'Éosinophiles sanguins')}
                </span>
              </div>
              <p className="mt-1 text-xs text-[#F2EFE6]/65 sm:text-sm">
                {t(
                  'Filter cases by whether blood eosinophilia is a hallmark finding.',
                  'Filtrez selon la présence d’une hyperéosinophilie sanguine.'
                )}
              </p>

              <div
                role="radiogroup"
                aria-label={t('Eosinophilia', 'Hyperéosinophilie')}
                className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3"
              >
                {EOSINO_OPTIONS.map((opt) => {
                  const active = eosinophilia === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setEosinophilia(opt.id)}
                      className={`rounded-xl border p-3.5 text-left transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B89A5A] ${
                        active
                          ? 'border-[#3F628C] bg-gradient-to-br from-[#3F628C]/45 to-[#167C80]/25 text-[#F2EFE6] shadow-[0_10px_24px_-10px_rgba(22,124,128,0.45),inset_0_1px_0_rgba(242,239,230,0.16)]'
                          : 'border-[#F2EFE6]/15 bg-[#0B0D0D]/35 text-[#F2EFE6]/80 hover:border-[#3F628C]/80 hover:bg-[#24364b]/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-[#F2EFE6]">
                          {t(opt.enLabel, opt.frLabel)}
                        </span>
                        <span
                          className={`h-2.5 w-2.5 rounded-full ${
                            active ? 'bg-[#167C80] ring-4 ring-[#167C80]/25' : 'bg-[#F2EFE6]/20'
                          }`}
                          aria-hidden="true"
                        />
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#F2EFE6]/60">
                        {t(opt.enDesc, opt.frDesc)}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Optional Sub-Scope Drawer (kept collapsed by default so you aren't forced to pick specific classes) */}
            <section className="rounded-2xl border border-[#F2EFE6]/15 bg-[#1D2A3A]/75 p-4 shadow-[0_14px_32px_-18px_rgba(0,0,0,0.85)] sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-[#F2EFE6]/75">
                    {t('Optional: Specific Classes', 'Optionnel : classes précises')}
                  </div>
                  <p className="mt-0.5 text-xs text-[#F2EFE6]/55">
                    {t(
                      'Hidden by default so you don’t spoil the diagnosis—expand only if you want narrow class practice.',
                      'Masqué par défaut pour éviter de dévoiler le diagnostic—ouvrez uniquement pour cibler une classe.'
                    )}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowAdvancedScope((v) => !v)}
                  className="rounded-lg border border-[#B89A5A]/35 bg-[#24364b]/70 px-3 py-1.5 text-xs font-semibold text-[#B89A5A] transition-colors hover:border-[#B89A5A] hover:bg-[#B89A5A]/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B89A5A]"
                >
                  {showAdvancedScope
                    ? t('Hide Classes', 'Masquer les classes')
                    : t('Customize Classes', 'Choisir des classes')}
                </button>
              </div>

              {showAdvancedScope && (
                <div className="mt-4 border-t border-[#F2EFE6]/10 pt-4">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setBroadScopeOnly(true);
                        setClasses([]);
                      }}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                        broadScopeOnly
                          ? 'bg-[#167C80]/25 text-[#F2EFE6] ring-1 ring-[#167C80]'
                          : 'text-[#F2EFE6]/65 hover:text-[#F2EFE6]'
                      }`}
                    >
                      {t('Keep blind (any class)', 'Garder surprise (toute classe)')}
                    </button>
                    {activeClasses.length > 0 && (
                      <span className="text-xs text-[#B89A5A]">
                        {t(`${activeClasses.length} class filter(s) active`, `${activeClasses.length} classe(s) active(s)`)}
                      </span>
                    )}
                  </div>

                  <div className="flex max-h-44 flex-wrap gap-2 overflow-y-auto pr-1">
                    {classOptions.length === 0 ? (
                      <p className="text-xs text-[#F2EFE6]/50">
                        {t('No class available.', 'Aucune classe disponible.')}
                      </p>
                    ) : (
                      classOptions.map((c) => {
                        const on = activeClasses.includes(c.key);
                        return (
                          <button
                            key={c.key}
                            type="button"
                            role="checkbox"
                            aria-checked={on}
                            onClick={() => toggleClass(c.key)}
                            className={`rounded-full border px-3 py-1.5 text-xs transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B89A5A] ${
                              on
                                ? 'border-[#B89A5A] bg-[#B89A5A]/20 font-semibold text-[#B89A5A]'
                                : 'border-[#F2EFE6]/15 bg-[#0B0D0D]/30 text-[#F2EFE6]/75 hover:border-[#B89A5A]/50'
                            }`}
                          >
                            {c.label} <span className="opacity-60">({c.count})</span>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* Right Column: Live Case Dossier & Launch Card */}
          <aside className="lg:sticky lg:top-24 lg:col-span-4">
            <div className="relative overflow-hidden rounded-2xl border border-[#B89A5A]/45 bg-gradient-to-b from-[#24364b] via-[#1D2A3A] to-[#15202d] p-6 shadow-[0_28px_60px_-20px_rgba(0,0,0,0.95),inset_0_1px_0_rgba(242,239,230,0.1)]">
              <div className="flex items-center justify-between border-b border-[#F2EFE6]/10 pb-4">
                <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#B89A5A]">
                  {t('Case Pool Summary', 'Résumé du bassin')}
                </span>
                <span className="rounded-full border border-[#167C80]/50 bg-[#167C80]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#F2EFE6]">
                  {t('Ready', 'Prêt')}
                </span>
              </div>

              <div className="mt-5 flex items-baseline gap-3" role="status" aria-live="polite">
                <span className="dl-display text-4xl font-bold tabular-nums text-[#B89A5A]">
                  {matches}
                </span>
                <span className="text-sm font-medium text-[#F2EFE6]/75">
                  {matches === 1
                    ? t('eligible case in pool', 'cas éligible disponible')
                    : t('eligible cases in pool', 'cas éligibles disponibles')}
                </span>
              </div>

              {/* Vignettes des domaines inclus (tous si aucun choix) */}
              <div className="mt-4 flex items-center gap-2" aria-hidden="true">
                {GROUPS.map((g) => {
                  const included = categories.length === 0 || categories.includes(g.id);
                  return (
                    <div key={g.id} className={`transition-opacity ${included ? 'opacity-100' : 'opacity-25'}`}>
                      <GroupArt id={g.id} active={categories.includes(g.id)} size="sm" />
                    </div>
                  );
                })}
              </div>

              <dl className="mt-6 space-y-3 border-t border-[#F2EFE6]/10 pt-4 text-xs">
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-[#F2EFE6]/55">{t('Domains', 'Domaines')}</dt>
                  <dd className="text-right font-semibold text-[#F2EFE6]">
                    {categories.length === 0
                      ? t('All groups', 'Tous les groupes')
                      : categories
                          .map((id) => {
                            const g = GROUPS.find((item) => item.id === id);
                            return g ? t(g.enName, g.frName) : id;
                          })
                          .join(', ')}
                  </dd>
                </div>

                <div className="flex items-start justify-between gap-3">
                  <dt className="text-[#F2EFE6]/55">{t('Eosinophilia', 'Hyperéosinophilie')}</dt>
                  <dd className="text-right font-semibold text-[#F2EFE6]">
                    {(() => {
                      const found = EOSINO_OPTIONS.find((o) => o.id === eosinophilia);
                      return found ? t(found.enLabel, found.frLabel) : eosinophilia;
                    })()}
                  </dd>
                </div>

                {activeClasses.length > 0 && (
                  <div className="flex items-start justify-between gap-3">
                    <dt className="text-[#F2EFE6]/55">{t('Classes', 'Classes')}</dt>
                    <dd className="text-right font-semibold text-[#B89A5A]">
                      {activeClasses.length} {t('selected', 'sélectionnée(s)')}
                    </dd>
                  </div>
                )}
              </dl>

              <button
                type="button"
                onClick={launch}
                disabled={matches === 0}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-[#F2EFE6]/15 bg-gradient-to-r from-[#167C80] to-[#1a8e93] px-5 py-3.5 text-sm font-bold tracking-wide text-[#F2EFE6] shadow-[0_12px_28px_-8px_rgba(22,124,128,0.65),inset_0_1px_0_rgba(242,239,230,0.2)] transition-all hover:brightness-110 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B89A5A]"
              >
                <span aria-hidden="true">▶</span>
                <span>{t('Launch Filtered Case', 'Lancer le cas filtré')}</span>
              </button>

              {matches === 0 && (
                <p className="mt-3 text-center text-xs text-[#B89A5A]">
                  {t(
                    'No cases match this combination. Widen your scope or reset.',
                    'Aucun cas ne correspond. Élargissez le cadre ou réinitialisez.'
                  )}
                </p>
              )}
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
};

export default ParasiteClassSelector;