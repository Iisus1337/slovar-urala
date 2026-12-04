'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useAccess } from '@/components/AccessProvider';
import { useAuth } from '@/components/AuthProvider';
import {
  buildQuizQuestions,
  subscribeQuiz,
  type QuizCard,
  type QuizDoc,
} from '@/lib/lessons';
import { recordQuizMistake } from '@/lib/learning';

/** Прохождение мини-теста: вопросы из карточек тренажёра, без входа. */
export default function QuizView() {
  const search = useSearchParams();
  const id = search.get('quiz')?.trim() ?? '';
  const { can } = useAccess();
  const { user } = useAuth();
  const recorded = useRef(new Set<string>());

  const [quiz, setQuiz] = useState<QuizDoc | null>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'missing' | 'error'>(
    id ? 'loading' : 'idle',
  );
  const [cards, setCards] = useState<QuizCard[]>([]);
  const [cardsState, setCardsState] = useState<'loading' | 'ready' | 'failed'>('loading');

  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch('/data/trainer.json')
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error('failed'))))
      .then((list: QuizCard[]) => {
        if (!alive) return;
        setCards(Array.isArray(list) ? list : []);
        setCardsState('ready');
      })
      .catch(() => {
        if (alive) setCardsState('failed');
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!id) {
      setQuiz(null);
      setStatus('idle');
      return;
    }
    setStatus('loading');
    return subscribeQuiz(
      id,
      (next) => {
        setQuiz(next);
        setStatus(next ? 'idle' : 'missing');
      },
      () => setStatus('error'),
    );
  }, [id]);

  const questions = useMemo(() => (quiz ? buildQuizQuestions(quiz, cards) : []), [quiz, cards]);

  // Новый тест начинаем с первого вопроса.
  useEffect(() => {
    setStep(0);
    setPicked(null);
    setScore(0);
    setFinished(false);
  }, [id]);

  const restart = () => {
    setStep(0);
    setPicked(null);
    setScore(0);
    setFinished(false);
  };

  if (!id) {
    return (
      <main className="quiz-page">
        <div className="container">
          <nav className="crumbs" aria-label="Хлебные крошки">
            <Link href="/">Главная</Link>
            <span className="crumbs__sep">/</span>
            <span>Мини-тест</span>
          </nav>
          <div className="quiz__result">
            <p className="eyebrow">Мини-тест</p>
            <h1>Ссылка на тест не указана</h1>
            <p className="quiz__lead">
              Тест открывается по ссылке преподавателя — вида /test/?quiz=… Пройти можно без
              входа и регистрации.
            </p>
            {can('create_quizzes') ? (
              <div className="quiz__actions">
                <Link className="btn btn--accent" href="/test/redaktor/?new=1">
                  Собрать мини-тест
                </Link>
              </div>
            ) : null}
          </div>
        </div>
      </main>
    );
  }

  if (status === 'loading') {
    return (
      <main className="quiz-page">
        <div className="container">
          <p className="cabinet__loading">Загружаем тест…</p>
        </div>
      </main>
    );
  }

  if (status !== 'idle' || !quiz) {
    return (
      <main className="quiz-page">
        <div className="container">
          <div className="quiz__result">
            <p className="eyebrow">Мини-тест</p>
            <h1>{status === 'missing' ? 'Тест не найден' : 'Не удалось открыть тест'}</h1>
            <p className="quiz__lead">
              {status === 'missing'
                ? 'Ссылка устарела или тест удалили. Попросите у преподавателя новую ссылку.'
                : 'Нет связи с базой данных. Проверьте интернет и обновите страницу.'}
            </p>
            <div className="quiz__actions">
              <button
                type="button"
                className="trainer__btn trainer__btn--known"
                onClick={() => window.location.reload()}
              >
                Обновить
              </button>
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (cardsState === 'loading') {
    return (
      <main className="quiz-page">
        <div className="container">
          <p className="cabinet__loading">Готовим вопросы…</p>
        </div>
      </main>
    );
  }

  if (cardsState === 'failed' || questions.length === 0) {
    return (
      <main className="quiz-page">
        <div className="container">
          <div className="quiz__result">
            <p className="eyebrow">Мини-тест</p>
            <h1>{cardsState === 'failed' ? 'Не удалось загрузить вопросы' : 'В тесте мало слов'}</h1>
            <p className="quiz__lead">
              {cardsState === 'failed'
                ? 'Словарь тренажёра не загрузился. Проверьте интернет и обновите страницу.'
                : 'Для вопросов нужны слова с началом статьи. Попросите преподавателя дополнить тест.'}
            </p>
            <div className="quiz__actions">
              <Link className="trainer__btn" href="/trenazher/">
                Мой словарь
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const question = questions[Math.min(step, questions.length - 1)];

  if (finished) {
    const percent = Math.round((score / questions.length) * 100);
    return (
      <main className="quiz-page">
        <div className="container">
          <nav className="crumbs" aria-label="Хлебные крошки">
            <Link href="/">Главная</Link>
            <span className="crumbs__sep">/</span>
            <span>Мини-тест</span>
          </nav>
          <div className="quiz__result">
            <p className="eyebrow">Результат</p>
            <h1>
              {score} из {questions.length}
            </h1>
            <p className="quiz__lead">
              {percent >= 80
                ? 'Отличный результат: начала статей помнятся уверенно.'
                : percent >= 50
                  ? 'Неплохо. Вернитесь к словам в тренажёре — и попробуйте снова.'
                  : 'Стоит повторить слова: откройте карточки в тренажёре и вернитесь к тесту.'}
            </p>
            <div className="quiz__actions">
              <button type="button" className="trainer__btn trainer__btn--known" onClick={restart}>
                Пройти заново
              </button>
              <Link className="trainer__btn" href="/trenazher/">
                Мой словарь
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const correctIndex = question.options.findIndex((option) => option.correct);

  const pick = (option: number) => {
    if (picked !== null) return;
    setPicked(option);
    if (question.options[option]?.correct) {
      setScore((value) => value + 1);
      return;
    }
    // Неверный ответ вошедшего ученика попадает в его ошибки в тренажёре.
    if (user && !recorded.current.has(question.slug)) {
      recorded.current.add(question.slug);
      void recordQuizMistake(user.uid, question.slug, question.title).catch(() => {});
    }
  };

  const next = () => {
    if (picked === null) return;
    if (step >= questions.length - 1) {
      setFinished(true);
      return;
    }
    setStep((value) => value + 1);
    setPicked(null);
  };

  return (
    <main className="quiz-page">
      <div className="container">
        <nav className="crumbs" aria-label="Хлебные крошки">
          <Link href="/">Главная</Link>
          <span className="crumbs__sep">/</span>
          <span>Мини-тест</span>
        </nav>

        <header className="quiz__head">
          <p className="eyebrow">Мини-тест по словарю</p>
          <h1>{quiz.title}</h1>
          {quiz.description ? <p className="quiz__lead">{quiz.description}</p> : null}
          <p className="quiz__progress">
            Вопрос {step + 1} из {questions.length} · верно {score}
          </p>
        </header>

        <div className="quiz__stage">
          <p className="quiz__prompt">{question.prompt}</p>
          <div className="quiz__options">
            {question.options.map((option, index) => {
              const state =
                picked === null
                  ? ''
                  : option.correct
                    ? ' is-correct'
                    : picked === index
                      ? ' is-wrong'
                      : '';
              return (
                <button
                  key={option.text}
                  type="button"
                  className={`quiz__option${state}`}
                  onClick={() => pick(index)}
                  disabled={picked !== null}
                >
                  <span className="quiz__mark" aria-hidden>
                    {String.fromCharCode(1040 + index)}
                  </span>
                  {option.text}
                </button>
              );
            })}
          </div>

          {picked === null ? (
            <p className="quiz__hint">Выберите один вариант — правильное начало статьи среди них одно.</p>
          ) : (
            <div className="quiz__after">
              <p className="quiz__feedback">
                {picked === correctIndex
                  ? 'Верно — это начало статьи об этом слове.'
                  : `Не то: правильное начало подсвечено зелёным.${
                      user ? ' Слово добавлено в ошибки тренажёра.' : ''
                    }`}
              </p>
              <button type="button" className="trainer__btn trainer__btn--known" onClick={next}>
                {step + 1 >= questions.length ? 'Показать результат' : 'Дальше'}
              </button>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
