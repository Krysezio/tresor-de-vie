/**
 * Personnages neutres, dessinés en SVG : ils sont dans l'appli publique.
 * Les personnages de la famille sont dans un paquet chiffré (voir family.ts).
 */
type Hair = 'short' | 'long' | 'bun' | 'curly' | 'ponytail' | 'spiky' | 'bob';
interface Look { skin: string; hair: string; hairStyle: Hair; top: string; bottom: string; shoes: string; accent: string }

const toUri = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

function hairBack(l: Look, cx: number, cy: number, r: number): string {
  switch (l.hairStyle) {
    case 'long': return `<path d="M${cx - r * 1.05} ${cy} Q${cx - r * 1.2} ${cy + r * 1.9} ${cx - r * 0.7} ${cy + r * 2.0} L${cx + r * 0.7} ${cy + r * 2.0} Q${cx + r * 1.2} ${cy + r * 1.9} ${cx + r * 1.05} ${cy} Z" fill="${l.hair}"/>`;
    case 'ponytail': return `<path d="M${cx + r * 0.7} ${cy - r * 0.3} Q${cx + r * 1.8} ${cy + r * 0.4} ${cx + r * 1.2} ${cy + r * 1.9} Q${cx + r * 1.0} ${cy + r * 0.8} ${cx + r * 0.6} ${cy + r * 0.2} Z" fill="${l.hair}"/>`;
    case 'bob': return `<path d="M${cx - r * 1.08} ${cy - r * 0.1} Q${cx - r * 1.15} ${cy + r * 1.15} ${cx - r * 0.6} ${cy + r * 1.1} L${cx + r * 0.6} ${cy + r * 1.1} Q${cx + r * 1.15} ${cy + r * 1.15} ${cx + r * 1.08} ${cy - r * 0.1} Z" fill="${l.hair}"/>`;
    case 'bun': return `<circle cx="${cx}" cy="${cy - r * 1.15}" r="${r * 0.45}" fill="${l.hair}"/>`;
    default: return '';
  }
}

function hairFront(l: Look, cx: number, cy: number, r: number): string {
  switch (l.hairStyle) {
    case 'curly': return Array.from({ length: 9 }, (_, i) => {
      const a = Math.PI * (0.95 + (i / 8) * 1.1);
      return `<circle cx="${cx + Math.cos(a) * r * 0.92}" cy="${cy + Math.sin(a) * r * 0.92}" r="${r * 0.34}" fill="${l.hair}"/>`;
    }).join('');
    case 'spiky': return `<path d="M${cx - r} ${cy - r * 0.1} L${cx - r * 0.8} ${cy - r * 1.25} L${cx - r * 0.4} ${cy - r * 0.85} L${cx - r * 0.1} ${cy - r * 1.4} L${cx + r * 0.2} ${cy - r * 0.9} L${cx + r * 0.6} ${cy - r * 1.3} L${cx + r * 0.7} ${cy - r * 0.75} L${cx + r} ${cy - r * 0.1} Q${cx} ${cy - r * 0.6} ${cx - r} ${cy - r * 0.1} Z" fill="${l.hair}"/>`;
    default: return `<path d="M${cx - r * 1.02} ${cy + r * 0.05} Q${cx - r * 1.05} ${cy - r * 1.15} ${cx} ${cy - r * 1.08} Q${cx + r * 1.05} ${cy - r * 1.15} ${cx + r * 1.02} ${cy + r * 0.05} Q${cx + r * 0.6} ${cy - r * 0.5} ${cx - r * 0.1} ${cy - r * 0.45} Q${cx - r * 0.7} ${cy - r * 0.4} ${cx - r * 1.02} ${cy + r * 0.05} Z" fill="${l.hair}"/>`;
  }
}

function face(l: Look, cx: number, cy: number, r: number, back = true): string {
  return `${back ? hairBack(l, cx, cy, r) : ''}
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="${l.skin}"/>
  <circle cx="${cx - r * 0.36}" cy="${cy + r * 0.05}" r="${r * 0.1}" fill="#2b2118"/>
  <circle cx="${cx + r * 0.36}" cy="${cy + r * 0.05}" r="${r * 0.1}" fill="#2b2118"/>
  <circle cx="${cx - r * 0.55}" cy="${cy + r * 0.35}" r="${r * 0.14}" fill="#e9967a" opacity=".45"/>
  <circle cx="${cx + r * 0.55}" cy="${cy + r * 0.35}" r="${r * 0.14}" fill="#e9967a" opacity=".45"/>
  <path d="M${cx - r * 0.3} ${cy + r * 0.4} Q${cx} ${cy + r * 0.68} ${cx + r * 0.3} ${cy + r * 0.4}" stroke="#2b2118" stroke-width="${r * 0.08}" fill="none" stroke-linecap="round"/>
  ${hairFront(l, cx, cy, r)}`;
}

function body(l: Look): string {
  const w = 170, h = 500, cx = 85;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
  <ellipse cx="${cx}" cy="490" rx="58" ry="8" fill="#000" opacity=".12"/>
  ${hairBack(l, cx, 62, 40)}
  <rect x="${cx - 30}" y="250" width="27" height="215" rx="12" fill="${l.bottom}"/>
  <rect x="${cx + 3}" y="250" width="27" height="215" rx="12" fill="${l.bottom}"/>
  <path d="M${cx - 36} 470 h36 v14 h-44 q-4 -14 8 -14z" fill="${l.shoes}"/>
  <path d="M${cx} 470 h36 q12 0 8 14 h-44z" fill="${l.shoes}"/>
  <rect x="${cx - 62}" y="128" width="22" height="120" rx="11" fill="${l.top}" transform="rotate(8 ${cx - 51} 128)"/>
  <rect x="${cx + 40}" y="128" width="22" height="120" rx="11" fill="${l.top}" transform="rotate(-8 ${cx + 51} 128)"/>
  <circle cx="${cx - 60}" cy="252" r="11" fill="${l.skin}"/>
  <circle cx="${cx + 60}" cy="252" r="11" fill="${l.skin}"/>
  <path d="M${cx - 44} 140 Q${cx - 44} 118 ${cx - 20} 116 L${cx + 20} 116 Q${cx + 44} 118 ${cx + 44} 140 L${cx + 38} 262 L${cx - 38} 262 Z" fill="${l.top}"/>
  <path d="M${cx - 14} 116 L${cx} 136 L${cx + 14} 116 Z" fill="${l.skin}"/>
  <rect x="${cx - 38}" y="250" width="76" height="14" rx="4" fill="${l.accent}"/>
  <rect x="${cx - 9}" y="96" width="18" height="24" fill="${l.skin}"/>
  ${face(l, cx, 62, 40, false)}
</svg>`;
}

function head(l: Look): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128">
  <circle cx="64" cy="64" r="64" fill="${l.accent}" opacity=".25"/>
  <path d="M24 128 Q24 96 64 96 Q104 96 104 128 Z" fill="${l.top}"/>
  ${face(l, 64, 58, 34)}
</svg>`;
}

const LOOKS: { id: string; name: string; role: string; look: Look }[] = [
  { id: 'alex', name: 'Alex', role: 'Le stratège', look: { skin: '#f1c7a5', hair: '#3b2a20', hairStyle: 'short', top: '#2f5d8a', bottom: '#2d3142', shoes: '#4a3426', accent: '#e0a526' } },
  { id: 'jade', name: 'Jade', role: 'La prudente', look: { skin: '#e8b48f', hair: '#1f1a17', hairStyle: 'long', top: '#3f8f6b', bottom: '#33415c', shoes: '#2b2b2b', accent: '#f2c14e' } },
  { id: 'malo', name: 'Malo', role: "L'audacieux", look: { skin: '#f5d0b5', hair: '#c46a2b', hairStyle: 'spiky', top: '#d1495b', bottom: '#3d405b', shoes: '#222', accent: '#edae49' } },
  { id: 'ines', name: 'Inès', role: 'La curieuse', look: { skin: '#c68e6a', hair: '#2a1b12', hairStyle: 'curly', top: '#8e5ab5', bottom: '#2f3e46', shoes: '#5a3e2b', accent: '#66c2a5' } },
  { id: 'noe', name: 'Noé', role: 'Le rêveur', look: { skin: '#8d5a3b', hair: '#161210', hairStyle: 'short', top: '#e07a2f', bottom: '#264653', shoes: '#1d1d1d', accent: '#2a9d8f' } },
  { id: 'lina', name: 'Lina', role: 'La fonceuse', look: { skin: '#f0c19b', hair: '#d9a441', hairStyle: 'ponytail', top: '#1d7874', bottom: '#4a4e69', shoes: '#9a3b3b', accent: '#ee964b' } },
  { id: 'sacha', name: 'Sacha', role: 'Le malin', look: { skin: '#dba27c', hair: '#5b3a29', hairStyle: 'bob', top: '#f4a259', bottom: '#355070', shoes: '#3a2e27', accent: '#5b8e7d' } },
];

export const GENERIC = LOOKS.map(({ id, name, role, look }) => ({ id, name, role, body: toUri(body(look)), head: toUri(head(look)) }));
