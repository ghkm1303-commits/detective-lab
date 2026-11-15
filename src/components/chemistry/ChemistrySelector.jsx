import React, { useMemo, useState } from 'react';
import chemistryData from '../../data/therapeutic_chemistry.json';
import { applyFilters, getClassLabel, hasClues, pickText } from '../../utils/therapeuticChemistry';
import '../../tailwind.css';
import '../../detective.css';

// variant="focused" : Recherche Ciblée (chapitres qui ont des fiches + classes chimiques) → onStart({ chapters, classes })
// variant="lesson"  : Dossiers par Leçon (un dossier par cours envoyé)                    → onStart([ids de cours])
const ChemistrySelector = ({
  molecules = [],
  chapters = [],
  courses = chemistryData.courses || [],
  variant = 'focused',
  onStart,
  onBack,
  currentLang,
}) => {
  const lang = currentLang === 'fr' ? 'fr' : 'en';
  const t = (en, fr) => (currentLang === 'en' ? en : fr);
  const isLesson = variant === 'lesson';

  const [selectedChapters, setSelectedChapters] = useState([]);
  const [selectedClasses, setSelectedClasses] = useState([]);
  const [selectedCourses, setSelectedCourses] = useState([]);

  // Seules les molécules qui ont des indices sont jouables
  const pool = useMemo(() => molecules.filter(hasClues), [molecules]);

  const chapterCounts = useMemo(() => {
    const map = {};
    pool.forEach((m) => {
      map[m.lessonId] = (map[m.lessonId] || 0) + 1;
    });
    return map;
  }, [pool]);

  const courseCounts = useMemo(() => {
    const map = {};
    pool.forEach((m) => {
      map[m.courseId] = (map[m.courseId] || 0) + 1;
    });
    return map;
  }, [pool]);

  // Recherche Ciblée : on n'affiche que les chapitres qui ont des fiches
  const playableChapters = useMemo(() => chapters.filter((c) => chapterCounts[c.id] > 0), [chapters, chapterCounts]);
  // Dossiers par Leçon : un dossier par cours qui contient des fiches
  const playableCourses = useMemo(() => courses.filter((c) => courseCounts[c.id] > 0), [courses, courseCounts]);

  // Classes proposées : celles qui existent dans les chapitres choisis
  const classOptions = useMemo(() => {
    const base = selectedChapters.length > 0 ? pool.filter((m) => selectedChapters.includes(m.lessonId)) : pool;
    const map = new Map();
    base.forEach((m) => {
      const key = getClassLabel(m, 'en');
      if (!key) return;
      if (!map.has(key)) map.set(key, { key, label: getClassLabel(m, lang), count: 0 });
      map.get(key).count += 1;
    });
    return [...map.values()].sort((a, b) => a.label.localeCompare(b.label));
  }, [pool, selectedChapters, lang]);

  const activeClasses = selectedClasses.filter((c) => classOptions.some((o) => o.key === c));
  const filters = { chapters: selectedChapters, classes: activeClasses };

  const matches = isLesson
    ? pool.filter((m) => selectedCourses.includes(m.courseId)).length
    : applyFilters(pool, filters).length;
  const hasFilters = isLesson ? selectedCourses.length > 0 : selectedChapters.length > 0 || activeClasses.length > 0;
  const shownCount = hasFilters ? matches : isLesson ? 0 : pool.length;

  const toggle = (list, setList, value) =>
    setList(list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);

  const reset = () => {
    setSelectedChapters([]);
    setSelectedClasses([]);
    setSelectedCourses([]);
  };

  const launch = () => {
    if (isLesson) {
      if (selectedCourses.length === 0 || matches === 0) return;
      onStart(selectedCourses);
    } else {
      if (pool.length === 0 || (hasFilters && matches === 0)) return;
      onStart(filters);
    }
  };

  const allCoursesSelected = playableCourses.length > 0 && selectedCourses.length === playableCourses.length;

  const itemCls = (on) =>
    `dl-lift flex h-full w-full cursor-pointer items-start gap-4 rounded-xl border-2 p-4 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F2EFE6] ${
      on
        ? 'border-[#B89A5A] bg-gradient-to-b from-[#3a4a45] to-[#1D2A3A]'
        : 'border-[#B89A5A]/30 bg-gradient-to-b from-[#24364b] to-[#1D2A3A]'
    }`;

  const checkCls = (on) =>
    `mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 text-sm font-bold ${
      on ? 'border-[#2F7D5B] bg-[#2F7D5B] text-[#F2EFE6]' : 'border-[#F2EFE6]/35 bg-transparent text-transparent'
    }`;

  return (
    <div className="dl-app relative isolate overflow-x-clip">
      <div className="dl-app-bg" aria-hidden="true" />

      <header className="sticky top-0 z-40 border-b border-[#B89A5A]/25 bg-[#1D2A3A]/95 shadow-lg shadow-black/30 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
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

      <main className="relative z-10 mx-auto max-w-5xl px-4 pb-40 pt-6 sm:px-6 sm:pt-10">
        <div className="dl-fade-in">
          <p className="inline-block rounded-full border border-[#B89A5A] bg-[#B89A5A]/10 px-3 py-1 text-[11px] font-semibold tracking-[0.14em] text-[#B89A5A]">
            {isLesson ? `🗂️ ${t('LESSON FILES', 'DOSSIERS PAR LEÇON')}` : `📚 ${t('TARGETED SEARCH', 'RECHERCHE CIBLÉE')}`}
          </p>
          <h1 className="dl-display mt-4 text-[1.65rem] font-bold leading-tight text-[#F2EFE6] sm:text-4xl">
            {isLesson ? t('Select Lessons', 'Sélectionnez les Leçons') : t('Filter your cases', 'Filtrez vos cas')}
          </h1>
          <p className="mt-2 max-w-xl text-base text-[#F2EFE6]/70">
            {isLesson
              ? t('Pick one, several, or all lessons to be tested on.', 'Choisissez une, plusieurs, ou toutes les leçons sur lesquelles être testée.')
              : t(
                  'Narrow the case pool, then launch. Leave a filter empty to include everything.',
                  'Réduisez le choix de cas, puis lancez. Laissez un filtre vide pour tout inclure.'
                )}
          </p>

          {isLesson && playableCourses.length > 0 && (
            <button
              type="button"
              onClick={() => setSelectedCourses(allCoursesSelected ? [] : playableCourses.map((c) => c.id))}
              className="mt-5 rounded-lg border border-[#B89A5A] bg-transparent px-4 py-2.5 text-sm font-semibold text-[#B89A5A] transition-colors hover:bg-[#B89A5A]/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B89A5A]"
            >
              {allCoursesSelected ? t('Deselect all', 'Tout désélectionner') : t('Select all', 'Tout sélectionner')}
            </button>
          )}
        </div>

        {pool.length === 0 && (
          <p className="mt-8 rounded-xl border border-dashed border-[#F2EFE6]/20 px-4 py-12 text-center text-sm text-[#F2EFE6]/60">
            {t('No compound available yet. Chapters are being filled in.', "Aucune molécule disponible pour l'instant. Les chapitres sont en cours de remplissage.")}
          </p>
        )}

        {/* ---- Dossiers par Leçon : un dossier par cours ---- */}
        {isLesson && (
          <ul
            className="m-0 mt-6 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3"
            aria-label={t('Lessons', 'Leçons')}
          >
            {playableCourses.map((c, idx) => {
              const on = selectedCourses.includes(c.id);
              const count = courseCounts[c.id] || 0;
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={on}
                    onClick={() => toggle(selectedCourses, setSelectedCourses, c.id)}
                    className={itemCls(on)}
                  >
                    <span aria-hidden="true" className={checkCls(on)}>
                      ✓
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[11px] font-semibold tracking-[0.14em] text-[#B89A5A]">
                        {t('LESSON', 'LEÇON')} {idx + 1}
                      </span>
                      <span className="dl-display mt-1 block text-base font-bold leading-snug text-[#F2EFE6]">
                        {pickText(c.names, lang)}
                      </span>
                      <span className="mt-2 block text-xs text-[#F2EFE6]/60">
                        {count} {count === 1 ? t('compound', 'molécule') : t('compounds', 'molécules')}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {/* ---- Recherche Ciblée : uniquement les chapitres qui ont des fiches ---- */}
        {!isLesson && (
          <ul
            className="m-0 mt-6 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3"
            aria-label={t('Chapters', 'Chapitres')}
          >
            {playableChapters.map((c) => {
              const count = chapterCounts[c.id] || 0;
              const on = selectedChapters.includes(c.id);
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={on}
                    onClick={() => toggle(selectedChapters, setSelectedChapters, c.id)}
                    className={itemCls(on)}
                  >
                    <span aria-hidden="true" className={checkCls(on)}>
                      ✓
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[11px] font-semibold tracking-[0.14em] text-[#B89A5A]">
                        {t('CHAPTER', 'CHAPITRE')} {c.id}
                      </span>
                      <span className="dl-display mt-1 block text-base font-bold leading-snug text-[#F2EFE6]">
                        {pickText(c.names, lang)}
                      </span>
                      <span className="mt-2 block text-xs text-[#F2EFE6]/60">
                        {count} {count === 1 ? t('compound', 'molécule') : t('compounds', 'molécules')}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {/* ---- Classes chimiques (Recherche Ciblée uniquement) ---- */}
        {!isLesson && classOptions.length > 0 && (
          <section className="mt-6 rounded-2xl border border-[#B89A5A]/45 bg-gradient-to-b from-[#24364b] to-[#1D2A3A] p-5 sm:p-6">
            <p className="text-[11px] font-semibold tracking-[0.14em] text-[#B89A5A]">FILTER 2</p>
            <h2 className="dl-display mt-1 text-lg font-bold text-[#F2EFE6] sm:text-xl">{t('Chemical class', 'Classe chimique')}</h2>
            <div className="mt-4 flex max-h-60 flex-wrap gap-2 overflow-y-auto pr-1">
              {classOptions.map((c) => {
                const on = activeClasses.includes(c.key);
                return (
                  <button
                    key={c.key}
                    type="button"
                    role="checkbox"
                    aria-checked={on}
                    onClick={() => toggle(selectedClasses, setSelectedClasses, c.key)}
                    className={`rounded-full border px-3.5 py-2 text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F2EFE6] ${
                      on
                        ? 'border-[#B89A5A] bg-[#B89A5A]/20 font-semibold text-[#B89A5A]'
                        : 'border-[#F2EFE6]/25 bg-transparent text-[#F2EFE6]/80 hover:border-[#B89A5A]/60'
                    }`}
                  >
                    {c.label} <span className="text-xs opacity-60">({c.count})</span>
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </main>

      {/* ============ BARRE FLOTTANTE ============ */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#B89A5A]/40 bg-[#1D2A3A]/95 shadow-[0_-12px_40px_-12px_rgba(0,0,0,0.8)] backdrop-blur">
        <div
          className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6"
          style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
        >
          <div className="flex items-center justify-between gap-4 sm:justify-start">
            <p className="text-sm text-[#F2EFE6]/75" role="status" aria-live="polite">
              {isLesson && selectedCourses.length === 0 ? (
                t('No lesson selected yet', 'Aucune leçon sélectionnée')
              ) : (
                <>
                  <span className="dl-display text-xl font-bold text-[#B89A5A]">{shownCount}</span>{' '}
                  {shownCount === 1 ? t('case matches', 'cas correspond') : t('cases match', 'cas correspondent')}
                  {isLesson && (
                    <span className="text-[#F2EFE6]/55">
                      {' '}
                      · {selectedCourses.length} {selectedCourses.length === 1 ? t('lesson', 'leçon') : t('lessons', 'leçons')}
                    </span>
                  )}
                </>
              )}
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={reset}
                className="rounded border-0 bg-transparent p-0 text-sm text-[#F2EFE6]/70 underline underline-offset-4 hover:text-[#B89A5A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B89A5A]"
              >
                {isLesson ? t('Clear selection', 'Effacer la sélection') : t('Reset filters', 'Réinitialiser')}
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={launch}
            disabled={isLesson ? selectedCourses.length === 0 || matches === 0 : pool.length === 0 || (hasFilters && matches === 0)}
            className="w-full rounded-lg border-0 bg-[#167C80] px-6 py-3 text-base font-semibold text-[#F2EFE6] shadow-lg shadow-[#167C80]/25 transition-colors hover:bg-[#1a9096] disabled:cursor-not-allowed disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F2EFE6] sm:w-auto"
          >
            ▶ {isLesson ? t('Start Lesson Case Deck', 'Lancer le paquet de cas') : t('Launch Filtered Case', 'Lancer le cas filtré')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChemistrySelector;