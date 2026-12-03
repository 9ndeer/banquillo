// Junta src/ en public/index.html (la app es un único fichero HTML, igual que el artefacto original).
import { readFileSync, writeFileSync } from 'node:fs';
const r = f => readFileSync(new URL('../src/' + f, import.meta.url), 'utf8');
const html = r('shell.html')
  .replace('/*LOGIC*/', () => r('head.js') + r('logic.js'))
  .replace('/*UI*/', () => r('ui.js') + r('actions.js') + r('board.js'));
writeFileSync(new URL('../public/index.html', import.meta.url), html);
console.log('public/index.html', html.length, 'bytes');
