const fs = require('fs');
const path = require('path');

const FILE = path.join(__dirname, 'src', 'data', 'parasites.json');
const BACKUP = path.join(__dirname, 'src', 'data', 'parasites.backup-malaria.json');
const MALARIA_LESSON = 8;

// Si certains parasites du paludisme ne sont pas détectés automatiquement,
// ajoute leurs "id" ici, par exemple : ['plasmodium-falciparum', 'plasmodium-vivax']
const EXTRA_MALARIA_IDS = [];

const data = JSON.parse(fs.readFileSync(FILE, 'utf8'));
const organisms = data.organisms;

const txt = (v) => (typeof v === 'string' ? v : v ? `${v.en || ''} ${v.fr || ''}` : '');

const isMalaria = (o) => {
  if (EXTRA_MALARIA_IDS.includes(o.id)) return true;
  if (o.category === 'entomology') return false; // exclut les moustiques vecteurs (Anopheles...)
  const names = txt(o.names);
  return (
    /plasmodium/i.test(o.id || '') ||
    /plasmodium|paludisme|malaria/i.test(names) ||
    /plasmodium|haemospor|hémospor/i.test(txt(o.class))
  );
};

const malaria = organisms.filter(isMalaria);

if (malaria.length === 0) {
  console.log('❌ Aucun organisme du paludisme détecté. Rien n\'a été modifié.\n');
  console.log('Protozoaires du fichier (id | nom | lessonId) :');
  organisms
    .filter((o) => o.category === 'protozoa')
    .forEach((o) => console.log(`  ${o.id} | ${o.names && o.names.en} | ${o.lessonId}`));
  console.log('\nAjoute les "id" du paludisme dans EXTRA_MALARIA_IDS en haut du script, puis relance.');
  process.exit(1);
}

fs.copyFileSync(FILE, BACKUP);

// 1) Les parasites du paludisme passent en leçon 8
malaria.forEach((o) => { o.lessonId = MALARIA_LESSON; });

// 2) Si une autre leçon occupe déjà le numéro 8, on décale celles-ci (8 et +) d'un cran
const others = organisms.filter((o) => !isMalaria(o));
const collision = others.some((o) => Number(o.lessonId) === MALARIA_LESSON);
if (collision) {
  others.forEach((o) => {
    if (Number(o.lessonId) >= MALARIA_LESSON) o.lessonId = Number(o.lessonId) + 1;
  });
}

// Validation
const ids = organisms.map((o) => o.id);
if (ids.length !== new Set(ids).size) {
  fs.copyFileSync(BACKUP, FILE);
  console.log('❌ Doublons d\'id détectés, fichier d\'origine restauré.');
  process.exit(1);
}

fs.writeFileSync(FILE, JSON.stringify(data, null, 2) + '\n', 'utf8');

console.log(`✅ ${malaria.length} organismes -> leçon ${MALARIA_LESSON} (Paludisme) :`);
malaria.forEach((o) => console.log(`   - ${o.id} | ${o.names && o.names.en}`));
console.log(collision ? '\nLes leçons suivantes ont été décalées de +1.' : '\nAucun décalage nécessaire.');

const counts = {};
organisms.forEach((o) => { counts[o.lessonId] = (counts[o.lessonId] || 0) + 1; });
console.log('\nRésumé des leçons :');
Object.keys(counts).map(Number).sort((a, b) => a - b)
  .forEach((id) => console.log(`  Leçon ${id} : ${counts[id]} organismes`));