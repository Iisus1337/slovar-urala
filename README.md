# Словарь Урала

Статический сайт лингворегионоведческого словаря Урала. Перенесён с Tilda: 498 словарных статей,
6 тематических разделов, 6 текстовых страниц и 56 интерактивных заданий.

Стек: **Next.js 15 (App Router) + React 19 + TypeScript**, статическая генерация (`output: 'export'`).
Сборка — обычные HTML/CSS/JS, хостинг — Cloudflare Pages (статика из `out/`).

## Команды

```bash
npm install
npm run dev      # локальная разработка, http://localhost:3000
npm run build    # сборка статики в папку out/
npm start        # локальный просмотр собранной версии
```

## Публикация: Cloudflare Pages

Сайт раздаётся как статика, сервер не нужен: аккаунты и правки статей работают через Firebase
прямо из браузера.

Первый деплой через Git:

1. Cloudflare Dashboard → Workers & Pages → Create application → Pages → Connect to Git,
   репозиторий `Iisus1337/slovar-urala`, ветка `main`.
2. Build command `npm run build`, Build output directory `out`,
   переменная окружения `NODE_VERSION = 20`.
3. Если в настройках есть поле **Deploy command** (страница «Workers Builds»),
   замените значение по умолчанию `npx wrangler deploy` на
   `npx wrangler pages deploy out --project-name slovar-urala --branch main`.
   Иначе деплой упадёт с ошибкой
   `Missing entry-point to Worker script or to assets directory`: `wrangler deploy`
   собирает Worker, а не статику Pages. Это поле правится в
   Settings → Build (Edit configuration) и вступает в силу после Retry deployment.
   Конфигурация Pages не поддерживает `account_id` в `wrangler.toml`, поэтому аккаунт
   нужно передать переменной окружения: в Pages → Settings → Environment variables добавьте
   `CLOUDFLARE_ACCOUNT_ID = c322c5a3c262540a7af04116ca249a0d` (для Production и Preview).
   Тогда wrangler не обращается к `/memberships` и не требует права `User Details: Read`
   у токена. Для ручного деплоя эту переменную задайте в терминале перед `npm run deploy`.
4. Deploy — сайт откроется на `https://slovar-urala.pages.dev`.

Ручной деплой из папки проекта (один раз `npx wrangler login`):

```bash
npm run build
npm run deploy
```

Лимиты бесплатного плана Pages: неограниченный трафик, 20 000 файлов на сайт, 25 МиБ на файл.
`npm run build` проверяет размер (`scripts/check-public-size.mjs`) и падает с понятной ошибкой,
если какой-то файл больше лимита.

Фоновое видео главной хранится сжатым: 720p, без звука, ~16 МБ (исходник 1920×800 — 44 МБ,
не проходил лимит 25 МиБ). `npm run fetch-media` снова скачает исходник, поэтому после него:

```bash
npm i --no-save ffmpeg-static
npm run compress-hero
```

## Как добавить новую словарную статью

Всё содержимое лежит в папке `content/`. Новая страница — это один Markdown-файл.

1. Создайте файл `content/entries/<адрес-страницы>.md`. Имя файла = адрес страницы:
   `content/entries/malahitovaya-shkatulka.md` → `/malahitovaya-shkatulka/`.
2. Заполните шапку и текст:

```md
---
title: "МАЛАХИ́ТОВАЯ ШКАТУ́ЛКА"
subtitle: "шкатулка, -и, сущ., ж., ед.; прил.: малахитовый, -ая, -ое"
section: "kultura"
audio: "/audio/malahitovaya-shkatulka.m4a"
video: "https://rutube.ru/play/embed/XXXX/"
map: "60.6122,56.8389"
mapTitle: "Екатеринбург"
---

Текст статьи. Абзацы разделяются пустой строкой.

![Подпись под фотографией](/images/photo.jpg)
```

3. Готово. Статья автоматически появится:
   - в разделе `section` (`geographia`, `priroda`, `kultura`, `lichnosti`, `history`, `promichlinnost`);
   - в алфавитном указателе и в фильтре раздела;
   - в поиске (`/poisk/`);
   - в ссылках «предыдущая/следующая»;
   - в `sitemap.xml`.

Ничего больше править не нужно — маршруты, навигация и индексы строятся из файлов при сборке.

### Поля шапки

| Поле       | Обязательно | Что это                                            |
| ---------- | ----------- | -------------------------------------------------- |
| `title`     | да          | Заголовочное слово с ударениями                    |
| `subtitle`  | нет         | Грамматическая помета (выводится курсивом)         |
| `section`   | да          | Ключ раздела                                       |
| `audio`     | нет         | Озвучка статьи — файл в `public/audio/`            |
| `video`     | нет         | Ссылка на встраиваемое видео (Rutube, YouTube)     |
| `map`       | нет         | Координаты `широта,долгота` — включит Яндекс-карту |
| `mapTitle`  | нет         | Подпись к карте (название места)                   |

Картинки кладите в `public/images/`, ссылка в тексте — `/images/файл.jpg`,
озвучку — в `public/audio/`, фоновое видео главной — `public/video/hero.mp4`.

## Текстовая страница (предисловие, инструкция и т. п.)

`content/pages/<адрес>.md` с полями `title`, необязательными `descr` и `image`, дальше — текст.
Страница откроется по адресу `/<адрес>/`.

## Интерактивное задание

1. Положите готовый HTML-файл в `public/exercises/<адрес>.html`.
2. Добавьте запись в `content/exercises.json`:

```json
{ "slug": "<адрес>", "title": "Задание 26: ...", "descr": "Краткое описание" }
```

Задание откроется по адресу `/<адрес>/` и будет показано во фрейме с шапкой сайта.
Ссылки на задания удобно перечислять в `content/pages/grammatica.md`, `leksika.md`,
`razrabotanie_uroki.md`.

## Структура проекта

```
app/
  layout.tsx          общая шапка, подвал, шрифты
  page.tsx            главная
  [slug]/page.tsx     статья / раздел / текстовая страница / задание
  poisk/page.tsx      поиск (индекс собирается на этапе сборки)
  globals.css         вся вёрстка и адаптивность
components/           Markdown, мобильное меню, фильтр раздела, поиск
lib/content.ts        чтение контента, сортировка, буквы, поиск
content/
  entries/*.md        словарные статьи
  pages/*.md          текстовые страницы
  sections.json       разделы: название, картинка, порядок
  site.json           тексты главной страницы
  exercises.json      список интерактивных заданий
public/
  images/             изображения в полном размере (скачаны с Tilda, 151 МБ)
  audio/              озвучка статей, .m4a (497 файлов, 50 МБ)
  video/hero.mp4      фоновое видео главной страницы (16 МБ, 720p без звука)
  exercises/          интерактивные задания (HTML)
scripts/
  import.mjs          повторный импорт с Tilda (если нужно перечитать источник)
  fetch-all.mjs       скачивание страниц Tilda в .cache/
  fetch-images.mjs    скачивание изображений
  compress-hero.mjs   пересжатие фонового видео под лимит Cloudflare
```

## Про перенос с Tilda

- Адреса страниц сохранены один в один (`/agat/`, `/geographia/` и т. д.), редиректы не нужны.
- Тексты перенесены из текстовых блоков Tilda в Markdown; иллюстрации и подписи сохранены.
- Интерактивные задания и уроки сохранены как исходные HTML-приложения — они работают как раньше.
- Меню Tilda, счётчики, всплывающее окно с видео и карты-заглушки (на всех страницах были
  координаты Москвы по умолчанию) не переносились.
- Служебная страница Tilda `page128652126.html` не перенесена: она пустая и дублирует раздел «Задания».

## Обновление контента из Tilda

Если исходный сайт ещё редактируется, контент можно перечитать заново:

```bash
node scripts/fetch-all.mjs      # скачать 568 страниц в .cache/html
node scripts/fetch-media.mjs    # изображения + озвучка + видео главной
node scripts/fetch-images-full.mjs  # только изображения в полном размере
node scripts/import.mjs         # пересобрать content/ (перезапишет entries и pages!)
```

Внимание: `import.mjs` перезаписывает `content/entries` и `content/pages`. Ручные правки в этих
папках будут потеряны — после импорта сайт нужно проверить и закоммитить.
