import { FAMILY_PACK } from '../family-pack';
import { setFamily, type Character } from './characters';

const STORE = 'tdv-famille';
export const normalizeCode = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const bytes = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

/** Déchiffre le paquet famille. Renvoie false si le code est faux. */
export async function unlockFamily(code: string, remember = true): Promise<boolean> {
  try {
    const subtle = globalThis.crypto.subtle;
    const base = await subtle.importKey('raw', new TextEncoder().encode(normalizeCode(code)), 'PBKDF2', false, ['deriveKey']);
    const key = await subtle.deriveKey({ name: 'PBKDF2', salt: bytes(FAMILY_PACK.salt), iterations: 250000, hash: 'SHA-256' },
      base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    const plain = await subtle.decrypt({ name: 'AES-GCM', iv: bytes(FAMILY_PACK.iv) }, key, bytes(FAMILY_PACK.data));
    const json = await new Response(new Blob([plain]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
    setFamily(JSON.parse(json) as Character[]);
    if (remember) { try { localStorage.setItem(STORE, code); } catch { /* stockage indisponible */ } }
    return true;
  } catch {
    return false;
  }
}

/** Code famille retenu sur cet appareil. */
export function familyCode(): string | null {
  try { return localStorage.getItem(STORE); } catch { return null; }
}

/** Code porté par le lien familial : …/tresor-de-vie/#famille=CODE (jamais envoyé au serveur). */
function codeFromUrl(): string | null {
  const m = /[#&]famille=([^&]+)/.exec(location.hash);
  return m ? decodeURIComponent(m[1]) : null;
}

/** Au démarrage : lien familial, sinon code déjà retenu sur cet appareil. */
export function autoUnlockFamily() {
  const fromUrl = codeFromUrl();
  if (fromUrl) { void unlockFamily(fromUrl, true); return; }
  const code = familyCode();
  if (code) void unlockFamily(code, false);
}

export function forgetFamily() {
  try { localStorage.removeItem(STORE); } catch { /* stockage indisponible */ }
  setFamily([]);
}
