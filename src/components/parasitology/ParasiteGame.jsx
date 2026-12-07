import React, { useState, useEffect, useMemo, useRef } from 'react';
import { checkGuess } from '../../utils/gameLogic';
import { buildLessonMap } from '../../utils/parasiteLessons';
import { SPECIMENS } from './Specimen';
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

const pickRandomOrganism = (list) => list[Math.floor(Math.random() * list.length)];

const shuffle = (arr) => [...arr].sort(() => Math.random() - 0.5);

const normalizeStr = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

// Numéro de dossier à 4 chiffres, stable pour un organisme donné (ne révèle pas son nom)
const caseNumberFor = (organism) => {
  if (!organism) return '0000';
  const source = String(organism.id !== undefined ? organism.id : (organism.names && organism.names.en) || '');
  let hash = 7;
  for (let i = 0; i < source.length; i += 1) {
    hash = (hash * 31 + source.charCodeAt(i)) % 9000;
  }
  return String(hash + 1).padStart(4, '0');
};

const CATEGORY_LABELS = {
  protozoa: { en: 'Protozoa', fr: 'Protozoaires' },
  helminth: { en: 'Helminths', fr: 'Helminthes' },
  fungal: { en: 'Fungi', fr: 'Champignons' },
  entomology: { en: 'Medical entomology', fr: 'Entomologie médicale' },
  overview: { en: 'Overview', fr: "Vue d'ensemble" },
};

// ---------------------------------------------------------------------------
// Micro-Clue Engine : chaque indice de jeu = UNE info diagnostique courte.
// ---------------------------------------------------------------------------
const MAX_CLUE_WORDS = 22;

const countWords = (text) => String(text || '').trim().split(/\s+/).filter(Boolean).length;

const pickText = (value, lang) => {
  if (value && typeof value === 'object' && !Array.isArray(value)) return value[lang] || value.en || '';
  return value || '';
};

const pickList = (value, lang) => {
  if (Array.isArray(value)) return value;
  if (value && typeof value === 'object') return value[lang] || value.en || [];
  return value ? [value] : [];
};

const microFact = (text, maxWords = MAX_CLUE_WORDS) => {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return '—';

  const sentences = clean.match(/.+?[.!?;](?=\s|$)|.+$/g) || [clean];
  let out = sentences[0].trim();
  for (let i = 1; i < sentences.length && countWords(out) < 8; i += 1) {
    const next = `${out.replace(/[;]$/, '.')} ${sentences[i].trim()}`;
    if (countWords(next) > maxWords) break;
    out = next;
  }

  let ellipsis = false;
  if (countWords(out) > maxWords) {
    const head = out.split(' ').slice(0, maxWords).join(' ');
    const cut = Math.max(head.lastIndexOf(', '), head.lastIndexOf(' ('), head.lastIndexOf(' - '), head.lastIndexOf(' – '));
    if (cut > head.length * 0.45) {
      out = head.slice(0, cut);
    } else {
      out = head;
      ellipsis = true;
    }
  }

  out = out.replace(/[\s,;:.\-–]+$/, '');
  return ellipsis ? `${out}…` : `${out}.`;
};

// Construit les 8 indices structurés (pour l'affichage Dossier + le récapitulatif onGameEnd)
const buildStructuredClues = (organism, lang) => {
  const en = lang === 'en';
  const clinical = pickList(organism.clinicalManifestations, lang)
    .slice(0, 2)
    .filter(Boolean)
    .join('; ');
  const eosinophiliaFact = organism.eosinophilia
    ? (en ? 'Blood eosinophilia is typically present.' : "L'hyperéosinophilie sanguine est habituelle.")
    : (en ? 'Blood eosinophilia is not a typical feature.' : "L'hyperéosinophilie sanguine n'est pas un signe habituel.");

  const definitions = [
    {
      key: 'clinical',
      icon: '🩺',
      domain: en ? 'PATIENT PRESENTATION' : 'TABLEAU CLINIQUE',
      label: en ? 'Clinical' : 'Clinique',
      fact: microFact(clinical),
      accent: 'border-[#167C80]',
      tagColor: 'text-[#167C80]',
    },
    {
      key: 'transmission',
      icon: '🦟',
      domain: en ? 'VECTOR & EXPOSURE' : 'VECTEUR & EXPOSITION',
      label: 'Transmission',
      fact: microFact(pickText(organism.transmission, lang)),
      accent: 'border-[#2F7D5B]',
      tagColor: 'text-[#2F7D5B]',
    },
    {
      key: 'diagnosis',
      icon: '🔬',
      domain: en ? 'MICROSCOPY & LAB' : 'MICROSCOPIE & LABO',
      label: en ? 'Diagnosis' : 'Diagnostic',
      fact: microFact(pickText(organism.diagnosis, lang)),
      accent: 'border-[#B89A5A]',
      tagColor: 'text-[#7a6330]',
    },
    {
      key: 'lifecycle',
      icon: '🔄',
      domain: en ? 'PATHOGENESIS & CYCLE' : 'CYCLE & PATHOGÉNIE',
      label: en ? 'Life cycle' : 'Cycle de vie',
      fact: microFact(pickText(organism.lifecycle, lang)),
      accent: 'border-[#3F628C]',
      tagColor: 'text-[#3F628C]',
    },
    {
      key: 'class',
      icon: '🏷️',
      domain: en ? 'TAXONOMY' : 'TAXONOMIE',
      label: en ? 'Class' : 'Classe',
      fact: microFact(getClassLabel(organism, lang)),
      accent: 'border-[#7a6330]',
      tagColor: 'text-[#7a6330]',
    },
    {
      key: 'treatment',
      icon: '💊',
      domain: en ? 'THERAPEUTICS' : 'THÉRAPEUTIQUE',
      label: en ? 'Treatment' : 'Traitement',
      fact: microFact(pickText(organism.treatment, lang)),
      accent: 'border-[#167C80]',
      tagColor: 'text-[#167C80]',
    },
    {
      key: 'geography',
      icon: '🌍',
      domain: en ? 'EPIDEMIOLOGY' : 'ÉPIDÉMIOLOGIE',
      label: en ? 'Geography' : 'Répartition',
      fact: microFact(pickText(organism.geographicDistribution, lang)),
      accent: 'border-[#2F7D5B]',
      tagColor: 'text-[#2F7D5B]',
    },
    {
      key: 'eosinophilia',
      icon: '🩸',
      domain: en ? 'HEMATOLOGY' : 'HÉMATOLOGIE',
      label: en ? 'Eosinophilia' : 'Hyperéosinophilie',
      fact: eosinophiliaFact,
      accent: 'border-[#E63946]',
      tagColor: 'text-[#b52a35]',
    },
  ];

  return definitions.map((item) => ({
    ...item,
    legacyString: `🔬 ${item.label}: ${item.fact}`,
  }));
};

const ParasiteGame = ({
  organisms,
  selectedClass,
  selectedFilters,
  selectedLessons,
  retryOrganismId,
  gameMode,
  onGameEnd,
  onBack,
  currentLang,
}) => {
  const [hiddenOrganism, setHiddenOrganism] = useState(null);
  const [pool, setPool] = useState([]);
  const [allClues, setAllClues] = useState([]);
  const [revealedKeys, setRevealedKeys] = useState([]);
  const [latestKey, setLatestKey] = useState(null);
  const [guess, setGuess] = useState('');
  const [wrongGuesses, setWrongGuesses] = useState([]);
  const [choices, setChoices] = useState(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [notebookOpen, setNotebookOpen] = useState(false);
  const [eliminatedIds, setEliminatedIds] = useState([]);

  const startedAtRef = useRef(Date.now());
  const inputRef = useRef(null);

  const lang = currentLang === 'fr' ? 'fr' : 'en';
  const t = (en, fr) => (currentLang === 'en' ? en : fr);

  useEffect(() => {
    let filteredPool;

    if (selectedLessons && selectedLessons.length > 0) {
      const lessonMap = buildLessonMap(organisms);
      filteredPool = organisms.filter((o) => selectedLessons.includes(lessonMap.get(o.id)));
    } else {
      filteredPool = organisms.filter((o) => o.category !== 'entomology' && o.category !== 'overview');
      if (selectedClass) {
        filteredPool = filteredPool.filter((o) => o.category === selectedClass);
      }
      if (selectedFilters) {
        filteredPool = applyParasiteFilters(filteredPool, selectedFilters);
      }
    }

    if (filteredPool.length > 0) {
      const retryTarget = retryOrganismId ? organisms.find((o) => o.id === retryOrganismId) : null;
      const organism = retryTarget || pickRandomOrganism(filteredPool);
      const shuffledClues = shuffle(buildStructuredClues(organism, lang));

      startedAtRef.current = Date.now();
      setHiddenOrganism(organism);
      setPool(filteredPool);
      setChoices(null);
      setWrongGuesses([]);
      setGuess('');
      setShowSuggestions(false);
      setEliminatedIds([]);

      setAllClues(shuffledClues);
      setRevealedKeys(shuffledClues.length > 0 ? [shuffledClues[0].key] : []);
      setLatestKey(shuffledClues.length > 0 ? shuffledClues[0].key : null);
    }
  }, [organisms, selectedClass, selectedFilters, selectedLessons, retryOrganismId, gameMode, currentLang]);

  const caseNumber = useMemo(() => caseNumberFor(hiddenOrganism), [hiddenOrganism]);

  // Suggestions d'autocomplétion basées sur le pool actif
  const suggestions = useMemo(() => {
    const q = normalizeStr(guess);
    if (q.length < 2 || choices) return [];
    return pool
      .filter((o) => {
        const enName = normalizeStr(o.names && o.names.en);
        const frName = normalizeStr(o.names && o.names.fr);
        return enName.includes(q) || frName.includes(q);
      })
      .slice(0, 5);
  }, [guess, pool, choices]);

  // Liste triée pour le Carnet des Suspects
  const sortedSuspects = useMemo(
    () =>
      [...pool].sort((a, b) =>
        String((a.names && a.names[lang]) || (a.names && a.names.en) || '').localeCompare(
          String((b.names && b.names[lang]) || (b.names && b.names.en) || '')
        )
      ),
    [pool, lang]
  );

  // Ordre d'affichage fixe des sections du dossier (les indices débloqués remplissent le dossier).
  // Placé ICI (avant tout return anticipé) pour respecter l'ordre des hooks de React.
  const dossierClues = useMemo(() => {
    const order = ['clinical', 'transmission', 'diagnosis', 'lifecycle', 'class', 'treatment', 'geography', 'eosinophilia'];
    return order.map((key) => allClues.find((c) => c.key === key)).filter(Boolean);
  }, [allClues]);

  const revealSpecificClue = (key) => {
    if (choices || revealedKeys.includes(key)) return;
    setRevealedKeys((prev) => [...prev, key]);
    setLatestKey(key);
  };

  const revealNextRandomClue = () => {
    const next = allClues.find((c) => !revealedKeys.includes(c.key));
    if (!next) return false;
    setRevealedKeys((prev) => [...prev, next.key]);
    setLatestKey(next.key);
    return true;
  };

  const buildChoices = () => {
    const others = pool.filter((o) => o !== hiddenOrganism);
    const wrongOptions = shuffle(others)
      .slice(0, 3)
      .map((o) => (currentLang === 'en' ? o.names.en : o.names.fr));
    const correctOption = currentLang === 'en' ? hiddenOrganism.names.en : hiddenOrganism.names.fr;
    setChoices(shuffle([correctOption, ...wrongOptions]));
  };

  const finishGame = (correct, cluesUsed) => {
    const score = correct ? Math.max(100, 1000 - cluesUsed * 100) : 0;
    const xpEarned = correct ? Math.max(score - 300, 0) : 0;
    const revealedList = revealedKeys
      .map((k) => allClues.find((c) => c.key === k))
      .filter(Boolean)
      .map((c) => c.legacyString);

    onGameEnd({
      correct,
      drugName: hiddenOrganism.names.en,
      drugClass: getClassLabel(hiddenOrganism, lang),
      score,
      xpEarned,
      cluesUsed,
      organism: hiddenOrganism,
      organismId: hiddenOrganism.id,
      totalClues: allClues.length,
      timeSeconds: Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000)),
      recap: microFact(pickText(hiddenOrganism.diagnosis, lang), 25),
      markers: revealedList.slice(0, 3),
    });
  };

  const submitCandidate = (candidateText) => {
    const trimmed = String(candidateText || '').trim();
    if (!trimmed || !hiddenOrganism) return;

    const isCorrect = checkGuess(trimmed, hiddenOrganism);
    if (isCorrect) {
      finishGame(true, revealedKeys.length);
      return;
    }

    setWrongGuesses((prev) => [...prev, trimmed]);
    setGuess('');
    setShowSuggestions(false);

    if (revealedKeys.length < allClues.length) {
      revealNextRandomClue();
    } else {
      buildChoices();
    }
  };

  const handleGuess = () => {
    submitCandidate(guess);
  };

  const handleChoiceClick = (choice) => {
    const isCorrect = checkGuess(choice, hiddenOrganism);
    finishGame(isCorrect, allClues.length);
  };

  const handleGiveUp = () => {
    finishGame(false, revealedKeys.length);
  };

  const toggleEliminateSuspect = (id) => {
    setEliminatedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  if (!hiddenOrganism) {
    return (
      <div className="dl-app flex items-center justify-center text-base text-[#F2EFE6]/70">
        {t('Loading game...', 'Chargement du jeu...')}
      </div>
    );
  }

  const revealedCount = revealedKeys.length;
  const canRevealNextClue = !choices && revealedCount < allClues.length;
  const potentialScore = Math.max(100, 1000 - (choices ? allClues.length : revealedCount) * 100);

  const modeLabel =
    gameMode === 'blind'
      ? `🔍 ${t('Open Investigation', 'Enquête Ouverte')}`
      : gameMode === 'byLesson'
        ? `🗂️ ${t('Lesson Files', 'Dossiers par Leçon')}`
        : `📚 ${t('Targeted Search', 'Recherche Ciblée')}`;

  const knownCategory =
    selectedClass ||
    (selectedFilters && selectedFilters.categories && selectedFilters.categories.length === 1
      ? selectedFilters.categories[0]
      : null);
  const categoryKnown = gameMode === 'focused' && knownCategory;
  const categoryText = categoryKnown
    ? CATEGORY_LABELS[knownCategory]
      ? CATEGORY_LABELS[knownCategory][lang]
      : knownCategory
    : null;

  // Statuts vitaux de laboratoire (débloqués dynamiquement dès que l'indice correspondant est révélé)
  const eosRevealed = revealedKeys.includes('eosinophilia');
  const geoRevealed = revealedKeys.includes('geography');
  const diagRevealed = revealedKeys.includes('diagnosis');

  // Dessin de la lame : seulement si on a un schéma dédié pour cet organisme (sinon schéma neutre)
  const slideArt = SPECIMENS[hiddenOrganism.id] || null;

  const renderNextClueButton = () =>
    canRevealNextClue ? (
      <div>
        <button
          type="button"
          onClick={revealNextRandomClue}
          className="w-full rounded-lg border-0 bg-[#3F628C] px-4 py-3 text-sm font-semibold text-[#F2EFE6] transition-colors hover:bg-[#4a73a3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F2EFE6] focus-visible:ring-offset-2 focus-visible:ring-offset-[#1D2A3A] sm:py-3.5 sm:text-base"
        >
          💡 {t('Request Next Clue', 'Indice suivant')}
        </button>
        <p className="mt-1.5 text-center text-xs text-[#F2EFE6]/55">
          {t(
            'Reveals a random clue or tap any sealed card (-100 pts).',
            'Révèle un indice aléatoire ou touchez une carte scellée (-100 pts).'
          )}
        </p>
      </div>
    ) : null;

  return (
    <div className="dl-app relative isolate overflow-x-clip">
      <div className="dl-app-bg" aria-hidden="true" />

      {/* ============ EN-TÊTE ============ */}
      <header className="sticky top-0 z-40 border-b border-[#B89A5A]/25 bg-[#1D2A3A]/95 shadow-lg shadow-black/30 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3.5 py-2.5 sm:px-6 sm:py-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#F2EFE6]/25 bg-transparent px-3 py-1.5 text-sm font-medium text-[#F2EFE6] transition-colors hover:border-[#B89A5A] hover:text-[#B89A5A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B89A5A]"
          >
            <span aria-hidden="true">←</span> {t('Back', 'Retour')}
          </button>

          <h2 className="dl-display hidden text-lg font-bold text-[#B89A5A] sm:block sm:text-xl">
            🦠 Parasitology Lab
          </h2>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setNotebookOpen((v) => !v)}
              aria-expanded={notebookOpen}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B89A5A] ${
                notebookOpen
                  ? 'border-[#B89A5A] bg-[#B89A5A] text-[#0B0D0D]'
                  : 'border-[#B89A5A]/50 bg-[#B89A5A]/10 text-[#B89A5A] hover:bg-[#B89A5A]/20'
              }`}
            >
              <span>📓</span>
              <span className="hidden sm:inline">{t('Suspects', 'Suspects')}</span>
              <span className="rounded bg-black/20 px-1.5 py-0.5 text-[10px]">
                {pool.length - eliminatedIds.length}/{pool.length}
              </span>
            </button>

            <span className="max-w-[42vw] truncate rounded-full border border-[#2F7D5B] bg-[#2F7D5B]/15 px-2.5 py-1 text-xs font-semibold text-[#7fd1a6] sm:max-w-none sm:px-3 sm:py-1.5">
              {modeLabel}
            </span>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto grid max-w-6xl gap-6 px-3.5 pb-12 pt-4 sm:gap-6 sm:px-6 sm:pt-8 lg:grid-cols-[1.3fr_0.7fr] lg:gap-8">
        {/* ============ DOSSIER DU CAS & TABLEAU DE PREUVES ============ */}
        <section aria-label={t('Case file', 'Dossier du cas')} className="order-1">
          {/* Onglet supérieur du dossier */}
          <div className="ml-3 flex items-center gap-2 sm:ml-5">
            <div className="inline-flex items-center gap-2 rounded-t-lg border border-b-0 border-[#B89A5A]/60 bg-[#1D2A3A] px-3.5 py-1.5 text-[11px] font-semibold tracking-[0.14em] text-[#B89A5A] sm:px-4 sm:py-2 sm:text-xs">
              <span aria-hidden="true">★</span> CASE FILE #{caseNumber}
            </div>
            <span className="rounded-t-md border border-b-0 border-[#B89A5A]/30 bg-[#1D2A3A]/70 px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#F2EFE6]/70">
              {t('ACTIVE INVESTIGATION', 'ENQUÊTE EN COURS')}
            </span>
          </div>

          {/* Chemise cartonnée du dossier */}
          <div className="rounded-xl rounded-tl-none border border-[#B89A5A]/60 bg-[#1D2A3A] p-2.5 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.85),0_0_60px_-20px_rgba(22,124,128,0.4)] sm:p-4">
            <div className="rounded-lg bg-[#F2EFE6] p-3.5 text-[#1D2A3A] sm:p-6">
              {/* En-tête du dossier + Score potentiel */}
              <div className="flex flex-col gap-2.5 border-b border-[#B89A5A]/50 pb-3.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3 sm:pb-4">
                <div>
                  <p className="text-[11px] font-semibold tracking-[0.14em] text-[#7a6330]">
                    {t('PATHOGEN CLASSIFICATION', 'CLASSIFICATION DU PATHOGÈNE')}
                  </p>
                  {categoryText ? (
                    <p className="dl-display text-base font-bold text-[#1D2A3A] sm:text-lg">{categoryText}</p>
                  ) : (
                    <p className="mt-1 inline-flex items-center gap-2 text-xs font-semibold text-[#1D2A3A]/70 sm:text-sm">
                      <span className="inline-block h-3.5 w-16 rounded-sm bg-[#1D2A3A] sm:h-4 sm:w-20" aria-hidden="true" />
                      {t('CLASSIFIED SPECIMEN', 'SPÉCIMEN CLASSIFIÉ')}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-[#B89A5A] bg-[#B89A5A]/15 px-3 py-1 text-xs font-bold text-[#7a6330] sm:py-1.5 sm:text-sm">
                    🏆 {potentialScore} {t('pts', 'pts')}
                  </span>
                </div>
              </div>

              {/* Bandeau Télémétrie Labo & Lame Microscopique */}
              <div className="mt-3.5 grid grid-cols-1 gap-2.5 rounded-lg border border-[#1D2A3A]/15 bg-[#1D2A3A]/[0.04] p-3 sm:grid-cols-[auto_1fr] sm:items-center sm:gap-4">
                {/* Lame de microscope interactive */}
                <div className="flex items-center gap-3">
                  <div
                    className={`relative flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-2 transition-all ${
                      diagRevealed
                        ? 'border-[#167C80] bg-[#0B0D0D] shadow-inner'
                        : 'border-dashed border-[#1D2A3A]/35 bg-[#1D2A3A]/10'
                    }`}
                  >
                    {diagRevealed ? (
                      slideArt ? (
                        <div
                          className="dl-clue-in h-11 w-11"
                          role="img"
                          aria-label={t('Drawing of the microscope field', 'Dessin du champ microscopique')}
                        >
                          {slideArt}
                        </div>
                      ) : (
                        <svg viewBox="0 0 48 48" className="h-10 w-10 text-[#5fc3c7]" aria-hidden="true">
                          <circle cx="24" cy="24" r="18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 2" />
                          <ellipse cx="21" cy="22" rx="7" ry="4" transform="rotate(-25 21 22)" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="1.5" />
                          <circle cx="29" cy="27" r="3" fill="#B89A5A" />
                          <circle cx="19" cy="21" r="1.5" fill="#F2EFE6" />
                        </svg>
                      )
                    ) : (
                      <span className="text-lg opacity-50" aria-hidden="true">
                        🔬
                      </span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#7a6330]">
                      {t('WET MOUNT / SMEAR SLIDE', 'LAME MICROSCOPIQUE')}
                    </p>
                    <p className="text-xs font-semibold text-[#1D2A3A]">
                      {diagRevealed
                        ? t('Slide analyzed — see Lab finding below', 'Lame analysée — voir résultat Labo')
                        : t('Awaiting lab requisition', 'En attente d’analyse labo')}
                    </p>
                  </div>
                </div>

                {/* Pilules rapides d'orientation (Hyperéosinophilie & Zone endémique) */}
                <div className="flex flex-wrap gap-2 sm:justify-end">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-bold ${
                      !eosRevealed
                        ? 'border-[#1D2A3A]/20 bg-white/60 text-[#1D2A3A]/55'
                        : hiddenOrganism.eosinophilia
                          ? 'border-[#E63946]/40 bg-[#E63946]/10 text-[#a6212c]'
                          : 'border-[#2F7D5B]/40 bg-[#2F7D5B]/10 text-[#226145]'
                    }`}
                  >
                    🩸 {t('Eosinophilia:', 'Éosinophilie :')}{' '}
                    {!eosRevealed
                      ? t('PENDING', 'EN ATTENTE')
                      : hiddenOrganism.eosinophilia
                        ? t('ELEVATED (+)', 'ÉLEVÉE (+)')
                        : t('NORMAL (−)', 'NORMALE (−)')}
                  </span>

                  <span
                    className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-bold ${
                      geoRevealed
                        ? 'border-[#167C80]/40 bg-[#167C80]/10 text-[#115e61]'
                        : 'border-[#1D2A3A]/20 bg-white/60 text-[#1D2A3A]/55'
                    }`}
                  >
                    🌍 {geoRevealed ? t('GEO LOGGED', 'ZONE IDENTIFIÉE') : t('GEO SEALED', 'ZONE SCELLÉE')}
                  </span>
                </div>
              </div>

              {/* Barre de progression des preuves */}
              <div className="mt-4 flex items-center justify-between gap-3">
                <p className="text-xs font-bold uppercase tracking-wider text-[#1D2A3A] sm:text-sm">
                  {t('Forensic Evidence Board', 'Tableau des Preuves')} ({revealedCount}/{allClues.length})
                </p>
                <div className="flex gap-1.5" aria-hidden="true">
                  {allClues.map((c) => {
                    const isOpen = revealedKeys.includes(c.key);
                    return (
                      <span
                        key={c.key}
                        className={`h-2 w-2 rounded-full transition-colors ${
                          isOpen ? 'bg-[#167C80]' : 'bg-[#1D2A3A]/20'
                        }`}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Grille du Dossier : cartes révélées + cartes scellées cliquables */}
              <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
                {dossierClues.map((clue) => {
                  const isRevealed = revealedKeys.includes(clue.key);
                  const isNewest = clue.key === latestKey && revealedCount > 1;
                  const unlockOrder = revealedKeys.indexOf(clue.key) + 1;

                  if (isRevealed) {
                    return (
                      <article
                        key={clue.key}
                        className={`dl-clue-in rounded-lg border-l-4 bg-white/85 px-3.5 py-3 shadow-sm transition-all ${
                          clue.accent
                        } ${isNewest ? 'ring-2 ring-[#B89A5A] shadow-md shadow-[#B89A5A]/20' : ''}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className={`flex items-center gap-1.5 text-[10px] font-bold tracking-[0.12em] ${clue.tagColor}`}>
                            <span>{clue.icon}</span>
                            <span>{clue.domain}</span>
                          </p>
                          <div className="flex items-center gap-1.5">
                            {isNewest && (
                              <span className="rounded-full bg-[#B89A5A]/25 px-2 py-0.5 text-[9px] font-bold text-[#7a6330]">
                                {t('NEW', 'NOUVEAU')}
                              </span>
                            )}
                            <span className="text-[10px] font-bold text-[#1D2A3A]/40">#{unlockOrder}</span>
                          </div>
                        </div>
                        <p className="mt-1.5 text-sm leading-relaxed text-[#1D2A3A] sm:text-[0.92rem]">{clue.fact}</p>
                      </article>
                    );
                  }

                  return (
                    <button
                      key={clue.key}
                      type="button"
                      disabled={Boolean(choices)}
                      onClick={() => revealSpecificClue(clue.key)}
                      className="group flex flex-col justify-between rounded-lg border border-dashed border-[#1D2A3A]/25 bg-[#1D2A3A]/[0.04] px-3.5 py-3 text-left transition-colors hover:border-[#B89A5A] hover:bg-[#B89A5A]/10 disabled:cursor-default disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#167C80]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.12em] text-[#1D2A3A]/55 group-hover:text-[#7a6330]">
                          <span>{clue.icon}</span>
                          <span>{clue.domain}</span>
                        </span>
                        <span className="rounded bg-[#1D2A3A]/10 px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-[#1D2A3A]/60 group-hover:bg-[#B89A5A]/25 group-hover:text-[#7a6330]">
                          {choices ? t('LOCKED', 'VERROUILLÉ') : t('UNSEAL (-100)', 'OUVRIR (-100)')}
                        </span>
                      </div>
                      <div className="mt-2 flex items-center gap-2" aria-hidden="true">
                        <span className="h-2.5 w-3/4 rounded-sm bg-[#1D2A3A]/15" />
                        <span className="h-2.5 w-1/5 rounded-sm bg-[#1D2A3A]/10" />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Bouton indice suivant juste sous la boîte d'indices sur mobile */}
          <div className="mt-3 lg:hidden">{renderNextClueButton()}</div>
        </section>

        {/* ============ PANNEAU DE RÉPONSE & CARNET DES SUSPECTS ============ */}
        <section
          aria-label={t('Your answer', 'Votre réponse')}
          className="order-2 flex flex-col gap-4 self-start lg:sticky lg:top-24"
        >
          <div className="rounded-2xl border border-[#B89A5A]/60 bg-[#1D2A3A] p-4 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.9)] sm:p-6">
            {choices ? (
              <>
                <h3 className="dl-display text-lg font-bold text-[#B89A5A] sm:text-xl">
                  {t('Choose the correct organism:', 'Choisissez le bon organisme:')}
                </h3>
                <p className="mt-1 text-xs text-[#F2EFE6]/65 sm:text-sm">
                  {t('All clues are on the table. Pick one.', 'Tous les indices sont révélés. Faites votre choix.')}
                </p>
                <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
                  {choices.map((choice, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleChoiceClick(choice)}
                      className="rounded-lg border-2 border-[#F2EFE6]/25 bg-[#0B0D0D]/40 px-4 py-3 text-left text-sm font-semibold text-[#F2EFE6] transition-colors hover:border-[#B89A5A] hover:bg-[#B89A5A]/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B89A5A] sm:py-3.5 sm:text-base"
                    >
                      {choice}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="dl-display text-lg font-bold text-[#B89A5A] sm:text-xl">
                    {t('Identify Pathogen', 'Identifier le Pathogène')}
                  </h3>
                  <span className="text-xs font-semibold text-[#B89A5A] lg:hidden">
                    {potentialScore} {t('pts', 'pts')}
                  </span>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleGuess();
                  }}
                  className="relative mt-3 flex flex-col gap-2.5 sm:mt-4 sm:gap-3"
                >
                  <label htmlFor="game-guess" className="sr-only">
                    {t('Organism name', "Nom de l'organisme")}
                  </label>
                  <div className="relative">
                    <input
                      ref={inputRef}
                      id="game-guess"
                      type="text"
                      value={guess}
                      onFocus={() => setShowSuggestions(true)}
                      onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
                      onChange={(e) => {
                        setGuess(e.target.value);
                        setShowSuggestions(true);
                      }}
                      placeholder={t('Type genus or species...', 'Entrez le genre ou l’espèce...')}
                      autoComplete="off"
                      autoCapitalize="off"
                      spellCheck="false"
                      className="dl-input w-full"
                    />

                    {/* Autocomplétion différentielle */}
                    {showSuggestions && suggestions.length > 0 && (
                      <ul
                        role="listbox"
                        className="absolute left-0 right-0 top-full z-30 mt-1 max-h-52 overflow-y-auto rounded-lg border border-[#B89A5A]/60 bg-[#0B0D0D] py-1 shadow-2xl"
                      >
                        {suggestions.map((s) => {
                          const displayName = s.names[lang] || s.names.en;
                          const isEliminated = eliminatedIds.includes(s.id);
                          return (
                            <li key={s.id}>
                              <button
                                type="button"
                                onMouseDown={(e) => {
                                  e.preventDefault();
                                  setGuess(displayName);
                                  setShowSuggestions(false);
                                  if (inputRef.current) inputRef.current.focus();
                                }}
                                className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm transition-colors hover:bg-[#1D2A3A]"
                              >
                                <span
                                  className={`font-semibold ${
                                    isEliminated ? 'text-[#F2EFE6]/40 line-through' : 'text-[#F2EFE6]'
                                  }`}
                                >
                                  {displayName}
                                </span>
                                <span className="truncate text-[11px] text-[#B89A5A]">
                                  {getClassLabel(s, lang)}
                                </span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="w-full rounded-lg border-0 bg-[#2F7D5B] px-4 py-3 text-sm font-semibold text-[#F2EFE6] shadow-lg shadow-[#2F7D5B]/25 transition-colors hover:bg-[#379168] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F2EFE6] focus-visible:ring-offset-2 focus-visible:ring-offset-[#1D2A3A] sm:py-3.5 sm:text-base"
                  >
                    ✓ {t('Submit Diagnosis', 'Valider le Diagnostic')}
                  </button>
                </form>

                <div className="mt-3 hidden lg:block">{renderNextClueButton()}</div>
              </>
            )}

            {/* Historique des fausses pistes */}
            {wrongGuesses.length > 0 && (
              <div
                key={wrongGuesses.length}
                role="alert"
                className="dl-shake mt-3.5 rounded-lg border border-[#e8a08f]/40 bg-[#e8a08f]/10 px-3 py-2.5 text-xs text-[#f0b5a6] sm:mt-4 sm:text-sm"
              >
                <p className="font-semibold">
                  {t(
                    `Ruled out (${wrongGuesses.length} incorrect):`,
                    `Écarté (${wrongGuesses.length} erreur${wrongGuesses.length > 1 ? 's' : ''}) :`
                  )}
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {wrongGuesses.map((w, i) => (
                    <span
                      key={i}
                      className="rounded border border-[#e8a08f]/30 bg-black/25 px-2 py-0.5 text-[11px] line-through"
                    >
                      {w}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={handleGiveUp}
              className="mt-4 w-full rounded-lg border border-[#E63946]/60 bg-transparent px-4 py-2.5 text-xs font-semibold text-[#ff8f9a] transition-colors hover:bg-[#E63946]/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff8f9a] sm:mt-5 sm:py-3 sm:text-sm"
            >
              🚪 {t('Give Up', 'Abandonner')}
            </button>
          </div>

          {/* ============ CARNET DES SUSPECTS (OPTIONNEL / DÉPLIABLE) ============ */}
          {notebookOpen && (
            <aside
              aria-label={t('Suspect notebook', 'Carnet des suspects')}
              className="rounded-2xl border border-[#B89A5A]/50 bg-[#1D2A3A] p-4 shadow-xl"
            >
              <div className="flex items-center justify-between gap-2 border-b border-[#F2EFE6]/15 pb-2.5">
                <div>
                  <h4 className="dl-display text-sm font-bold text-[#B89A5A]">
                    📓 {t('Differential Notebook', 'Carnet des Différentiels')}
                  </h4>
                  <p className="text-[11px] text-[#F2EFE6]/60">
                    {t('Tap to cross out unlikely organisms', 'Touchez pour rayer un suspect')}
                  </p>
                </div>
                {eliminatedIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setEliminatedIds([])}
                    className="rounded border border-[#F2EFE6]/20 px-2 py-1 text-[10px] font-semibold text-[#F2EFE6]/75 hover:border-[#B89A5A] hover:text-[#B89A5A]"
                  >
                    {t('Reset', 'Réinitialiser')}
                  </button>
                )}
              </div>

              <ul className="mt-2.5 max-h-60 space-y-1 overflow-y-auto pr-1">
                {sortedSuspects.map((s) => {
                  const eliminated = eliminatedIds.includes(s.id);
                  const name = s.names[lang] || s.names.en;
                  return (
                    <li key={s.id} className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 hover:bg-black/20">
                      <button
                        type="button"
                        onClick={() => toggleEliminateSuspect(s.id)}
                        className={`min-w-0 flex-1 text-left text-xs font-medium transition-colors ${
                          eliminated ? 'text-[#F2EFE6]/35 line-through' : 'text-[#F2EFE6]/90'
                        }`}
                      >
                        {name}
                      </button>
                      {!choices && !eliminated && (
                        <button
                          type="button"
                          onClick={() => setGuess(name)}
                          title={t('Select as guess', 'Choisir comme réponse')}
                          className="shrink-0 rounded border border-[#2F7D5B]/50 bg-[#2F7D5B]/15 px-2 py-0.5 text-[10px] font-semibold text-[#7fd1a6] hover:bg-[#2F7D5B]/30"
                        >
                          {t('Pick', 'Choisir')}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </aside>
          )}
        </section>
      </main>
    </div>
  );
};

export default ParasiteGame;