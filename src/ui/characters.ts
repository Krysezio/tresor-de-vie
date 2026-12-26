import { GENERIC } from './generic';

/**
 * Personnages jouables. Les neutres sont toujours là ; ceux de la famille
 * arrivent quand le code famille
 * déverrouille leur paquet chiffré (voir family.ts).
 */
export interface Character {
  id: string;
  name: string;
  role: string;
  body: string;
  head: string;
  family?: boolean;
}

let family: Character[] = [];
const listeners = new Set<() => void>();

export const characters = (): Character[] => [...family, ...GENERIC];
export const familyUnlocked = () => family.length > 0;
export const characterById = (id?: string) => characters().find((c) => c.id === id);

export function setFamily(list: Character[]) {
  family = list.map((c) => ({ ...c, family: true }));
  listeners.forEach((f) => f());
}

export function onCharactersChange(f: () => void) {
  listeners.add(f);
  return () => { listeners.delete(f); };
}
