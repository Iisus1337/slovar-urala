import Link from 'next/link';
import Markdown from '@/components/Markdown';
import SlovoliRules from '@/components/SlovoliRules';
import { getEntries, getExercises, getSections, getSite } from '@/lib/content';

export default function HomePage() {
  const site = getSite();
  const sections = getSections();
  const allEntries = getEntries();
  const exercises = getExercises();

  const heroImage = site.hero.image || sections[0]?.image || '';

  const countFor = (section: string) => allEntries.filter((e) => e.section === section).length;
  const grammar = exercises.filter((e) => e.slug.startsWith('grammatica')).length;
  const lexis = exercises.filter((e) => e.slug.startsWith('leksika')).length;
  const lessons = exercises.filter(
    (e) => !e.slug.startsWith('grammatica') && !e.slug.startsWith('leksika'),
  ).length;

  return (
    <main>
      <section className="hero">
        {site.heroVideo ? (
          <video
            className="hero__video"
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            poster={heroImage || undefined}
            aria-hidden
          >
            <source src={site.heroVideo} type="video/mp4" />
          </video>
        ) : (
          <div
            className="hero__bg"
            style={heroImage ? { backgroundImage: `url(${heroImage})` } : undefined}
            aria-hidden
          />
        )}
        <div className="container hero__inner">
          <p className="eyebrow">{site.subtitle}</p>
          <h1>{site.hero.title || site.title}</h1>
          <p className="hero__lead">
            Справочник лексики, отражающей историю, культуру, географию, природу и промышленность
            Уральского региона — для изучающих русский язык и всех, кто интересуется Уралом.
          </p>
          <p className="hero__authors">
            <span className="hero__authors-label">Авторы</span>
            <span className="hero__authors-names">
              <span>А. А. Евтюгина</span>
              <span>М. А. Безрукова</span>
              <span>И. С. Жаугаштина</span>
              <span>Е. В. Кондюрина</span>
            </span>
          </p>
          <div className="hero__actions">
            <Link href="#sections" className="btn btn--solid">
              Разделы словаря
            </Link>
            <Link href="/poisk/" className="btn btn--ghost">
              Поиск по словарю
            </Link>
          </div>

          <div className="hero__meta">
            <span>
              <strong>{allEntries.length}</strong> словарных статей
            </span>
            <span>
              <strong>{sections.length}</strong> тематических разделов
            </span>
            <span>
              <strong>{exercises.length}</strong> интерактивных заданий
            </span>
          </div>
        </div>
        <svg className="hero__ridge" viewBox="0 0 1440 90" preserveAspectRatio="none" aria-hidden>
          <path
            d="M0 90V58l118-30 92 22 96-40 108 44 96-26 114 40 92-30 104 34 96-22 112 30 92-38 100 44 108-28v32z"
            fill="currentColor"
          />
        </svg>
      </section>

      <section className="container intro">
        <div className="intro__inner">
          <div>
            <p className="eyebrow">От авторов</p>
            <Markdown className="prose prose--lead drop-cap">{site.intro}</Markdown>
          </div>
          <aside className="intro__note">
            <h3>Что внутри</h3>
            <p>
              Словарные единицы наделены регионально-культурным фоном: за каждым словом стоит
              конкретное место, событие или имя.
            </p>
            <ul>
              <li>топонимы и разговорные названия мест</li>
              <li>антропонимы: исторические лица и литературные герои</li>
              <li>природа, минералы и явления Урала</li>
              <li>промышленность и культура региона</li>
            </ul>
          </aside>
        </div>
      </section>

      <section className="section-block" id="sections">
        <div className="container">
          <div className="block-head">
            <div>
              <h2>Разделы словаря</h2>
              <p>Лексика сгруппирована по тематическому принципу</p>
            </div>
            <Link href="/poisk/" className="block-head__more">
              Поиск по всем статьям
            </Link>
          </div>

          <div className="cards">
            {sections.map((section) => (
              <Link key={section.slug} href={`/${section.slug}/`} className="card">
                <div className="card__media">
                  {section.image && <img src={section.image} alt="" loading="lazy" />}
                </div>
                <div className="card__body">
                  <h3 className="card__title">{section.title}</h3>
                  <span className="card__count">{countFor(section.slug)} статей</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="tasks section-block section-block--tight">
        <div className="container">
          <div className="block-head">
            <div>
              <h2>Задания</h2>
              <p>Интерактивные упражнения к словарю</p>
            </div>
          </div>

          <div className="tasks__grid">
            <Link href="/grammatica/" className="task-card">
              <span className="task-card__num">01</span>
              <h3>Грамматика</h3>
              <p>Отработка падежей, причастий, глагольного управления на материале уральской лексики.</p>
              <span className="task-card__link">{grammar} заданий →</span>
            </Link>
            <Link href="/leksika/" className="task-card">
              <span className="task-card__num">02</span>
              <h3>Лексика</h3>
              <p>Соотнесение слова и значения, работа с регионально-культурной семантикой.</p>
              <span className="task-card__link">{lexis} заданий →</span>
            </Link>
            <Link href="/razrabotanie_uroki/" className="task-card">
              <span className="task-card__num">03</span>
              <h3>Разработанные уроки</h3>
              <p>Готовые занятия с виртуальными экскурсиями по уральским местам.</p>
              <span className="task-card__link">{lessons} уроков →</span>
            </Link>
          </div>
        </div>
      </section>

      <section className="section-block section-block--tight">
        <div className="container">
          <div className="slovoli-teaser">
            <div className="slovoli-teaser__body">
              <p className="eyebrow">Игра дня</p>
              <h2>Уральское Словоли</h2>
              <p>
                Угадайте слово из словаря Урала за шесть попыток. После раунда открывается
                статья: ударение, озвучка и толкование — а дальше полный текст в словаре.
              </p>
              <div className="slovoli-teaser__actions">
                <Link href="/slovoli/" className="btn btn--accent">
                  Играть
                </Link>
                <SlovoliRules />
              </div>
            </div>
            <div className="slovoli-teaser__demo" aria-hidden>
              <div className="slovoli-teaser__row">
                {['К', 'В', 'А', 'Р', 'Ц'].map((letter, index) => (
                  <span
                    key={letter + index}
                    className={`slovoli-mini${index === 0 || index === 4 ? ' is-correct' : index === 2 ? ' is-present' : ' is-absent'}`}
                  >
                    {letter}
                  </span>
                ))}
              </div>
              <p className="slovoli-teaser__caption">5–6 букв · шесть попыток · словарь Урала</p>
            </div>
          </div>
        </div>
      </section>

      <section className="section-block section-block--tight">
        <div className="container">
          <div className="block-head">
            <div>
              <h2>Как работать со словарём</h2>
            </div>
          </div>
          <div className="tasks__grid">
            <Link href="/predislovie/" className="task-card">
              <h3>Предисловие</h3>
              <p>О замысле словаря, принципах отбора лексики и структуре словника.</p>
              <span className="task-card__link">Читать →</span>
            </Link>
            <Link href="/kak-polzovatca-slovar/" className="task-card">
              <h3>Как пользоваться</h3>
              <p>Устройство словарной статьи, условные обозначения и навигация.</p>
              <span className="task-card__link">Инструкция →</span>
            </Link>
            <Link href="/spisok-sokr/" className="task-card">
              <h3>Список сокращений</h3>
              <p>Грамматические и лексические пометы, используемые в статьях.</p>
              <span className="task-card__link">Открыть →</span>
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
