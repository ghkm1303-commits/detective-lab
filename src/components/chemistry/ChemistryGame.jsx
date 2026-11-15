import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  applyFilters,
  buildClues,
  caseNumberFor,
  chapterLabel,
  checkGuess,
  getClassLabel,
  hasClues,
  pickText,
  shuffle,
  shuffleClueGroups,
} from '../../utils/therapeuticChemistry';
import { pick } from '../../utils/chemistryItems';
import MoleculeViewer from './MoleculeViewer';
import MoleculeModal from './MoleculeModal';
import { SarLegend } from './ClueCard';
import structures from '../../data/structures.json';
import '../../tailwind.css';
import '../../detective.css';

const pickRandom = (list) => list[Math.floor(Math.random() * list.length)];

const ChemistryGame = ({
  molecules = [],
  chapters = [],
  selectedFilters,
  selectedLessons,
  retryOrganismId,
  gameMode,
  onGameEnd,
  onBack,
  currentLang,
}) => {
  const [hiddenMolecule, setHiddenMolecule] = useState(null);
  const [pool, setPool] = useState([]);
  const [allClues, setAllClues] = useState([]);
  const [revealedCluesCount, setRevealedCluesCount] = useState(1);
  const [guess, setGuess] = useState('');
  const [wrongGuesses, setWrongGuesses] = useState(0);
  const [choices, setChoices] = useState(null);
  const [emptyPool, setEmptyPool] = useState(false);
  const [zoomed, setZoomed] = useState(null);
  const startedAtRef = useRef(Date.now());

  const lang = currentLang === 'fr' ? 'fr' : 'en';
  const t = (en, fr) => (currentLang === 'en' ? en : fr);

  useEffect(() => {
    let filteredPool = molecules.filter(hasClues);

    if (selectedLessons && selectedLessons.length > 0) {
      filteredPool = filteredPool.filter((m) => selectedLessons.includes(m.courseId));
    } else if (selectedFilters) {
      filteredPool = applyFilters(filteredPool, selectedFilters);
    }

    if (filteredPool.length === 0) {
      setEmptyPool(true);
      return;
    }

    setEmptyPool(false);
    // "Retry Case" : on rejoue exactement la même molécule ; sinon un cas au hasard
    const retryTarget = retryOrganismId ? molecules.find((m) => m.id === retryOrganismId) : null;
    const molecule = retryTarget || pickRandom(filteredPool);
    startedAtRef.current = Date.now();
    setHiddenMolecule(molecule);
    setPool(filteredPool);
    setChoices(null);
    setWrongGuesses(0);
    setGuess('');
    setZoomed(null);
    // Tous les indices (8 types, les longs coupés en deux) : ordre mélangé à chaque session,
    // les deux moitiés d'un même indice restent l'une derrière l'autre
    setAllClues(shuffleClueGroups(buildClues(molecule, lang)));
    setRevealedCluesCount(1);
  }, [molecules, selectedFilters, selectedLessons, retryOrganismId, gameMode, currentLang]);

  const caseNumber = useMemo(() => caseNumberFor(hiddenMolecule), [hiddenMolecule]);

  // Structure chimique (SMILES) de la molécule cachée, si elle existe dans structures.json
  const structure = hiddenMolecule ? structures[hiddenMolecule.id] : undefined;

  const displayName = (m) => (lang === 'fr' ? m.names.fr || m.names.en : m.names.en || m.names.fr);

  const buildChoices = () => {
    const others = pool.filter((m) => m !== hiddenMolecule);
    const wrongOptions = shuffle(others).slice(0, 3).map(displayName);
    setChoices(shuffle([displayName(hiddenMolecule), ...wrongOptions]));
  };

  const finishGame = (correct, cluesUsed) => {
    const score = correct ? Math.max(100, 1000 - cluesUsed * 100) : 0;
    const xpEarned = correct ? Math.max(score - 300, 0) : 0;
    // Le récap reprend l'indice « indications » en entier (ses deux moitiés s'il a été coupé)
    const recapText = buildClues(hiddenMolecule, lang)
      .filter((c) => c.group === 'indications')
      .map((c) => c.text)
      .join(' ');
    onGameEnd({
      correct,
      drugName: hiddenMolecule.names.en,
      drugClass: getClassLabel(hiddenMolecule, lang),
      score,
      xpEarned,
      cluesUsed,
      organism: hiddenMolecule,
      organismId: hiddenMolecule.id,
      structure: structure || null,
      totalClues: allClues.length,
      timeSeconds: Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000)),
      recap: recapText || (allClues[0] ? allClues[0].text : ''),
      markers: allClues.slice(0, 3).map((c) => `${c.icon} ${c.label}: ${c.text}`),
    });
  };

  const handleGuess = () => {
    if (!guess.trim() || !hiddenMolecule) return;
    if (checkGuess(guess, hiddenMolecule)) {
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

  // Révèle l'indice suivant sans répondre (coûte autant qu'une mauvaise réponse)
  const handleNextClue = () => {
    if (revealedCluesCount < allClues.length) setRevealedCluesCount(revealedCluesCount + 1);
  };

  const handleChoiceClick = (choice) => {
    finishGame(checkGuess(choice, hiddenMolecule), allClues.length);
  };

  const handleGiveUp = () => finishGame(false, revealedCluesCount);

  if (emptyPool) {
    return (
      <div className="dl-app relative isolate flex min-h-screen flex-col items-center justify-center gap-5 px-4 text-center">
        <div className="dl-app-bg" aria-hidden="true" />
        <p className="relative z-10 max-w-md text-base text-[#F2EFE6]/80">
          {t(
            'No compound is available for this selection yet. More chapters are coming soon.',
            "Aucune molécule n'est encore disponible pour cette sélection. D'autres chapitres arrivent bientôt."
          )}
        </p>
        <button
          type="button"
          onClick={onBack}
          className="relative z-10 rounded-lg border-0 bg-[#3F628C] px-5 py-3 text-sm font-semibold text-[#F2EFE6] hover:bg-[#4a73a3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F2EFE6]"
        >
          ← {t('Back', 'Retour')}
        </button>
      </div>
    );
  }

  if (!hiddenMolecule) {
    return (
      <div className="dl-app flex items-center justify-center text-base text-[#F2EFE6]/70">
        {t('Loading game...', 'Chargement du jeu...')}
      </div>
    );
  }

  const revealedClues = allClues.slice(0, revealedCluesCount);
  const canRevealNextClue = !choices && revealedCluesCount < allClues.length;
  const potentialScore = Math.max(100, 1000 - (choices ? allClues.length : revealedCluesCount) * 100);

  // Illustration attachée à un indice : squelette pour « skeleton », structure complète + RSA pour « sar ».
  // Si un indice est coupé en deux, l'image n'apparaît que sur la première moitié.
  const visualFor = (clue, idx) => {
    if (!structure) return null;
    if (revealedClues.findIndex((c) => c.group === clue.group) !== idx) return null;
    if (clue.group === 'skeleton' && structure.scaffoldSmiles) {
      const name = structure.scaffoldName ? ` — ${pick(structure.scaffoldName, lang)}` : '';
      return {
        smiles: structure.scaffoldSmiles,
        caption: `${t('Core scaffold', 'Squelette de base')}${name}`,
        hl: undefined,
        notes: null,
      };
    }
    if (clue.group === 'sar' && structure.smiles) {
      const hl = (structure.sarAnnotations || []).flatMap((a) => a.atomIndices || []);
      return {
        smiles: structure.smiles,
        caption: t('Structure & SAR', 'Structure & RSA'),
        hl: hl.length ? hl : undefined,
        notes: structure.sarAnnotations || null,
      };
    }
    return null;
  };

  const modeLabel =
    gameMode === 'blind'
      ? `🔍 ${t('Open Investigation', 'Enquête Ouverte')}`
      : gameMode === 'byLesson'
        ? `🗂️ ${t('Lesson Files', 'Dossiers par Leçon')}`
        : `📚 ${t('Targeted Search', 'Recherche Ciblée')}`;

  // En recherche ciblée sur un seul chapitre, le chapitre est déjà connu ; sinon il reste confidentiel
  const knownChapter =
    gameMode === 'focused' && selectedFilters && selectedFilters.chapters && selectedFilters.chapters.length === 1
      ? selectedFilters.chapters[0]
      : null;
  const categoryText = knownChapter ? chapterLabel(chapters, knownChapter, lang) : null;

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
            💊 Therapeutic Chemistry Lab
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
                {t('Choose the correct compound:', 'Choisissez la bonne molécule:')}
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
                    {choice}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <h3 className="dl-display text-xl font-bold text-[#B89A5A]">
                {t('What compound is it?', 'Quelle molécule est-ce?')}
              </h3>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleGuess();
                }}
                className="mt-4 flex flex-col gap-3"
              >
                <label htmlFor="game-guess" className="sr-only">
                  {t('Compound name', 'Nom de la molécule')}
                </label>
                <input
                  id="game-guess"
                  type="text"
                  value={guess}
                  onChange={(e) => setGuess(e.target.value)}
                  placeholder={t('Enter compound name...', 'Entrez le nom de la molécule...')}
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
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#B89A5A]/50 pb-4">
                <div>
                  <p className="text-[11px] font-semibold tracking-[0.14em] text-[#7a6330]">
                    {t('CHAPTER', 'CHAPITRE')}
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

              <div className="mt-4 flex items-center justify-between gap-3">
                <p className="text-sm font-semibold text-[#1D2A3A]">
                  {t('Available Clues', 'Indices Disponibles')} ({revealedCluesCount}/{allClues.length})
                </p>
                <div className="flex flex-wrap justify-end gap-1.5" aria-hidden="true">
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
                  const visual = visualFor(clue, idx);
                  return (
                    <li
                      key={clue.id}
                      className={`dl-clue-in rounded-md border-l-4 bg-white/70 px-4 py-3 ${
                        newest ? 'border-[#B89A5A] shadow-md shadow-[#B89A5A]/20' : 'border-[#167C80]'
                      }`}
                    >
                      <p className="flex items-center gap-2 text-xs font-semibold tracking-wide text-[#167C80]">
                        <span className="text-[#7a6330]">#{idx + 1}</span>
                        <span>
                          {clue.icon} {clue.label.toUpperCase()}
                        </span>
                        {newest && idx > 0 && (
                          <span className="rounded-full bg-[#B89A5A]/25 px-2 py-0.5 text-[10px] text-[#7a6330]">
                            {t('NEW', 'NOUVEAU')}
                          </span>
                        )}
                      </p>
                      <p className="mt-1 text-[0.95rem] leading-relaxed text-[#1D2A3A]">{pickText(clue.text, lang)}</p>

                      {visual && (
                        <figure className="m-0 mt-3">
                          <div className="relative rounded-lg border border-[#1D2A3A]/15 bg-white p-2">
                            <MoleculeViewer
                              smiles={visual.smiles}
                              theme="light"
                              width={400}
                              height={280}
                              highlightAtoms={visual.hl}
                              className="mx-auto aspect-[10/7] w-full max-w-sm"
                              alt={visual.caption}
                            />
                            <button
                              type="button"
                              onClick={() => setZoomed(visual)}
                              aria-label={t('Enlarge structure', 'Agrandir la structure')}
                              className="absolute right-2 top-2 rounded-md border border-[#1D2A3A]/25 bg-white/90 px-2 py-1 text-sm text-[#1D2A3A] transition-colors hover:bg-[#B89A5A]/25 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#167C80]"
                            >
                              🔍
                            </button>
                          </div>
                          <figcaption className="mt-1.5 text-center text-[11px] font-medium text-[#1D2A3A]/60">
                            {visual.caption}
                          </figcaption>
                        </figure>
                      )}
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
        </section>
      </main>

      {/* ============ ZOOM SUR LA STRUCTURE ============ */}
      <MoleculeModal
        open={!!zoomed}
        onClose={() => setZoomed(null)}
        title={zoomed ? zoomed.caption : ''}
        smiles={zoomed ? zoomed.smiles : undefined}
        highlightAtoms={zoomed ? zoomed.hl : undefined}
        footer={
          zoomed && zoomed.notes && zoomed.notes.length ? <SarLegend items={zoomed.notes} lang={lang} /> : undefined
        }
      />
    </div>
  );
};

export default ChemistryGame;