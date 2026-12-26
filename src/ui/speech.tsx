import { useEffect, useState } from 'react';
import { SpeakerIcon } from './icons';

/** Lecture à voix haute avec la voix française du navigateur, pour les plus jeunes lecteurs. */
function synth(): SpeechSynthesis | null {
  try {
    return typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;
  } catch {
    return null;
  }
}

function frenchVoice(s: SpeechSynthesis): SpeechSynthesisVoice | undefined {
  const voices = s.getVoices();
  return voices.find((v) => v.lang === 'fr-FR') ?? voices.find((v) => v.lang.startsWith('fr'));
}

export const canSpeak = () => synth() !== null;

export function stopSpeaking() {
  synth()?.cancel();
}

export function speak(text: string, onEnd?: () => void) {
  const s = synth();
  if (!s) return;
  s.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/[«»]/g, ''));
  u.lang = 'fr-FR';
  u.rate = 0.95;
  const v = frenchVoice(s);
  if (v) u.voice = v;
  u.onend = () => onEnd?.();
  u.onerror = () => onEnd?.();
  s.speak(u);
}

export function Listen({ text, label = 'Écouter' }: { text: string; label?: string }) {
  const [on, setOn] = useState(false);
  useEffect(() => () => { if (on) stopSpeaking(); }, [on]);
  if (!canSpeak()) return null;
  const toggle = () => {
    if (on) { stopSpeaking(); setOn(false); return; }
    setOn(true);
    speak(text, () => setOn(false));
  };
  return (
    <button type="button" className={`listen ${on ? 'on' : ''}`} onClick={toggle} aria-pressed={on}>
      <SpeakerIcon />{on ? 'Stop' : label}
    </button>
  );
}
