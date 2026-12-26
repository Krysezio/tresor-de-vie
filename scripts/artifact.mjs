// Transforme dist/index.html en page publiable comme artifact (sans <html>/<head>/<body>).
import { readFileSync, writeFileSync } from 'node:fs';
const html = readFileSync('dist/index.html', 'utf8');
const head = html.match(/<head>([\s\S]*?)<\/head>/)[1];
const body = html.match(/<body>([\s\S]*?)<\/body>/)[1];
const keep = head.replace(/<meta charset[^>]*>/, '').replace(/<meta name="viewport"[^>]*>/, '');
const title = keep.match(/<title>[\s\S]*?<\/title>/)[0];
const meta = keep.match(/<meta name="claude:viewport-fit-sides"[^>]*>/)[0];
const rest = keep.replace(title, '').replace(meta, '');
// Le caractère de remplacement U+FFFD (présent dans une bibliothèque) est refusé tel quel : on l'écrit en échappement JS
const out = `${title}\n${meta}\n${rest.trim()}\n${body.trim()}\n`.replace(/\uFFFD/g, '\\uFFFD');
writeFileSync('dist/tresor-de-vie.html', out);
console.log('dist/tresor-de-vie.html', (readFileSync('dist/tresor-de-vie.html').length / 1024).toFixed(0), 'Ko');
