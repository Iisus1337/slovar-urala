'use client';

import { useRef, useState } from 'react';
import { normalizeAudioUrl } from '@/lib/articles';
import AudioPlayer from './AudioPlayer';

const CLOUD_NAME = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
const UPLOAD_PRESET = process.env.NEXT_PUBLIC_CLOUDINARY_PRESET;

/** Загрузка озвучки настроена, если указаны облако и пресет Cloudinary. */
export const audioUploadConfigured = Boolean(CLOUD_NAME && UPLOAD_PRESET);

const MAX_BYTES = 20 * 1024 * 1024;

async function uploadToCloudinary(file: File): Promise<string> {
  if (!CLOUD_NAME || !UPLOAD_PRESET) throw new Error('UPLOAD_NOT_CONFIGURED');
  const form = new FormData();
  form.append('file', file);
  form.append('upload_preset', UPLOAD_PRESET);
  const response = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/auto/upload`, {
    method: 'POST',
    body: form,
  });
  if (!response.ok) throw new Error('UPLOAD_FAILED');
  const data = (await response.json()) as { secure_url?: string };
  if (!data.secure_url) throw new Error('UPLOAD_FAILED');
  return data.secure_url;
}

type Props = {
  src: string;
  onChange: (value: string) => void;
};

/** Озвучка статьи: перетащить файл, выбрать его или вставить ссылку из облака. */
export default function AudioField({ src, onChange }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('audio/') && !/\.(m4a|mp3|ogg|oga|wav|aac|flac|opus)$/i.test(file.name)) {
      setError('Нужен аудиофайл: M4A, MP3, OGG или WAV.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('Файл больше 20 МБ — сожмите запись или вставьте ссылку на облако.');
      return;
    }
    if (!audioUploadConfigured) {
      setError('Загрузка файлов не настроена: вставьте ссылку на запись ниже.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      onChange(await uploadToCloudinary(file));
    } catch {
      setError('Не удалось загрузить запись. Попробуйте ещё раз или вставьте ссылку.');
    } finally {
      setBusy(false);
    }
  };

  const preview = normalizeAudioUrl(src);
  const playable = /^(https?:\/\/|\/)/.test(preview);

  return (
    <div className="audio-field">
      <div
        className={`dropzone dropzone--compact${dragging ? ' is-dragging' : ''}`}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          void handleFile(event.dataTransfer.files[0]);
        }}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') inputRef.current?.click();
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept="audio/*,.m4a,.mp3,.ogg,.wav"
          className="visually-hidden"
          onChange={(event) => void handleFile(event.target.files?.[0])}
        />
        <span className="dropzone__hint">
          {busy ? 'Загружаем озвучку…' : 'Перетащите аудиофайл сюда или нажмите, чтобы выбрать (M4A, MP3 до 20 МБ)'}
        </span>
      </div>

      <label className="field">
        <span>Ссылка на озвучку</span>
        <input
          type="text"
          value={src}
          placeholder="https://… — Dropbox или другое облако"
          onChange={(event) => onChange(event.target.value)}
        />
      </label>

      <p className="field__hint">
        Dropbox: «Поделиться» → «Копировать ссылку» — файл с параметром dl=0 заменим на рабочий dl=1 сами. С Google
        Диска аудио напрямую не играет, лучше файл или Dropbox.
      </p>

      {playable ? <AudioPlayer src={preview} /> : null}

      {src ? (
        <button type="button" className="photo-field__clear" onClick={() => onChange('')}>
          Убрать озвучку
        </button>
      ) : null}

      {error ? <p className="form-note form-note--error">{error}</p> : null}
    </div>
  );
}
