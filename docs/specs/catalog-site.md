# Spec: каталог на GitHub Pages і CI

Status: approved
Дата: 2026-12-26
План: [catalog-site.plan.md](catalog-site.plan.md)

Статичний сайт, де можна знайти плагін, skill, agent або hook, прочитати документацію, побачити dependencies і скопіювати команду встановлення. Встановлює, як і раніше, CLI. CI перевіряє кожен PR і публікує сайт після merge в `main`.

Адреса: `https://volodymyr-hula.github.io/dev-digest-ai-marketplace/`

## 1. Рішення

| # | Рішення | Хто вирішив |
|---|---|---|
| 1 | Дизайн: технічний довідник (розділ 8) | користувач |
| 2 | Stable channel це гілка `stable` цього репозиторію. Каталог читає версії з `plugin.json` на ній. Назва marketplace та сама | користувач |
| 3 | Ruleset для `main`: зелений CI і review від code owner. Адміністратор може обійти правило лише через PR | користувач |
| 4 | CI запускає короткий набір тестів у Chromium через Playwright | користувач |
| 5 | Стек: React, TypeScript, Vite, MiniSearch, marked, DOMPurify | вимога |
| 6 | Маршрутизацію пишемо самі: шість hash routes не потребують окремої бібліотеки | пропозиція |
| 7 | Сирий HTML у Markdown показуємо як текст. DOMPurify працює після цього як другий захист | пропозиція |
| 8 | Після release сайт оновлює ручний запуск `pages.yml` з `main`, а не push tag (розділ 7.2) | пропозиція |
| 9 | Інтерфейс сайту й `docs/SITE-SPEC.md` англійською | пропозиція |
| 10 | Залежності збірника index (`yaml`, `semver`) лежать у кореневому `package.json` як `devDependencies`, з lockfile | пропозиція |

## 2. Дані

### 2.1. Джерела

| Що показуємо | Звідки |
|---|---|
| Склад каталогу, назва, опис marketplace | `.claude-plugin/marketplace.json` |
| Version, description, author, license, keywords, dependencies | `plugin.json`. Version більше ніде не береться |
| Owner | `CODEOWNERS`, рядок `/plugins/<name>/` |
| Compatibility | `COMPATIBILITY.md`. Коротке значення: рядок `Claude Code` таблиці |
| README | `README.md` плагіна |
| Skills | `skills/*/SKILL.md`: frontmatter і текст |
| Agents | `agents/*.md`: frontmatter і текст |
| Hooks | `hooks/hooks.json`, один артефакт на подію |
| Releases | Git tags `<plugin>--v<version>` і `CHANGELOG.md` |
| Stable | `plugin.json` на гілці `stable` (`origin/stable`, інакше локальна) |

`scripts/build-index.mjs` пише чотири виходи в `site/public/`: `index.json`, `releases.json`, `stats.json`, `bodies/`. Кожен JSON має `schemaVersion: 1` і `commit`. Часу збірки в даних немає, тому однаковий стан репозиторію дає однакові файли.

### 2.2. `index.json`

```text
schemaVersion, commit
marketplace   { name, description, owner, repository }
plugins[]     { name, version, description, owners[], author, license, keywords[],
                compatibility, dependencies[], usedBy[], artifacts[],
                sourcePath, readme, compatibilityBody }
  dependencies[]  { name, range, direct }
artifacts[]   { id, kind, name, plugin, fullName, description, invocation,
                details, sourcePath, body }
```

- `artifact.id` має вигляд `<plugin>.<kind>.<name>`, наприклад `sdd-engineering.skill.run-plan`. `kind` це `skill`, `agent` або `hook`.
- `plugin.artifacts[]` містить лише id.
- `dependencies` охоплює й непрямі. Для них `direct: false`.
- `invocation`: `user-and-model`, `user-only` (`disable-model-invocation: true`), `model-only` (`user-invocable: false`), `agent` або `automatic` для hook.
- `details`: поля frontmatter, які впливають на права й запуск. Для skill це `argument-hint` і `allowed-tools`; для agent `tools`, `disallowedTools`, `model`, `effort`, `maxTurns`; для hook подія, matcher і команда.
- `readme`, `compatibilityBody` і `body` це шляхи в `bodies/`. Hook не має `body`.
- `sourcePath` веде у файл репозиторію. Сайт будує з нього посилання на GitHub із `commit`.

### 2.3. `bodies/`

Markdown без frontmatter: `<plugin>.readme.md`, `<plugin>.compatibility.md`, `<artifact-id>.md`. Файли `references/`, `rules/` та інші допоміжні не копіюються, посилання на них ведуть на GitHub.

### 2.4. `releases.json`

```text
schemaVersion, commit
plugins{}  <name>: { current, currentReleased, latest, stable, unreleasedNotes, releases[] }
  releases[]  { version, tag, commit, date, notes }
```

- `current` це version з `plugin.json` у `main`. `currentReleased` означає, що для неї є tag.
- `latest` це найвища випущена версія без prerelease, або `null`.
- `stable` це version на гілці `stable`, або `null`, якщо гілки чи плагіна на ній немає.
- `releases` впорядковано за SemVer, найновіші перші. `date` береться з tag.
- `notes` це Markdown розділу `## <version>` з `CHANGELOG.md`. `unreleasedNotes` заповнено, коли current не випущено.

Статус визначають лише tags. Слово «unreleased» у заголовку changelog на нього не впливає.

| Стан репозиторію | Що бачить користувач |
|---|---|
| Tags немає (зараз) | `1.0.0`, «Not released yet». Stable не показано |
| Є `1.0.0`, у `main` теж `1.0.0` | `1.0.0`, «Released» з датою, позначка `latest` |
| Є `1.0.0` і `1.1.0`, `stable` на `1.0.0` | `1.1.0` з позначкою `latest`, `1.0.0` з позначкою `stable`, обидві в історії |
| Є `1.1.0`, у `main` вже `1.2.0` | `1.2.0`, «Not released yet», поруч «Latest release: 1.1.0» |

### 2.5. `stats.json`

`schemaVersion`, `commit` і `counts`: plugins, skills, agents, hooks, releases. Ratings і лічильників завантажень немає.

## 3. Помилки збірки

Збірник збирає всі помилки, друкує їх як `файл:рядок: повідомлення` і завершується з кодом 1. Попередні файли він видаляє на початку, а нові пише лише тоді, коли помилок немає. Так зламані дані не стають порожньою карткою, а старі не потрапляють у збірку.

Помилкою є:

- нечитабельний JSON або YAML, відсутні `name`, `version`, `description` у manifest, `name` або `description` у frontmatter, хибний тип поля;
- назва у frontmatter не збігається з текою skill або файлом agent;
- немає README, CHANGELOG, COMPATIBILITY, рядка `Claude Code` або owner;
- dependency немає в marketplace, її діапазон не приймає поточну version, або залежності утворюють цикл;
- компонент, якого каталог не вміє показати: інша тека компонентів (`commands/`, `.mcp.json` тощо) або поле зі шляхом до компонентів у `plugin.json`;
- у changelog немає розділу для current або для випущеної версії;
- version у tag не є SemVer або не збігається з `plugin.json` на commit цього tag;
- версія на `stable` не має tag;
- shallow clone: без повної історії releases були б мовчки порожні.

Tag плагіна, якого вже немає в marketplace, збірник пропускає з попередженням.

Збірка Vite теж падає, якщо `index.json`, `releases.json` або `stats.json` немає.

## 4. Сторінки

| Route | Зміст |
|---|---|
| `#/` | Пошук, список плагінів, останні зміни, підсумкові числа |
| `#/search?q=<text>&kind=<kind>` | Результати пошуку з фільтром plugin, skill, agent, hook |
| `#/plugin/<name>` | Сторінка плагіна |
| `#/artifact/<id>` | Сторінка skill, agent або hook |
| `#/whats-new` | Спершу «In main, not released», потім releases усіх плагінів за датою |
| `#/getting-started` | Як додати marketplace, встановити, перезавантажити, оновити; що таке stable |

Порожній hash відкриває `#/`. Невідомий route, плагін або артефакт показує «Not found» з посиланнями на пошук і головну.

**Сторінка плагіна:** version і стан release, owner, compatibility, license, dependencies з діапазонами та «Used by» з посиланнями, склад за видами, README, compatibility, історія releases, посилання на вихідний код. Непрямі dependencies підписано окремо. Команда:

```text
/plugin install sdd-engineering@dev-digest-ai-marketplace
```

Поруч команда, яка додає marketplace, бо без неї перша не спрацює. Кнопка «Copy install» копіює лише команду встановлення. Якщо `stable` відрізняється від current, сторінка показує версію stable і посилання на `docs/RELEASES.md`.

**Сторінка артефакта:** вид, повна назва `plugin:name`, плагін і version, опис, спосіб запуску, `details`, текст файлу, посилання на джерело, команда встановлення плагіна. Hook замість тексту показує подію, matcher і команду.

### 4.1. Пошук

- MiniSearch індексує плагіни й артефакти за name, keywords, description і текстом README, `SKILL.md` або agent. Вага спадає в цьому ж порядку.
- Працює пошук за початком слова, а для слів від чотирьох літер і з однією помилкою. Кілька слів мають знайтися всі.
- Тексти завантажуються під час першого пошуку. Якщо частина не завантажилася, пошук працює за рештою полів і повідомляє про це.
- Порожній запит показує весь каталог. Запит і фільтр зберігаються в адресі.
- Без результатів сторінка називає запит, пропонує скинути фільтр і показує список плагінів.

### 4.2. Стани завантаження

- Поки дані завантажуються, видно текстовий стан.
- Якщо `index.json` недоступний, зіпсований або має іншу `schemaVersion`, сторінка пояснює це й дає «Try again» та посилання на GitHub.
- Якщо не завантажилися `releases.json`, `stats.json` або один body, помилка видна лише в цьому блоці.
- Якщо буфер обміну недоступний, команда виділяється, а сторінка просить скопіювати її вручну.

### 4.3. Доступність і вузький екран

- Ціль: WCAG 2.2 AA. Уся навігація працює з клавіатури, focus видно, є посилання «Skip to content».
- Після переходу змінюється `document.title`, а focus переходить на `h1`.
- Кількість результатів і успішне копіювання оголошує `aria-live`.
- За ширини 320 px сторінка не прокручується горизонтально. Таблиці й код прокручуються у власних блоках, доступних із клавіатури.
- Світла й темна теми беруться із системи, `prefers-reduced-motion` враховано.

## 5. Безпека

Текст із репозиторію вважаємо недовіреним.

**Markdown.** Порядок: marked, перетворення посилань, DOMPurify, вставка в DOM. Після DOMPurify HTML не змінюється.

- Сирий HTML показуємо як текст. Так не зникають і вставки на зразок `<slug>`.
- DOMPurify має явний список дозволених тегів та атрибутів. `style`, обробники подій, `iframe`, `form`, `svg` і `img` заборонені. Зображення стає посиланням із його alt-текстом.
- Дозволені протоколи посилань: `https`, `http`, `mailto`.
- Відносне посилання веде на файл у GitHub на `commit` збірки. Якщо воно виходить за межі репозиторію, лишається тільки текст.
- Якір усередині документа прокручує сторінку й не змінює route.
- Зовнішні посилання отримують `rel="noopener noreferrer"`.

**CSP.** У документації GitHub Pages способу задати власні HTTP headers не знайдено, тому політика стоїть у `<meta>` зібраного `index.html`:

```text
default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self';
connect-src 'self'; base-uri 'none'; form-action 'none'
```

`frame-ancestors`, `sandbox` і `report-uri` у `<meta>` не діють, тож заборонити вбудовування сайту в чужу сторінку не можна. Ризик прийнятний: на сайті немає входу й дій від імені користувача. Сайт не завантажує сторонніх скриптів, шрифтів та аналітики.

## 6. Збірка й base path

- Vite `base`: `/dev-digest-ai-marketplace/`. Для fork його замінює змінна `SITE_BASE`. Дані читаються від `import.meta.env.BASE_URL`.
- Завдяки hash routing пряме посилання й перезавантаження працюють без `404.html`.
- JSON і bodies запитуються з `cache: 'no-cache'`, щоб новий сайт не показав старі дані.

```bash
npm ci && npm run build:index
cd site && npm ci && npm run build && npm run preview
```

До `.gitignore` додаються `site/dist/`, чотири виходи збірника та звіти Playwright.

## 7. CI

Обидва workflow: `permissions: contents: read` на верхньому рівні, `persist-credentials: false`, `fetch-depth: 0`, Node 22, без секретів і без запусків моделі. Actions закріплено за повним SHA з версією в коментарі. Версію Claude Code закріплено.

| Action | Версія | SHA |
|---|---|---|
| `actions/checkout` | v7.0.1 | `3d3c42e5aac5ba805825da76410c181273ba90b1` |
| `actions/setup-node` | v7.2.0 | `8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce` |
| `actions/upload-pages-artifact` | v5.0.1 | `184611a949513b20f61dfa428290541c8711cfdf` |
| `actions/deploy-pages` | v5.0.1 | `368f82528645a54fb793d4d04e342629a3f51346` |

### 7.1. `validate.yml`

Запуск: `pull_request` у `main` і push у `main`, щоб commit для release мав власний результат CI. `pull_request_target` не використовується. Один job `validate`, який є обов'язковою перевіркою:

1. checker і кореневі тести;
2. `claude plugin validate --strict` для кореня й кожного плагіна (працює без входу в акаунт, перевірено локально на 2.1.358);
3. збірка index;
4. типи, тести та збірка сайту;
5. тести в Chromium на зібраному сайті.

Фільтра за шляхами немає: пропущений workflow лишив би обов'язкову перевірку в стані `Pending` і заблокував merge.

### 7.2. `pages.yml`

Запуск: push у `main` і `workflow_dispatch`, лише для `main`. Job `build` повторює checker, збірку index і сайту та завантажує `site/dist`. Job `deploy` має лише `pages: write` та `id-token: write` і environment `github-pages`. Одночасно працює одне розгортання, розпочате не скасовується.

Tag створюється після merge, тому стан «Released» з'явиться лише після нової збірки. Після push tags або зміни `stable` треба запустити:

```bash
gh workflow run pages.yml --ref main
```

Автоматичний запуск від tag вимагав би дозволити tags у правилах `github-pages`, тобто розширити коло тих, хто може публікувати.

## 8. Дизайн

| Напрям | Суть | Оцінка |
|---|---|---|
| **Технічний довідник** (обрано) | Щільний список, пошук угорі, схема dependencies на сторінці плагіна | Зручний для чотирьох плагінів і довгих текстів |
| Вітрина карток | Великий заголовок і картка на плагін | З чотирма плагінами порожньо, читати гірше |
| Граф dependencies | Головна сторінка це інтерактивна схема | Виразно, але потребує окремих версій для клавіатури й вузького екрана |

Основа обраного напряму:

- Рядок списку: назва, version, опис, склад, dependencies. Без карток, тіней і градієнтів.
- Назви, версії й команди моноширинним шрифтом, решта системним sans-serif. Шрифти не завантажуються.
- Нейтральний фон і один акцентний колір для посилань, focus і головної дії. Вид артефакта й стан release завжди підписано словом, а не лише кольором.
- Схема dependencies це вкладений список із лініями. Він читається screen reader і вміщається на 320 px.
- Текст документа завширшки до 75 символів. На широкому екрані факти й команда встановлення стоять збоку, на вузькому перед README.

## 9. Ручні кроки в GitHub

Робить користувач, у такому порядку:

1. **До merge.** Settings → Pages → Build and deployment → Source: **GitHub Actions**. Інакше перше розгортання впаде.
2. **Після першого запуску `validate` на PR.** Settings → Rules → Rulesets, branch ruleset для `main`:
   - Require a pull request: 1 approval, Require review from Code Owners;
   - Require status checks: `validate`, джерело GitHub Actions;
   - Block force pushes, Restrict deletions;
   - Bypass list: Repository admin, режим **For pull requests only**.
3. **До першого release.** Tag ruleset для `*--v*`: Restrict updates, Restrict deletions, Block force pushes.
4. **Після першого розгортання.** Settings → Environments → `github-pages`: переконатися, що публікувати може лише `main`.

GitHub не дає автору схвалити власний PR. Поки учасник один, він зливає свої PR через обхід, і це видно в історії PR. Для чужих PR правило діє повністю.

## 10. Файли

```text
scripts/build-index.mjs          tests/build-index.test.mjs
site/                            React, тести, Playwright, власний package.json і lockfile
docs/SITE-SPEC.md                опис для авторів, англійською
.github/workflows/validate.yml   .github/workflows/pages.yml
```

Спільні файли, зміни мінімальні:

| Файл | Зміна |
|---|---|
| `package.json`, `package-lock.json` | script `build:index`, `yaml` і `semver` |
| `.gitignore` | згенеровані файли |
| `README.md` | посилання на каталог |
| `CONTRIBUTING.md` | `npm ci`, збірка каталогу, посилання на SITE-SPEC |
| `docs/RELEASES.md` | команда оновлення сайту після release |

## 11. Acceptance criteria

| ID | Критерій | Перевірка |
|---|---|---|
| AC-01 | Каталог містить усі плагіни й компоненти, version, dependencies та owner збігаються з джерелами | Тест збірника на fixture; порівняння з поточним репозиторієм |
| AC-02 | Кожен вид помилки з розділу 3 дає код 1, файл у повідомленні й жодного вихідного файлу | Окремий тест на кожен вид |
| AC-03 | Чотири стани з таблиці 2.4 показано правильно | Тести збірника на тимчасовому Git-репозиторії з tags і `stable`; тести компонентів |
| AC-04 | Дві збірки одного commit дають однакові файли | Тест збірника |
| AC-05 | Плагін і вкладений skill знаходяться за назвою, keyword і словом із тексту | Тести пошуку, сценарій у Chromium |
| AC-06 | «Copy install» копіює точну команду; без доступу до буфера її можна скопіювати вручну | Chromium, тест компонента |
| AC-07 | Шкідливий Markdown не виконує код: `<script>`, `onerror`, `javascript:`, `data:`, `iframe`, `svg` | Unit-тести рендера й окремо DOMPurify; Chromium з підміненим body |
| AC-08 | Зібрана сторінка має CSP, inline script блокується, сайт працює без порушень політики | Chromium |
| AC-09 | Усі шість routes і «Not found» відкриваються напряму та після перезавантаження під base path | Chromium |
| AC-10 | Порожній результат і кожна помилка завантаження з 4.2 мають зрозумілий стан | Тести компонентів, Chromium для `index.json` |
| AC-11 | 320 px без горизонтального прокручування; axe не знаходить порушень рівня serious і critical в обох темах; навігація з клавіатури працює | Chromium |
| AC-12 | Посилання й якорі в Markdown ведуть туди, куди описано в розділі 5 | Unit-тести |
| AC-13 | `validate` зелений на PR і червоний, якщо зламати frontmatter | Запуск на PR; локально той самий набір команд зі зламаним файлом |
| AC-14 | Workflows не мають секретів, зайвих permissions та actions без SHA | Перегляд файлів, пошук `uses:` без 40 символів SHA |
| AC-15 | Після merge сайт відкривається за адресою Pages і показує `commit` з `main` | Перевірка після розгортання |
| AC-16 | Generated JSON і `site/dist/` не в Git | `git status` після повної збірки |

## 12. Чого не робимо

Backend, ratings, лічильники завантажень, сторінки для `references/` і eval cases, порівняння версій, перемикач теми, власний домен, автоматичне оновлення залежностей.

Створення tags і гілки `stable` належить до release.

## 13. Ризики

- **Однакова назва marketplace у current і stable.** Документація Claude Code радить різні назви для каналів, бо два marketplace з однією назвою не можна підключити разом. З гілкою `stable` користувач спершу видаляє current. Послідовність треба прорепетирувати до release.
- **Dependencies у stable.** Claude Code обирає найвищий tag, який підходить під діапазон. Тому плагін зі `stable` може отримати новішу dependency, ніж показує гілка. Це теж перевіряє репетиція.
- **Встановлення CLI в CI.** `claude plugin validate` без акаунта перевірено на Windows. На Linux runner це підтвердить перший запуск.
