# План: каталог на GitHub Pages і CI

Spec: [catalog-site.md](catalog-site.md), статус `approved`
Статус плану: затверджено користувачем 2026-12-26

## Правила для всіх задач

- Поведінку, поля й тексти помилок визначає spec. План їх не повторює.
- Працювати лише в гілці `feat/catalog`. `plugins/`, `scripts/check-plugins.mjs` і його тести не змінювати.
- Перед кодом із бібліотекою звірити її API з документацією встановленої версії.
- Версії залежностей фіксує lockfile. Встановлювати через `npm ci`.
- Модель не запускати. Commit і push лише після дозволу користувача.

## Порядок

| Хвиля | Задачі | Паралельно |
|---|---|---|
| 1 | T-01, потім T-02 | ні |
| 2 | T-03 | ні, потребує форматів із T-02 |
| 3 | T-04, T-05, T-06 | так, різні файли |
| 4 | T-07, потім T-08 | ні |
| 5 | T-09, T-10 | так |
| 6 | T-11, T-12 | ні |

## Хвиля 1. Дані

- [x] **T-01** Збірник: склад каталогу
  - Files: `scripts/build-index.mjs`, `tests/build-index.test.mjs`, `package.json`, `package-lock.json`, `.gitignore`
  - Зміст: `index.json`, `stats.json`, `bodies/` за 2.1–2.3 і 2.5; помилки розділу 3, крім пов'язаних із Git. Параметри `--root` і `--out` для тестів. Помилки збираються разом, запис лише після повної перевірки
  - Covers: AC-01, AC-02, AC-04, AC-16
  - Check: `npm test`; `npm run build:index` на цьому репозиторії дає 4 плагіни, 13 skills, 6 agents і 1 hook

- [x] **T-02** Збірник: releases
  - Files: `scripts/build-index.mjs`, `tests/build-index.test.mjs`
  - Зміст: `releases.json` за 2.4, tags, гілка `stable`, розділи changelog, Git-помилки розділу 3. Git викликати через `execFile` з масивом аргументів, без shell. Тести створюють тимчасовий репозиторій із власними `user.name` та `user.email`
  - Covers: AC-02, AC-03, AC-04
  - Check: `npm test`; окремий тест на кожен рядок таблиці 2.4 і кожну Git-помилку

## Хвиля 2. Каркас сайту

- [x] **T-03** Vite, типи, маршрути, завантаження даних
  - Files: `site/package.json`, `site/package-lock.json`, `site/tsconfig.json`, `site/vite.config.ts`, `site/index.html`, `site/public/favicon.svg`, `site/src/main.tsx`, `site/src/App.tsx`, `site/src/router.ts`, `site/src/data.ts`, `site/src/types.ts`, тести поруч
  - Зміст: base path і `SITE_BASE`; CSP додається лише у production build, бо dev server потребує inline script; build падає без JSON; розбір hash; перевірка `schemaVersion`; стани завантаження; title і focus після переходу
  - Covers: AC-08, AC-09, AC-10
  - Check: `npm run typecheck`, `npm test`, `npm run build` у `site/`; build без `index.json` повертає помилку

## Хвиля 3. Незалежні частини

- [x] **T-04** Безпечний Markdown
  - Files: `site/src/markdown/render.ts`, `site/src/markdown/Markdown.tsx`, тести поруч
  - Зміст: розділ 5. Рендер і очищення це дві окремі функції, кожна зі своїм тестом на шкідливому вводі. Unit-тести DOMPurify працюють у jsdom
  - Covers: AC-07, AC-12
  - Check: тести зелені; якщо тимчасово прибрати DOMPurify, тести очищення червоні

- [x] **T-05** Пошук
  - Files: `site/src/search/index.ts`, `site/src/search/SearchPage.tsx`, тести поруч
  - Зміст: 4.1, запит і фільтр в адресі, порожній результат, часткове завантаження bodies
  - Covers: AC-05, AC-10
  - Check: тести знаходять `sdd-engineering` за keyword, `run-plan` за назвою з помилкою і skill за словом із його тексту

- [x] **T-06** Стилі й спільні компоненти
  - Files: `site/src/styles.css`, `site/src/components/` (рядок списку, версія зі станом, команда з копіюванням, дерево dependencies, повідомлення), тести поруч
  - Зміст: розділ 8 і 4.3. Кольори як CSS variables для двох тем. Без inline `<style>`, його блокує CSP
  - Covers: AC-03, AC-06, AC-11
  - Check: тести станів версії та копіювання, зокрема без доступу до буфера

## Хвиля 4. Сторінки й браузер

- [x] **T-07** Сторінки
  - Files: `site/src/pages/` (Home, Plugin, Artifact, WhatsNew, GettingStarted, NotFound), `site/src/App.tsx`, тести поруч
  - Зміст: розділ 4. Команда встановлення складається з назв плагіна й marketplace з `index.json`
  - Covers: AC-01, AC-03, AC-06, AC-10
  - Check: `npm run typecheck`, `npm test`, `npm run build`

- [x] **T-08** Тести в Chromium
  - Files: `site/playwright.config.ts`, `site/e2e/catalog.spec.ts`, `site/package.json`
  - Зміст: сценарії на `vite preview` під base path: routes і перезавантаження, пошук і копіювання, підмінений шкідливий body, блокування inline script, недоступний `index.json`, 320 px, axe у двох темах, клавіатура. Очікувані version і dependencies читати з `plugin.json`, щоб підняття version не ламало тести
  - Covers: AC-05–AC-11
  - Check: `npm run test:e2e` зелений двічі поспіль; перегляд знімків головної, плагіна й артефакта на 320 і 1280 px

## Хвиля 5. CI і документи

- [x] **T-09** Workflows
  - Files: `.github/workflows/validate.yml`, `.github/workflows/pages.yml`
  - Зміст: розділ 7. SHA перед записом звірити з tag через `gh api`. Команди такі самі, як у CONTRIBUTING
  - Covers: AC-13, AC-14
  - Check: YAML розбирається; усі `uses:` мають SHA; локально пройдено команди обох workflow; зламаний frontmatter у тимчасовій копії дає помилку

- [x] **T-10** Документи
  - Files: `docs/SITE-SPEC.md`, `README.md`, `CONTRIBUTING.md`, `docs/RELEASES.md`
  - Зміст: SITE-SPEC англійською: routes, поля даних, пошук, вимоги до сторінок, безпека, локальний запуск, ручні налаштування GitHub. У спільних файлах лише зміни з розділу 10 spec
  - Covers: AC-16
  - Check: шляхи й команди з документів існують і працюють; поля збігаються з `site/src/types.ts`

## Хвиля 6. Перевірка й публікація

- [ ] **T-11** Незалежна перевірка
  - Зміст: чиста копія гілки, повний набір команд `validate.yml`, перегляд diff на безпеку й відповідність spec
  - Covers: AC-01–AC-12, AC-14, AC-16
  - Check: усі команди повертають 0, `git status` чистий після збірки

- [ ] **T-12** PR і Pages. **Лише після дозволу користувача на push**
  - Зміст: користувач вмикає Pages; PR; зелений `validate`; користувач налаштовує ruleset; merge; перевірка сайту за адресою Pages
  - Covers: AC-13, AC-15
  - Check: сайт показує commit з `main`, routes і копіювання працюють

## Узгодження з гілкою evals

Обидві гілки можуть змінити `package.json`, `README.md`, `CONTRIBUTING.md` і `.gitignore`. Друга гілка, яка йде в `main`, спершу забирає зміни першої. Нові eval cases на каталог не впливають: збірник їх не читає. Зміни frontmatter і changelog впливають, тому після об'єднання index збирається знову.
