'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { describeDataError } from '@/lib/userdata';
import { markRead, saveNote, submitReport, subscribeNotes, touchStreak } from '@/lib/learning';

type Props = { slug: string; title: string };

/**
 * Учебные инструменты под статьёй: личная заметка и сообщение об опечатке.
 * Доступны только вошедшим; гостю блок не показываем.
 */
export default function ArticleExtras({ slug, title }: Props) {
  const { user, ready, configured } = useAuth();
  const [note, setNote] = useState('');
  const [savedNote, setSavedNote] = useState('');
  const [noteState, setNoteState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [noteError, setNoteError] = useState('');
  const [reportOpen, setReportOpen] = useState(false);
  const [report, setReport] = useState('');
  const [reportState, setReportState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [reportError, setReportError] = useState('');

  useEffect(() => {
    if (!user) return;
    try {
      const key = `slovar-urala:read:${slug}`;
      if (!window.sessionStorage.getItem(key)) {
        window.sessionStorage.setItem(key, '1');
        void markRead(user.uid, slug).catch(() => {});
        void touchStreak(user.uid).catch(() => {});
      }
    } catch {
      /* приватный режим — просто не отмечаем */
    }
  }, [user, slug]);

  useEffect(() => {
    if (!user) {
      setNote('');
      setSavedNote('');
      return;
    }
    return subscribeNotes(
      user.uid,
      slug,
      (value) => {
        const text = value?.text ?? '';
        setNote(text);
        setSavedNote(text);
      },
      () => {},
    );
  }, [user, slug]);

  if (!configured || !ready || !user) return null;

  const onSaveNote = async () => {
    setNoteState('saving');
    setNoteError('');
    try {
      await saveNote(user.uid, slug, note);
      setSavedNote(note.trim());
      setNoteState('saved');
    } catch (caught) {
      setNoteState('error');
      setNoteError(describeDataError(caught, 'Не удалось сохранить заметку.'));
    }
  };

  const onReport = async () => {
    if (!report.trim()) {
      setReportError('Опишите, что нужно исправить.');
      return;
    }
    setReportState('sending');
    setReportError('');
    try {
      await submitReport({
        uid: user.uid,
        email: user.email ?? '',
        slug,
        title,
        text: report,
      });
      setReportState('sent');
      setReport('');
      setReportOpen(false);
    } catch (caught) {
      setReportState('error');
      setReportError(describeDataError(caught, 'Не удалось отправить сообщение.'));
    }
  };

  return (
    <div className="study">
      <section className="study__card">
        <p className="eyebrow">Личные заметки</p>
        <h2 className="study__title">Заметка к статье</h2>
        <textarea
          className="study__area"
          value={note}
          rows={4}
          maxLength={2000}
          placeholder="Что запомнить об этом слове: значение, пример, свои ассоциации…"
          onChange={(event) => {
            setNote(event.target.value);
            setNoteState('idle');
          }}
        />
        <div className="study__row">
          <button
            type="button"
            className="btn btn--accent"
            onClick={onSaveNote}
            disabled={noteState === 'saving'}
          >
            {noteState === 'saving' ? 'Сохраняем…' : 'Сохранить заметку'}
          </button>
          {noteState === 'saved' ? <span className="form-note form-note--ok">Сохранено</span> : null}
          {noteState === 'error' ? (
            <span className="form-note form-note--error">{noteError}</span>
          ) : null}
          {note.trim() && note.trim() === savedNote ? (
            <span className="study__hint">Заметку видите только вы.</span>
          ) : null}
        </div>
      </section>

      <section className="study__card">
        <p className="eyebrow">Обратная связь</p>
        <div className="study__row">
          <button
            type="button"
            className="btn btn--outline"
            onClick={() => setReportOpen((value) => !value)}
            aria-expanded={reportOpen}
          >
            Сообщить об опечатке
          </button>
          {reportState === 'sent' ? (
            <span className="form-note form-note--ok">Спасибо! Сообщение ушло редакции.</span>
          ) : null}
        </div>
        {reportOpen ? (
          <>
            <textarea
              className="study__area"
              value={report}
              rows={3}
              maxLength={2000}
              placeholder="Например: в определении пропущена запятая…"
              onChange={(event) => {
                setReport(event.target.value);
                setReportState('idle');
              }}
            />
            <div className="study__row">
              <button
                type="button"
                className="btn btn--accent"
                onClick={onReport}
                disabled={reportState === 'sending'}
              >
                {reportState === 'sending' ? 'Отправляем…' : 'Отправить'}
              </button>
              {reportError ? <span className="form-note form-note--error">{reportError}</span> : null}
            </div>
          </>
        ) : null}
      </section>
    </div>
  );
}
