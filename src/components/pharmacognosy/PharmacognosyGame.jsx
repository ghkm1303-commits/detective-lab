import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  FAMILIES,
  applyFilters,
  buildClues,
  caseNumberFor,
  checkGuess,
  displayName,
  getClassLabel,
  hasClues,
  shuffle,
} from '../../utils/pharmacognosy';
import '../../tailwind.css';
import '../../detective.css';

const pickRandomDrug = (list) => list[Math.floor(Math.random() * list.length)];

const formatClue = (c) => `${c.icon} ${c.label}: ${c.text}`;

const PharmacognosyGame = ({ drugs, selectedClass, selectedFilters, selectedLessons, retryOrganismId, gameMode, onGameEnd, onBack, currentLang }) => {
  const [hiddenDrug, setHiddenDrug] = useState(null);
  const [pool, setPool] = useState([]);
  const [allClues, setAllClues] = useState([]);
  const [revealedCluesCount, setRevealedCluesCount] = useState(1);
  const [guess, setGuess] = useState('');
  const [wrongGuesses, setWrongGuesses] = useState(0);
  const [choices, setChoices] = useState(null);
  const [noCases, setNoCases] = useState(false);
  const startedAtRef = useRef(Date.now());

  const lang = currentLang === 'fr' ? 'fr' : 'en';
  const t = (en, fr) => (currentLang === 'en' ? en : fr);

  useEffect(() => {
    let filteredPool;

    if (selectedLessons && selectedLessons.length > 0) {
      filteredPool = drugs.filter((d) => selectedLessons.includes(d.lessonId));
    } else {
      filteredPool = drugs;
      if (selectedClass) {
        filteredPool = filteredPool.filter((d) => d.category === selectedClass);
      }
      // Recherche ciblée : famille de composés, famille botanique, classe chimique
      if (selectedFilters) {
        filteredPool = applyFilters(filteredPool, selectedFilters);
      }
    }

    // Seules les drogues qui ont au moins un indice peuvent être jouées
    filteredPool = filteredPool.filter(hasClues);

    if (filteredPool.length > 0) {
      // "Retry Case" : on rejoue exactement la même drogue ; sinon un cas au hasard
      const retryTarget = retryOrganismId ? drugs.find((d) => d.id === retryOrganismId) : null;
      const drug = retryTarget && hasClues(retryTarget) ? retryTarget : pickRandomDrug(filteredPool);
      startedAtRef.current = Date.now();
      setNoCases(false);
      setHiddenDrug(drug);
      setPool(filteredPool);
      setChoices(null);
      setWrongGuesses(0);
      setGuess('');

      // Les indices (un par thème) sont mélangés à chaque partie
      setAllClues(shuffle(buildClues(drug, lang)));
      setRevealedCluesCount(1);
    } else {
      setHiddenDrug(null);
      setNoCases(true);
    }
  }, [drugs, selectedClass, selectedFilters, selectedLessons, retryOrganismId, gameMode, currentLang]);

  const caseNumber = useMemo(() => caseNumberFor(hiddenDrug), [hiddenDrug]);

  // La réponse attendue est le nom scientifique : les choix du dernier recours l'affichent aussi
  const nameOf = (d) => displayName(d);

  const buildChoices = () => {
    // On pioche d'abord dans le paquet en cours, puis dans le reste de la base si besoin
    const correct = nameOf(hiddenDrug);
    const inPool = shuffle(pool.filter((d) => d !== hiddenDrug));
    const rest = shuffle(drugs.filter((d) => d !== hiddenDrug && !pool.includes(d) && hasClues(d)));
    const seen = new Set([correct.toLowerCase()]);
    const wrongOptions = [];
    [...inPool, ...rest].forEach((d) => {
      const n = nameOf(d);
      if (wrongOptions.length < 3 && !seen.has(n.toLowerCase())) {
        seen.add(n.toLowerCase());
        wrongOptions.push(n);
      }
    });
    setChoices(shuffle([nameOf(hiddenDrug), ...wrongOptions]));
  };

  const finishGame = (correct, cluesUsed) => {
    const score = correct ? Math.max(100, 1000 - (cluesUsed * 100)) : 0;
    const xpEarned = correct ? Math.max(score - 300, 0) : 0;

    // Marqueurs du récapitulatif : caractérisation, chimie, botanique (sinon les premiers indices)
    const fullClues = buildClues(hiddenDrug, lang);
    const byId = (id) => fullClues.find((c) => c.id === id);
    const markerClues = [byId('characterization'), byId('chemistry'), byId('botany')].filter(Boolean);
    const markers = (markerClues.length > 0 ? markerClues : fullClues.slice(0, 3)).map(formatClue);
    const recapClue = byId('characterization') || byId('chemistry') || fullClues[0];

    onGameEnd({
      correct,
      drugName: displayName(hiddenDrug),
      drugClass: getClassLabel(hiddenDrug, lang),
      score,
      xpEarned,
      cluesUsed,
      // Infos pour l'écran de résultat
      organism: hiddenDrug,
      organismId: hiddenDrug.id,
      totalClues: allClues.length,
      timeSeconds: Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000)),
      recap: recapClue ? recapClue.text : '',
      markers,
    });
  };

  const handleGuess = () => {
    if (!guess.trim() || !hiddenDrug) return;

    if (checkGuess(guess, hiddenDrug)) {
      finishGame(true, revealedCluesCount);
      return;
    }

    setWrongGuesses(wrongGuesses + 1);
    setGuess('');

    if (revealedCluesCount < allClues.length) {
      setRevealedCluesCount(revealedCluesCount + 1);
    } else {
      buildChoices();
    }
  };

  // Révèle l'indice suivant sans avoir besoin de répondre (coûte autant qu'une mauvaise réponse)
  const handleNextClue = () => {
    if (revealedCluesCount < allClues.length) {
      setRevealedCluesCount(revealedCluesCount + 1);
    }
  };

  const handleChoiceClick = (choice) => {
    finishGame(choice === nameOf(hiddenDrug), allClues.length);
  };

  const handleGiveUp = () => {
    finishGame(false, revealedCluesCount);
  };

  // ---- Aucun cas disponible (base encore vide, ou filtres sans résultat) ----
  if (noCases) {
    return (
      <div className="dl-app relative isolate flex items-center justify-center overflow-x-clip px-4 py-10">
        <div className="dl-app-bg" aria-hidden="true" />
        <main className="relative z-10 w-full max-w-md rounded-2xl border-2 border-[#B89A5A] bg-[#1D2A3A] px-6 py-10 text-center shadow-[0_30px_70px_-20px_rgba(0,0,0,0.9)]">
          <p className="text-5xl" aria-hidden="true">🌾</p>
          <h1 className="dl-display mt-4 text-2xl font-bold text-[#F2EFE6]">
            {t('No case files yet', 'Aucun dossier pour le moment')}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#F2EFE6]/70">
            {t(
              'New Pharmacognosy cases are added lesson by lesson. Come back soon!',
              'Les dossiers de Pharmacognosie sont ajoutés leçon après leçon. Revenez bientôt !'
            )}
          </p>
          <button
            type="button"
            onClick={onBack}
            className="mt-7 rounded-lg border-0 bg-[#3F628C] px-6 py-3 text-sm font-semibold text-[#F2EFE6] transition-colors hover:bg-[#4a73a3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F2EFE6]"
          >
            ← {t('Back', 'Retour')}
          </button>
        </main>
      </div>
    );
  }

  if (!hiddenDrug) {
    return (
      <div className="dl-app flex items-center justify-center text-base text-[#F2EFE6]/70">
        {t('Loading game...', 'Chargement du jeu...')}
      </div>
    );
  }

  const revealedClues = allClues.slice(0, revealedCluesCount);
  const canRevealNextClue = !choices && revealedCluesCount < allClues.length;

  // Points gagnés si on trouve maintenant (même calcul que finishGame)
  const potentialScore = Math.max(100, 1000 - (choices ? allClues.length : revealedCluesCount) * 100);

  const modeLabel = gameMode === 'blind'
    ? `🔍 ${t('Open Investigation', 'Enquête Ouverte')}`
    : gameMode === 'byLesson'
      ? `🗂️ ${t('Lesson Files', 'Dossiers par Leçon')}`
      : `📚 ${t('Targeted Search', 'Recherche Ciblée')}`;

  // En recherche ciblée la famille de composés est déjà connue ; sinon elle reste confidentielle (sinon c'est un indice gratuit)
  const knownCategory = selectedClass
    || (selectedFilters && selectedFilters.categories && selectedFilters.categories.length === 1
      ? selectedFilters.categories[0]
      : null);
  const categoryKnown = gameMode === 'focused' && knownCategory;
  const familyInfo = categoryKnown ? FAMILIES.find((f) => f.id === knownCategory) : null;
  const categoryText = categoryKnown ? (familyInfo ? familyInfo[lang] : knownCategory) : null;

  return (
    <div className="dl-app relative isolate overflow-x-clip">
      <div className="dl-app-bg" aria-hidden="true" />

      {/* ============ EN-TÊTE ============ */}
      <header className="sticky top-0 z-40 border-b border-[#B89A5A]/25 bg-[#1D2A3A]/95 shadow-lg shadow-black/30 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 rounded-lg border border-[#F2EFE6]/25 bg-transparent px-3.5 py-2 text-sm font-medium text-[#F2EFE6] transition-colors hover:border-[#B89A5A] hover:text-[#B89A5A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B89A5A]"
          >
            <span aria-hidden="true">←</span> {t('Back', 'Retour')}
          </button>
          <h2 className="dl-display hidden text-lg font-bold text-[#B89A5A] sm:block sm:text-xl">
            🌾 Pharmacognosy Lab
          </h2>
          <span className="rounded-full border border-[#2F7D5B] bg-[#2F7D5B]/15 px-3 py-1.5 text-xs font-semibold text-[#7fd1a6]">
            {modeLabel}
          </span>
        </div>
      </header>

      <main className="relative z-10 mx-auto grid max-w-6xl gap-5 px-4 pb-14 pt-5 sm:px-6 sm:pt-8 lg:grid-cols-[1.25fr_0.75fr] lg:gap-8">
        {/* ============ PANNEAU DE RÉPONSE ============ */}
        <section
          aria-label={t('Your answer', 'Votre réponse')}
          className="order-1 self-start rounded-2xl border border-[#B89A5A]/60 bg-[#1D2A3A] p-5 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.9)] sm:p-6 lg:sticky lg:top-24 lg:order-2"
        >
          {choices ? (
            <>
              <h3 className="dl-display text-xl font-bold text-[#B89A5A]">
                {t('Choose the correct scientific name:', 'Choisissez le bon nom scientifique:')}
              </h3>
              <p className="mt-1 text-sm text-[#F2EFE6]/65">
                {t('All clues are on the table. Pick one.', 'Tous les indices sont révélés. Faites votre choix.')}
              </p>
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
                {choices.map((choice, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleChoiceClick(choice)}
                    className="rounded-lg border-2 border-[#F2EFE6]/25 bg-[#0B0D0D]/40 px-4 py-3.5 text-left text-base font-semibold text-[#F2EFE6] transition-colors hover:border-[#B89A5A] hover:bg-[#B89A5A]/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B89A5A]"
                  >
                    <em>{choice}</em>
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <h3 className="dl-display text-xl font-bold text-[#B89A5A]">
                {t('What is its scientific name?', 'Quel est son nom scientifique ?')}
              </h3>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleGuess();
                }}
                className="mt-4 flex flex-col gap-3"
              >
                <label htmlFor="game-guess" className="sr-only">
                  {t('Scientific name', 'Nom scientifique')}
                </label>
                <input
                  id="game-guess"
                  type="text"
                  value={guess}
                  onChange={(e) => setGuess(e.target.value)}
                  placeholder={t('Genus + species (scientific name)...', 'Genre + espèce (nom scientifique)...')}
                  autoComplete="off"
                  autoCapitalize="off"
                  spellCheck="false"
                  className="dl-input"
                />
                <button
                  type="submit"
                  className="w-full rounded-lg border-0 bg-[#2F7D5B] px-4 py-3.5 text-base font-semibold text-[#F2EFE6] shadow-lg shadow-[#2F7D5B]/25 transition-colors hover:bg-[#379168] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F2EFE6] focus-visible:ring-offset-2 focus-visible:ring-offset-[#1D2A3A]"
                >
                  ✓ {t('Submit Guess', 'Soumettre')}
                </button>
                <p className="m-0 text-center text-xs text-[#F2EFE6]/55">
                  {t('Answer with the scientific name only: genus + species. Common names are not accepted.', 'Répondez uniquement par le nom scientifique : genre + espèce. Les noms courants ne sont pas acceptés.')}
                </p>
              </form>

              {canRevealNextClue && (
                <div className="mt-3">
                  <button
                    type="button"
                    onClick={handleNextClue}
                    className="w-full rounded-lg border-0 bg-[#3F628C] px-4 py-3.5 text-base font-semibold text-[#F2EFE6] transition-colors hover:bg-[#4a73a3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F2EFE6] focus-visible:ring-offset-2 focus-visible:ring-offset-[#1D2A3A]"
                  >
                    💡 {t('Request Next Clue', 'Indice suivant')}
                  </button>
                  <p className="mt-1.5 text-center text-xs text-[#F2EFE6]/55">
                    {t('Reveals a new clue without answering (-100 points).', 'Révèle un nouvel indice sans répondre (-100 points).')}
                  </p>
                </div>
              )}
            </>
          )}

          {wrongGuesses > 0 && (
            <p
              key={wrongGuesses}
              role="alert"
              className="dl-shake mt-4 rounded-lg border border-[#e8a08f]/40 bg-[#e8a08f]/10 px-3 py-2 text-sm text-[#f0b5a6]"
            >
              {t(`Wrong! (${wrongGuesses} incorrect)`, `Mauvaise réponse! (${wrongGuesses})`)}
            </p>
          )}

          <button
            type="button"
            onClick={handleGiveUp}
            className="mt-5 w-full rounded-lg border border-[#E63946]/60 bg-transparent px-4 py-3 text-sm font-semibold text-[#ff8f9a] transition-colors hover:bg-[#E63946]/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff8f9a]"
          >
            🚪 {t('Give Up', 'Abandonner')}
          </button>
        </section>

        {/* ============ DOSSIER DU CAS ============ */}
        <section aria-label={t('Case file', 'Dossier du cas')} className="order-2 lg:order-1">
          <div className="ml-5 inline-flex items-center gap-2 rounded-t-lg border border-b-0 border-[#B89A5A]/60 bg-[#1D2A3A] px-4 py-2 text-xs font-semibold tracking-[0.14em] text-[#B89A5A]">
            <span aria-hidden="true">★</span> CASE FILE #{caseNumber}
          </div>

          <div className="rounded-xl rounded-tl-none border border-[#B89A5A]/60 bg-[#1D2A3A] p-3 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.85),0_0_60px_-20px_rgba(22,124,128,0.4)] sm:p-4">
            <div className="rounded-lg bg-[#F2EFE6] p-4 text-[#1D2A3A] sm:p-6">
              {/* Infos du dossier */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#B89A5A]/50 pb-4">
                <div>
                  <p className="text-[11px] font-semibold tracking-[0.14em] text-[#7a6330]">
                    {t('CATEGORY', 'CATÉGORIE')}
                  </p>
                  {categoryText ? (
                    <p className="dl-display text-lg font-bold text-[#1D2A3A]">{categoryText}</p>
                  ) : (
                    <p className="mt-1 inline-flex items-center gap-2 text-sm font-semibold text-[#1D2A3A]/70">
                      <span className="inline-block h-4 w-20 rounded-sm bg-[#1D2A3A]" aria-hidden="true" />
                      {t('classified', 'confidentiel')}
                    </p>
                  )}
                </div>
                <span className="rounded-full border border-[#B89A5A] bg-[#B89A5A]/15 px-3 py-1.5 text-sm font-semibold text-[#7a6330]">
                  {potentialScore} {t('pts if solved now', 'pts si résolu maintenant')}
                </span>
              </div>

              {/* Progression */}
              <div className="mt-4 flex items-center justify-between gap-3">
                <p className="text-sm font-semibold text-[#1D2A3A]">
                  {t('Available Clues', 'Indices Disponibles')} ({revealedCluesCount}/{allClues.length})
                </p>
                <div className="flex gap-1.5" aria-hidden="true">
                  {allClues.map((_, i) => (
                    <span
                      key={i}
                      className={`h-2 w-2 rounded-full ${i < revealedCluesCount ? 'bg-[#167C80]' : 'bg-[#1D2A3A]/20'}`}
                    />
                  ))}
                </div>
              </div>

              {/* Indices : les plus récents en haut sur téléphone, ordre normal sur grand écran */}
              <ol className="mt-4 flex list-none flex-col-reverse gap-3 p-0 lg:flex-col">
                {revealedClues.map((clue, idx) => {
                  const newest = idx === revealedCluesCount - 1;
                  return (
                    <li
                      key={clue.id}
                      className={`dl-clue-in rounded-md border-l-4 bg-white/70 px-4 py-3 ${
                        newest ? 'border-[#B89A5A] shadow-md shadow-[#B89A5A]/20' : 'border-[#167C80]'
                      }`}
                    >
                      <p className="flex items-center gap-2 text-xs font-semibold tracking-wide text-[#167C80]">
                        <span className="text-[#7a6330]">#{idx + 1}</span>
                        <span aria-hidden="true">{clue.icon}</span>
                        <span>{clue.label.toUpperCase()}</span>
                        {newest && idx > 0 && (
                          <span className="rounded-full bg-[#B89A5A]/25 px-2 py-0.5 text-[10px] text-[#7a6330]">
                            {t('NEW', 'NOUVEAU')}
                          </span>
                        )}
                      </p>
                      <p className="mt-1 text-[0.95rem] leading-relaxed text-[#1D2A3A]">{clue.text}</p>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

export default PharmacognosyGame;