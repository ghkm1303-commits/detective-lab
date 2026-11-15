// Fusionne tous les fichiers de src/data/structure-parts/*.json en src/data/structures.json
// et vérifie chaque SMILES avec OpenChemLib.   Utilisation :  node scripts/merge-structures.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import OCL from 'openchemlib';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const partsDir = path.join(root, 'src', 'data', 'structure-parts');
const outFile = path.join(root, 'src', 'data', 'structures.json');

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));

const scaffoldsFile = path.join(partsDir, '_scaffolds.json');
const scaffolds = fs.existsSync(scaffoldsFile) ? readJson(scaffoldsFile) : {};

const partFiles = fs
  .readdirSync(partsDir)
  .filter((f) => f.endsWith('.json') && !f.startsWith('_'))
  .sort();

const isValid = (smiles) => {
  try {
    OCL.Molecule.fromSmiles(smiles).toSVG(100, 100, 'check');
    return true;
  } catch (e) {
    return false;
  }
};

const merged = {};
const warnings = [];

for (const file of partFiles) {
  const part = readJson(path.join(partsDir, file));
  for (const [id, entry] of Object.entries(part)) {
    const out = { ...entry };
    if (out.scaffold) {
      const sc = scaffolds[out.scaffold];
      if (sc) {
        out.scaffoldSmiles = sc.smiles;
        out.scaffoldName = { fr: sc.fr, en: sc.en };
      } else {
        warnings.push(`${id}: squelette « ${out.scaffold} » introuvable dans _scaffolds.json`);
      }
      delete out.scaffold;
    }
    if (out.smiles && !isValid(out.smiles)) warnings.push(`${id}: SMILES invalide (${file})`);
    if (out.scaffoldSmiles && !isValid(out.scaffoldSmiles)) warnings.push(`${id}: SMILES du squelette invalide (${file})`);
    merged[id] = out; // un fichier trié plus tard remplace le précédent
  }
}

fs.writeFileSync(outFile, JSON.stringify(merged, null, 2) + '\n');
console.log(`${Object.keys(merged).length} molécules écrites dans ${path.relative(root, outFile)} (${partFiles.length} fichiers fusionnés)`);
if (warnings.length) {
  console.log('\nÀ vérifier :');
  warnings.forEach((w) => console.log(' - ' + w));
} else {
  console.log('Aucun problème détecté.');
}