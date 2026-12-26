import type { PotId } from '../engine';

/** Petites illustrations des pots, dessinées avec les couleurs du thème. */
export function PotIcon({ id }: { id: PotId }) {
  const ink = 'var(--ink)';
  const gold = 'var(--gold)';
  const gain = 'var(--gain)';
  const soft = 'var(--paper-2)';
  switch (id) {
    case 'livret':
      return (
        <svg className="pot-icon" viewBox="0 0 48 48" aria-hidden="true">
          <ellipse cx="24" cy="28" rx="16" ry="12" fill={gold} />
          <circle cx="36" cy="26" r="4" fill={soft} stroke={ink} strokeWidth="1.5" />
          <rect x="20" y="15" width="8" height="2.5" rx="1.2" fill={ink} />
          <circle cx="16" cy="25" r="1.6" fill={ink} />
          <rect x="13" y="37" width="4" height="6" rx="1.5" fill={gold} />
          <rect x="29" y="37" width="4" height="6" rx="1.5" fill={gold} />
        </svg>
      );
    case 'oblig':
      return (
        <svg className="pot-icon" viewBox="0 0 48 48" aria-hidden="true">
          <rect x="8" y="12" width="32" height="24" rx="4" fill={soft} stroke={ink} strokeWidth="1.5" />
          <path d="M14 20h20M14 26h14" stroke={ink} strokeWidth="2" strokeLinecap="round" />
          <circle cx="34" cy="31" r="5" fill={gold} />
        </svg>
      );
    case 'actions':
      return (
        <svg className="pot-icon" viewBox="0 0 48 48" aria-hidden="true">
          <rect x="22" y="26" width="4" height="16" rx="2" fill={ink} />
          <circle cx="24" cy="20" r="13" fill={gain} />
          <circle cx="18" cy="17" r="2.6" fill={gold} />
          <circle cx="29" cy="22" r="2.6" fill={gold} />
          <circle cx="24" cy="12" r="2.6" fill={gold} />
        </svg>
      );
    case 'immo':
      return (
        <svg className="pot-icon" viewBox="0 0 48 48" aria-hidden="true">
          <path d="M8 22L24 9l16 13" fill="none" stroke={ink} strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="12" y="21" width="24" height="19" rx="2" fill={soft} stroke={ink} strokeWidth="1.5" />
          <rect x="21" y="29" width="6" height="11" fill={gold} />
          <rect x="15" y="25" width="5" height="5" fill={gain} />
        </svg>
      );
    case 'immoCourt':
      return (
        <svg className="pot-icon" viewBox="0 0 48 48" aria-hidden="true">
          <circle cx="37" cy="11" r="5" fill={gold} />
          <path d="M6 24L20 12l14 12" fill="none" stroke={ink} strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="10" y="23" width="20" height="17" rx="2" fill={soft} stroke={ink} strokeWidth="1.5" />
          <rect x="31" y="28" width="11" height="12" rx="2" fill={gain} />
          <path d="M34 28v-3h5v3" fill="none" stroke={ink} strokeWidth="1.5" />
          <rect x="17" y="30" width="6" height="10" fill={gold} />
        </svg>
      );
    case 'immoCom':
      return (
        <svg className="pot-icon" viewBox="0 0 48 48" aria-hidden="true">
          <rect x="8" y="18" width="32" height="22" rx="2" fill={soft} stroke={ink} strokeWidth="1.5" />
          <path d="M6 18h36l-3-8H9z" fill={gold} stroke={ink} strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M12 18v3M18 18v3M24 18v3M30 18v3M36 18v3" stroke={ink} strokeWidth="1.5" />
          <rect x="12" y="25" width="14" height="10" fill={gain} />
          <rect x="29" y="25" width="7" height="15" fill="none" stroke={ink} strokeWidth="1.5" />
        </svg>
      );
    case 'pe':
      return (
        <svg className="pot-icon" viewBox="0 0 48 48" aria-hidden="true">
          <rect x="9" y="20" width="30" height="20" rx="2" fill={soft} stroke={ink} strokeWidth="1.5" />
          <path d="M7 20l4-9h26l4 9z" fill={gold} stroke={ink} strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="14" y="27" width="9" height="13" fill={gain} />
          <rect x="27" y="26" width="8" height="6" fill="none" stroke={ink} strokeWidth="1.5" />
        </svg>
      );
    case 'spec':
      return (
        <svg className="pot-icon" viewBox="0 0 48 48" aria-hidden="true">
          <path d="M24 6l4.5 11 11.5.8-8.8 7.5 2.8 11.2L24 30.4l-10 6.1 2.8-11.2L8 17.8l11.5-.8z" fill={gold} stroke={ink} strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      );
  }
}

export function SpeakerIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
      <path d="M16 8.5a4.5 4.5 0 0 1 0 7M18.5 6a8 8 0 0 1 0 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
