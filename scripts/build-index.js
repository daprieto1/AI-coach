#!/usr/bin/env node
/**
 * scripts/build-index.js
 *
 * Genera data/index.json listando todos los archivos JSON de Strava en data/.
 * Ejecutar desde la raíz del proyecto:
 *
 *   node scripts/build-index.js
 *
 * O agregar al package.json como script:
 *   "build-index": "node scripts/build-index.js"
 */

const fs   = require('fs');
const path = require('path');

const dataDir   = path.join(__dirname, '..', 'data');
const indexPath = path.join(dataDir, 'index.json');

const files = fs.readdirSync(dataDir)
  .filter(f => f.endsWith('.json') && f !== 'index.json')
  .sort();

const contestsDir = path.join(dataDir, 'contests');
let contests = [];
if (fs.existsSync(contestsDir)) {
  contests = fs.readdirSync(contestsDir)
    .filter(f => f.endsWith('.json'))
    .sort();
}

const index = { files, contests, generated_at: new Date().toISOString() };
fs.writeFileSync(indexPath, JSON.stringify(index, null, 2));

console.log(`✓ index.json generado con ${files.length} semana(s) y ${contests.length} competencia(s):`);
files.forEach(f => console.log('  -', f));
contests.forEach(f => console.log('  - contests/', f));
