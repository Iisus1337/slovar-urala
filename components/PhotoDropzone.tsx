'use client';

import { useRef, useState } from 'react';

const CLOUD_NAME = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
const UPLOAD_PRESET = process.env.NEXT_PUBLIC_CLOUDINARY_PRESET;

/** Загрузка фото настроена, если указаны облако и пресет Cloudinary. */
export const photoUploadConfigured = Boolean(CLOUD_NAME && UPLOAD_PRESET);

async function uploadToCloudinary(file: File): Promise<string> {
  if (!CLOUD_NAME || !UPLOAD_PRESET) throw new Error('UPLOAD_NOT_CONFIGURED');
  const form = new FormData();
  form.append('file', file);
  form.append('upload_preset', UPLOAD_PRESET);
  const response = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, {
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
  alt: string;
  onChange: (value: { src: string; alt: string }) => void;
};

/** Фото статьи: перетащить файл в область, выбрать его или вставить ссылку. */
export default function PhotoDropzone({ src, alt, onChange }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Нужен файл изображения: JPG, PNG или WebP.');
      return;
    }
    if (!photoUploadConfigured) {
      setError('Загрузка фото не настроена: укажите ссылку на изображение ниже.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      const url = await uploadToCloudinary(file);
      onChange({ src: url, alt });
    } catch {
      setError('Не удалось загрузить фото. Попробуйте ещё раз или вставьте ссылку.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="photo-field">
      <div
        className={`dropzone${dragging ? ' is-dragging' : ''}`}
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
          accept="image/*"
          className="visually-hidden"
          onChange={(event) => void handleFile(event.target.files?.[0])}
        />
        {src ? (
          <img className="dropzone__preview" src={src} alt={alt || 'Фото статьи'} />
        ) : (
          <span className="dropzone__hint">
            {busy ? 'Загружаем фото…' : 'Перетащите фото сюда или нажмите, чтобы выбрать файл'}
          </span>
        )}
      </div>

      <div className="photo-field__row">
        <label className="field">
          <span>Ссылка на фото</span>
          <input
            type="text"
            value={src}
            placeholder="/images/… или https://…"
            onChange={(event) => onChange({ src: event.target.value, alt })}
          />
        </label>
        <label className="field">
          <span>Подпись под фото</span>
          <input
            type="text"
            value={alt}
            placeholder="Что изображено"
            onChange={(event) => onChange({ src, alt: event.target.value })}
          />
        </label>
      </div>

      {src ? (
        <button type="button" className="photo-field__clear" onClick={() => onChange({ src: '', alt })}>
          Убрать фото
        </button>
      ) : null}

      {error ? <p className="form-note form-note--error">{error}</p> : null}
    </div>
  );
}
