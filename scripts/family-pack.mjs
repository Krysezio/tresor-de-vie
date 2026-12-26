/**
 * Chiffre les personnages de la famille (prénoms, rôles, images) dans src/family-pack.ts.
 * Les sources (images et famille/personnages.json) restent dans famille/, hors du dépôt public.
 * Usage : FAMILY_CODE="ton-code" node scripts/family-pack.mjs
 * Chiffrement : PBKDF2-SHA256 (250 000 tours) puis AES-GCM 256 bits, sur le JSON compressé.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { webcrypto as crypto } from 'node:crypto';

const code = process.env.FAMILY_CODE;
if (!code) { console.error('FAMILY_CODE manquant'); process.exit(1); }
export const normalize = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

// Liste privée : [[identifiant, prénom, rôle], …], avec les images identifiant.png et identifiant-tete.png à côté
const PEOPLE = JSON.parse(readFileSync('famille/personnages.json', 'utf8'));
const uri = (f) => `data:image/png;base64,${readFileSync(f).toString('base64')}`;
const list = PEOPLE.map(([id, name, role]) => ({ id, name, role, body: uri(`famille/${id}.png`), head: uri(`famille/${id}-tete.png`) }));

const salt = crypto.getRandomValues(new Uint8Array(16));
const iv = crypto.getRandomValues(new Uint8Array(12));
const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(normalize(code)), 'PBKDF2', false, ['deriveKey']);
const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 250000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
const data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, gzipSync(JSON.stringify(list))));
const b64 = (u) => Buffer.from(u).toString('base64');
writeFileSync('src/family-pack.ts', `// Généré par scripts/family-pack.mjs : personnages de la famille, chiffrés. Ne pas modifier.
export const FAMILY_PACK = { salt: '${b64(salt)}', iv: '${b64(iv)}', data: '${b64(data)}' };
`);
console.log(`Paquet famille chiffré : ${Math.round(data.length / 1024)} Ko`);
