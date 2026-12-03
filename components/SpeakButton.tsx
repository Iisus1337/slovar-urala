'use client';

import { useEffect, useState } from 'react';

const SpeakerIcon = () => (
  <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden>
    <path
      d="M2.8 6.1h2.3L8.5 3.2v9.6L5.1 9.9H2.8z"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinejoin="round"
    />
    <path
      d="M10.6 5.9a3 3 0 0 1 0 4.2M12.3 4.3a5.2 5.2 0 0 1 0 7.4"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinecap="round"
    />
  </svg>
);

/**
 * Прослушивание слова через Web Speech API (русский голос браузера).
 * Существующая озвучка статьи остаётся отдельным плеером и не затрагивается.
 */
export default function SpeakButton({ text, compact = false }: { text: string; compact?: boolean }) {
  const [supported, setSupported] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    setSupported(
      typeof window !== 'undefined' &&
        'speechSynthesis' in window &&
        'SpeechSynthesisUtterance' in window,
    );
    return () => {
      try {
        window.speechSynthesis.cancel();
      } catch {
        /* браузер без озвучки */
      }
    };
  }, []);

  if (!supported) return null;

  const speak = () => {
    const synth = window.speechSynthesis;
    const plain = text
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(plain);
    utterance.lang = 'ru-RU';
    utterance.rate = 0.9;
    const voice = synth.getVoices().find((item) => item.lang.toLowerCase().startsWith('ru'));
    if (voice) utterance.voice = voice;
    const timer = window.setTimeout(() => setSpeaking(false), 5000);
    utterance.onend = () => {
      window.clearTimeout(timer);
      setSpeaking(false);
    };
    utterance.onerror = () => {
      window.clearTimeout(timer);
      setSpeaking(false);
    };
    setSpeaking(true);
    synth.speak(utterance);
  };

  return (
    <div className={compact ? 'speak-btn-wrap speak-btn-wrap--compact' : 'entry__actions'}>
      <button
        type="button"
        className={`fav-btn speak-btn${speaking ? ' is-speaking' : ''}`}
        onClick={speak}
        aria-label={speaking ? 'Идёт озвучка слова' : `Прослушать слово: ${text}`}
        aria-pressed={speaking}
      >
        <span className="speak-btn__icon">
          <SpeakerIcon />
        </span>
        {speaking ? 'Слушаем…' : compact ? 'Слушать' : 'Прослушать слово'}
      </button>
    </div>
  );
}
