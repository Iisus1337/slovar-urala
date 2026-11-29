'use client';

import { useEffect, useRef, useState } from 'react';

const fmt = (s: number) => {
  if (!Number.isFinite(s) || s <= 0) return '0:00';
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${String(sec).padStart(2, '0')}`;
};

export default function AudioPlayer({ src }: { src: string }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [current, setCurrent] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setPlaying(false);
    setReady(false);
    setCurrent(0);
    setDuration(0);
  }, [src]);

  const toggle = () => {
    const el = audioRef.current;
    if (!el) return;
    if (playing) {
      el.pause();
      el.currentTime = 0;
      setPlaying(false);
      setCurrent(0);
      return;
    }
    el.play()
      .then(() => setPlaying(true))
      .catch(() => setPlaying(false));
  };

  const progress = duration > 0 ? Math.min(100, (current / duration) * 100) : 0;

  return (
    <div className="audio">
      <button
        type="button"
        className="audio__btn"
        onClick={toggle}
        aria-label={playing ? 'Остановить озвучку' : 'Прослушать озвучку'}
        aria-pressed={playing}
      >
        {playing ? (
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
            <rect x="1.5" y="1.5" width="11" height="11" rx="2" fill="currentColor" />
          </svg>
        ) : (
          <svg width="14" height="15" viewBox="0 0 14 15" aria-hidden>
            <path d="M2 1.6a1 1 0 0 1 1.5-.87l9 5.4a1 1 0 0 1 0 1.74l-9 5.4A1 1 0 0 1 2 12.4z" fill="currentColor" />
          </svg>
        )}
      </button>

      <div className="audio__body">
        <p className="audio__title">{playing ? 'Идёт озвучка' : 'Озвучка статьи'}</p>
        <div
          className="audio__bar"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress)}
        >
          <span style={{ width: `${progress}%` }} />
        </div>
      </div>

      <span className="audio__time">
        {fmt(current)} / {ready || duration ? fmt(duration) : '—'}
      </span>

      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onLoadedMetadata={(e) => {
          setDuration(e.currentTarget.duration);
          setReady(true);
        }}
        onTimeUpdate={(e) => setCurrent(e.currentTarget.currentTime)}
        onEnded={() => {
          setPlaying(false);
          setCurrent(0);
        }}
        onPause={() => setPlaying(false)}
      />
    </div>
  );
}
