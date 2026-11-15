// Numérotation des leçons de Parasitologie, calculée à partir de l'ORDRE des leçons
// (indépendante des lessonId exacts du fichier parasites.json).
// Tous les Plasmodium (paludisme) forment la leçon 8 ; les autres leçons gardent leur ordre
// et passent simplement par-dessus le numéro 8.

export const MALARIA_LESSON_NUMBER = 8;

const textOf = (v) => (typeof v === 'string' ? v : v ? `${v.en || ''} ${v.fr || ''}` : '');

export const isMalaria = (organism) => {
  if (!organism || organism.category === 'entomology') return false; // exclut Anopheles (vecteur)
  return (
    /plasmodium/i.test(organism.id || '') ||
    /plasmodium|paludisme|malaria/i.test(textOf(organism.names))
  );
};

// Retourne une Map : id de l'organisme -> numéro de leçon affiché
export const buildLessonMap = (organisms) => {
  const map = new Map();
  const hasMalaria = organisms.some(isMalaria);

  const oldIds = [
    ...new Set(
      organisms
        .filter((o) => !isMalaria(o) && Number.isFinite(Number(o.lessonId)))
        .map((o) => Number(o.lessonId))
    ),
  ].sort((a, b) => a - b);

  let next = oldIds.length > 0 ? oldIds[0] : 2;
  const renumbered = {};
  oldIds.forEach((oldId) => {
    if (hasMalaria && next === MALARIA_LESSON_NUMBER) next += 1;
    renumbered[oldId] = next;
    next += 1;
  });

  organisms.forEach((o) => {
    if (isMalaria(o)) {
      map.set(o.id, MALARIA_LESSON_NUMBER);
    } else if (renumbered[Number(o.lessonId)] !== undefined) {
      map.set(o.id, renumbered[Number(o.lessonId)]);
    }
  });

  return map;
};