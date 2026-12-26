# Spec: етап 1, перенесення SDD workflow у marketplace

Status: approved
Дата: 2026-12-26
Джерело компонентів: DevDigest, `origin/main`, commit `433bde0`

Етап 1 створює чотири плагіни та `marketplace.json`, який встановлюється з локальної теки. Каталог на GitHub Pages, запуск evals, вимірювання вартості, tags і release 1.0.0 належать до наступних етапів.

Посилання `файл:рядок` ведуть у DevDigest на вказаному commit. Скорочення: `A/` = `.claude/agents/`, `S/` = `.claude/skills/`.

## 1. Рішення

| # | Рішення | Хто вирішив |
|---|---|---|
| 1 | `spec-creator` лишається skill. Він розпитує користувача, а subagent не має `AskUserQuestion`. Причину пояснює README плагіна. | користувач |
| 2 | Файли фічі лежать разом: `spec/<slug>/spec.md`, поруч `plan.md`. | користувач |
| 3 | До `sdd-engineering` входить `test-writer`. `implementer` тестів не пише. | користувач |
| 4 | Ledger hook входить у 1.0.0, переписаний на Node: без `jq` і без абсолютних шляхів у ledger. | користувач |
| 5 | `engineering-paved-path` містить 9 skills, кожен зі споживачем. | користувач |
| 6 | `workflow-retro` рахує метрики через `digest.mjs`. | користувач |
| 7 | `run-plan` це skill, а не агент: він питає користувача й запускає інших агентів з основної сесії. | пропозиція |
| 8 | Агенти не мають preload технічних skills. Вони викликають через `Skill` лише ті, що відповідають стеку задачі. | пропозиція |
| 9 | Planner працює тільки зі spec у статусі `approved`. Режим «план без spec» прибираємо. | пропозиція |
| 10 | Context7 у 1.0.0 не входить: назви `mcp__claude_ai_Context7__*` прив'язані до конекторів конкретного акаунта. | пропозиція |
| 11 | Коренева тека specs це `spec/`. Іншу задає аргумент або інструкції проєкту. | користувач |
| 12 | Ліцензія MIT, copyright DevDigest збережено. | користувач |
| 13 | У `CODEOWNERS` власник репозиторію для всіх чотирьох плагінів. | користувач |
| 14 | На етапі 1 дозволено одну коротку сесію з моделлю, лише для AC-09. | користувач |
| 15 | Немає записаних архітектурних правил: `architecture-reviewer` дає `CLEAN` і пише про це в `gaps`, а `run-plan` завершується як `DONE-WITH-GAPS`. | користувач |
| 16 | Кожен запис ledger містить назву й версію плагіна, який його зробив. | користувач |

## 2. Інвентар

Власник плагіна відповідає за все, що в ньому лежить. Компоненти одного плагіна випускаються разом, бо мають спільний формат файлів або спільного споживача.

### 2.1. Agents

| Компонент | Куди | Споживач | Причина |
|---|---|---|---|
| `researcher` | `research-tools` | `spec-creator`, `run-plan`, прямий виклик | Корисний і без SDD |
| `architecture-reviewer` | `architecture-review` | `run-plan`, прямий виклик | Корисний і без SDD |
| `implementation-planner` | `sdd-engineering` | користувач після затвердження spec | Читає формат `spec.md`, пише `plan.md` |
| `implementer` | `sdd-engineering` | `run-plan` | Виконує задачі `plan.md` |
| `test-writer` | `sdd-engineering` | `run-plan` | Без нього `plan-verifier` знижує вимоги без тестів до `partial` (`A/plan-verifier.md:166`) |
| `plan-verifier` | `sdd-engineering` | `run-plan` | Перевіряє AC зі `spec.md` |
| `security-reviewer` | лишається в DevDigest | DevDigest | Не входить у workflow 1.0.0 |
| `doc-writer` | лишається в DevDigest | DevDigest | Прив'язаний до п'яти тек `docs/` |
| `brainstorm` | лишається в DevDigest | DevDigest | Крок до spec, workflow його не викликає |
| `README.md` | не беремо | | Каталог DevDigest, замість нього README плагінів |

### 2.2. Skills

| Компонент | Куди | Споживач | Причина |
|---|---|---|---|
| `spec-creator` | `sdd-engineering` | користувач | Початок workflow |
| `workflow-retro` | `sdd-engineering` | користувач, лише явно | Читає ledger цього workflow |
| `engineering-insights` | `sdd-engineering` | користувач, підсумок `run-plan` | Приймає `insight_candidates` від агентів |
| `run-plan` | `sdd-engineering`, новий | користувач, лише явно | У DevDigest його немає |
| `onion-architecture` | `engineering-paved-path`, узагальнити | planner, implementer, architecture-reviewer | Правила шарів для backend |
| `fastify-best-practices` | `engineering-paved-path` | planner, implementer | Стек Fastify |
| `drizzle-orm-patterns` | `engineering-paved-path` | planner, implementer | Стек Drizzle |
| `postgresql-table-design` | `engineering-paved-path` | planner | Проєктування схеми |
| `zod` | `engineering-paved-path` | planner, implementer | Контракти |
| `react-best-practices` | `engineering-paved-path` | planner, implementer, architecture-reviewer | Стек React |
| `react-testing-library` | `engineering-paved-path` | test-writer, plan-verifier | Тести React |
| `unit-testing` | `engineering-paved-path`, узагальнити | test-writer | Правила unit-тестів |
| `mermaid-diagram` | `engineering-paved-path` | planner | Діаграми в `plan.md` |
| `client-layout` | лишається в DevDigest | DevDigest | Описує лише його `client/` |
| `pr-self-review`, `create-pr` | лишаються в DevDigest | DevDigest | Прив'язані до його модулів, PR та guard hook |
| `security` | лишається в DevDigest | `security-reviewer` | Споживача в плагінах немає, розрахований на Express і MongoDB |
| `typescript-expert` | лишається в DevDigest | DevDigest | Жоден агент його не завантажує |
| `next-best-practices` | не беремо | | В upstream немає ліцензії, а сам skill знято з підтримки на користь документації Next.js |
| `README.md` | не беремо | | Каталог DevDigest |

### 2.3. Hooks, rules, evals

| Компонент | Куди | Причина |
|---|---|---|
| `ledger-hook.sh` (PostToolUse) | `sdd-engineering/hooks/`, переписати на Node | Дані для `workflow-retro` |
| `ledger-hook.test.sh` | `tests/` у корені marketplace, переписати на Node | Тест hook. Користувачам плагіна не потрібен |
| `guard-pr.sh` (PreToolUse) | лишається в DevDigest | Частина `pr-self-review` |
| `.claude/rules/*.md` | лишаються в DevDigest | Правила його `client/` і `server/` |
| `S/unit-testing/evals/*` (4 cases) | `engineering-paved-path/evals/` | Уже у форматі `claude plugin eval`. Прибрати назви DevDigest у fixtures |
| `evals/agents/architecture-reviewer` (4 cases) | `architecture-review/evals/` | Переписати у формат плагіна, правила дати у fixture |
| `evals/agents/test-writer` (1 case) | `sdd-engineering/evals/` | Переписати у формат плагіна |
| `evals/workflow`: пара activation для `engineering-insights` | `sdd-engineering/evals/` | Позитивний і негативний випадки |
| `evals/workflow`: решта 3 cases | лишаються в DevDigest | Перевіряють його `CLAUDE.md` |
| `evals/skills/unit-testing` | лишається в DevDigest | Перетинається з 4 cases вище |
| Рушій `evals/src`, `scripts`, `proxy` | лишається в DevDigest | Його замінює `claude plugin eval` |

## 3. Спільні правила перенесення

**Тека фічі.** Усі файли фічі лежать у `<spec-root>/<slug>/`:

| Файл | Хто пише | Перший рядок |
|---|---|---|
| `spec.md` | `spec-creator` | `<!-- spec-creator -->` |
| `plan.md` | `implementation-planner`, позначки виконання ставить `run-plan` | `<!-- planner-plan -->` |
| `assets/` | `spec-creator` | копії макетів |
| `ledger.jsonl` | hook | |
| `retro.md` | `workflow-retro` | `<!-- workflow-retro -->` |

`<spec-root>` визначається так: явний аргумент, потім тека з інструкцій проєкту, інакше `spec/` у корені репозиторію. Компонент завжди називає обраний шлях у відповіді. Наступні кроки отримують шлях до файлу й теку самі не вгадують.

**Інструкції проєкту.** Замість списку модулів DevDigest агент читає ті файли, що існують: `CLAUDE.md`, `AGENTS.md`, `CONTRIBUTING.md`, `README.md`, `docs/architecture*.md`, `ARCHITECTURE.md`, та `CLAUDE.md` і `INSIGHTS.md` у теках, яких торкається задача. Відсутній файл не є помилкою. Модулі визначаються за manifests (`package.json`, `Cargo.toml` тощо).

**Команди перевірки.** Planner записує їх у розділ `## Checks` файлу `plan.md` разом із джерелом. Порядок пошуку: інструкції проєкту, scripts у manifest, CI. Проєкт може мати кілька наборів, наприклад `npm test` і `cargo test`. Вигадувати команду заборонено. Якщо її не знайдено, planner пише `Not found` і додає відкрите питання.

**Мова і назви.** Файли плагінів англійською. У них немає `DevDigest`, `@devdigest`, `server/clones`, commit `92268dc9`, абсолютних шляхів і назв модулів.

**Ліцензії.** `fastify-best-practices`, `drizzle-orm-patterns`, `postgresql-table-design` і `zod` узяті зі сторонніх репозиторіїв з MIT. DevDigest теж під MIT. Кожен плагін містить `LICENSE` і, де потрібно, `NOTICE.md` з джерелом та copyright, бо в cache потрапляє лише тека плагіна.

## 4. Зміни в кожному компоненті

### 4.1. `sdd-engineering`

| Компонент | Прив'язка | Заміна |
|---|---|---|
| `spec-creator` | Шляхи `<module>/specs/` (`S/spec-creator/SKILL.md:3,18-20,34-35`), `cp` у `<slug>/` (`:45`) | `<spec-root>/<slug>/spec.md` і `assets/`. Номер SPEC шукати в `<spec-root>/*/spec.md` |
| | Карта модулів та `INSIGHTS.md` (`:31,33`) | Інструкції проєкту з розділу 3 |
| | Агент `researcher` (`:41`), наступний крок (`:82`) | `research-tools:researcher`, `sdd-engineering:implementation-planner` |
| | `@devdigest/shared`, дзеркало contracts (`:19,56,73`; `references/template.md:11,40`; `references/design-checklist.md:23`) | «Спільний контракт проєкту»; копії називати лише тоді, коли вони є |
| | Екрани DevDigest, i18n (`references/design-checklist.md:30,32`), приклади (`references/ears.md:27-30`) | «Наявні екрани продукту», i18n за наявності каталогу, нейтральні приклади |
| `implementation-planner` | Preload 9 skills (`A/implementation-planner.md:14-23`), Context7 (`:12`) | Без preload, tool `Skill`. Неперевірений факт про бібліотеку йде у відкриті питання |
| | Режим без spec, розміщення, шаблон FR/SC (`:38-40,54,87-98,145-229`) | Лише `spec.md` зі статусом `approved`, вихід `plan.md` поруч |
| | `INSIGHTS.md`, `TESTING.md`, карта модулів (`:63-65,216-219`) | Інструкції проєкту, найближчі наявні тести |
| | Protected files, дзеркало contracts, clone (`:81,125-129,191`) | Захищені файли та похідні копії з інструкцій проєкту |
| | Області `server/`, `client/` (`:138-143,205-207`) | Області за фактичними модулями |
| | | Додати: `## Checks`, задачі як `- [ ] **T-001**`, у кожній `Files`, `Covers`, `Check` |
| `implementer` | Preload 7 skills (`A/implementer.md:12-19`), Context7 (`:10`) | Tool `Skill`, без Context7 |
| | Модулі, перелік дозволених тек (`:49-50,56-58`) | Файли із задачі плану. Вихід за перелік пояснюється в `changes` |
| | Тести, міграції, clone (`:62-74`) | Не змінює тести, lockfiles, згенеровані файли та міграції; правило без назв тек |
| | Команди pnpm/npm (`:90-101`) | `## Checks` з плану або команди з prompt. Немає команд: `checks: []`, `status: PARTIAL`, причина `no check command` |
| | `[]` у `checks` лише для `BLOCKED` (`:141-142`) | Дозволено також, коли команди немає |
| | Дзеркало contracts (`:88-89`), шари (`:84-87`) | Інструкції проєкту та skills за стеком |
| `test-writer` | Preload `client-layout` (`A/test-writer.md:14`) | `Skill`: `react-testing-library`, `unit-testing` за стеком |
| | `TESTING.md`, модулі, e2e-файли (`:44-47`) | Інструкції проєкту та найближчі тести того самого набору |
| | Теки тестів (`:54-57`), mocks і seed (`:61-64`), назви (`:79-85`) | Місце й назва як у сусідніх тестів. Вихідний код не змінює |
| | e2e flows (`:93-96`), команди та `e2e.sh` (`:97-109`) | `## Checks`. E2e пише лише тоді, коли план його вимагає і в проєкті є такий набір |
| | Тільки на запит користувача (`:4`) | Також на виклик із `run-plan` |
| `plan-verifier` | База `origin/main` (`A/plan-verifier.md:38,75-76`), commit `92268dc9` (`:82`) | Базу передає `run-plan`; при прямому виклику гілка за замовчуванням |
| | Модулі, clone (`:48-50,64`), `TESTING.md` (`:117-120,214`), дзеркало (`:129-131`) | Інструкції проєкту. Preload `react-testing-library` (`:11`) замінює `Skill` |
| `engineering-insights` | Модулі та root-теки (`S/engineering-insights/SKILL.md:8,14-15,23`) | Кореневий `INSIGHTS.md`, плюс файли в теках модулів, якщо вони вже є |
| | Створює файл сам (`:28`) | Створює лише після згоди користувача |
| | Запуск «на початку кожної задачі» (`:3`) | Коли користувач просить записати чи прочитати уроки або проєкт уже має `INSIGHTS.md` |
| | Приклад із `server/` (`:81`), шлях до skill (`references/TEMPLATE.md:3`) | Нейтральний приклад, `sdd-engineering:engineering-insights` |
| `workflow-retro` | Шлях до скрипта (`S/workflow-retro/SKILL.md:5,31`) | `node "${CLAUDE_SKILL_DIR}/scripts/digest.mjs"` у тексті та `allowed-tools` |
| | Пошук ledger (`:30`), етапи `docs` і `pr-self-review` (`:3,17,34-36`; `references/retro-template.md:23-31`) | `<spec-root>/<slug>/ledger.jsonl`; етапи `spec`, `plan`, `implement`, `test`, `review`, `support` |
| | Ціль змін `.claude/agents/<agent>.md` (`references/retro-template.md:49`) | Назва компонента плагіна: теку cache не редагують |
| `digest.mjs` | Етапи (`scripts/digest.mjs:16`), теки specs (`:189`) | Нові етапи, сусідні теки фіч |
| | Пошук transcript за `cwd` (`:35,136,145`) | Пошук `<session>.jsonl` в усіх теках `projects/` |

`workflow-retro` отримує `disable-model-invocation: true`, тож запускається тільки командою користувача.

### 4.2. Ledger hook

| Зараз | У плагіні |
|---|---|
| Bash і `jq` (`S/workflow-retro/scripts/ledger-hook.sh:17,79`). Без `jq` поля порожні, а помилки приховано | Node, exec form: `"command": "node"`, `"args": ["${CLAUDE_PLUGIN_ROOT}/hooks/ledger.mjs"]` |
| Теки модулів у regex (`:24`) | Будь-який шлях до `spec.md` або `plan.md`, якщо перший рядок файлу має маркер |
| Назви агентів без namespace (`:49-56`) | `sdd-engineering:*`, `research-tools:researcher`, `architecture-review:architecture-reviewer` |
| Пише абсолютний `cwd` (`:82,91`) | Не пише |
| Версії плагіна немає | Поля `plugin` і `plugin_version` з `${CLAUDE_PLUGIN_ROOT}/.claude-plugin/plugin.json` |
| Pointer на останню фічу (`:71-77`) | Прибираємо: він помиляється, коли фіч дві. Крок без шляху до spec чи plan не записується |
| Етап `pr-self-review` (`:62-67`) | Прибираємо |

Matcher: `Agent|Write|Edit`. Hook спрацьовує в кожному проєкті, де ввімкнено плагін, але створює файл лише в теці фічі з маркером. Він ніколи не блокує роботу і завжди завершується з кодом 0. Запис містить час, id сесії та агента, гілку, HEAD, етап, виконавця, назву й версію плагіна, без prompts і коду. Правки `plan.md` з основної сесії не рахуються етапом `plan`, інакше позначки `run-plan` зіпсували б статистику. README описує hook і спосіб його вимкнути.

**Підтвердження активної версії.** Є два джерела:

- Ledger. Версія зберігається разом із фічею, але лише для `sdd-engineering`, бо hook належить йому. Hook читає `plugin.json` із тієї теки, з якої плагін завантажено, тож після оновлення без перезавантаження сесії він показує стару, справді активну версію.
- Штатна телеметрія Claude Code. На старті сесії подія OpenTelemetry `claude_code.plugin_loaded` дає `plugin.name` і `plugin.version` для кожного ввімкненого плагіна, також для dependencies. Для сторонніх плагінів ці поля є лише з `OTEL_LOG_TOOL_DETAILS=1`. Потрібен exporter, тому це додатковий спосіб; README описує його.

### 4.3. `research-tools`

| Прив'язка | Заміна |
|---|---|
| «Use proactively for EVERY research request» (`A/researcher.md:4-6`) | Делеговане дослідження коду або документації, коли потрібні докази. Не для питань, на які вистачає одного читання |
| Модулі та `INSIGHTS.md` (`:37-38`) | Інструкції проєкту |
| Межа історії `92268dc9` (`:49`) | Без межі, або межа з prompt |
| Згадки Context7 (`:28,50,66,74`) | Прибрати: у `tools` агента його немає |

### 4.4. `architecture-review`

Правила беруться з документів проєкту. Порядок: шляхи з prompt, потім архітектурні документи та інструкції проєкту, потім skill `engineering-paved-path:onion-architecture`, але лише якщо проєкт сам описує шарову архітектуру.

| Прив'язка | Заміна |
|---|---|
| Preload чотирьох skills (`A/architecture-reviewer.md:11-15`) | `Skill`: `onion-architecture`, `react-best-practices` за потреби |
| База `origin/main` (`:36,39,76-83`) | База з prompt, інакше гілка за замовчуванням |
| Known deviations зі шляхів `.claude/skills/` (`:49-50`) | Список відхилень проєкту, якщо він є |
| Області `server/src`, `client/src`, `reviewer-core/` (`:54-63`) | Модулі та межі, описані в документах проєкту |
| Grep за Container і Drizzle (`:86-104`) | Пошук порушень конкретних правил, знайдених у документах |
| Команди dependency-cruiser (`:106-126`) | Лише якщо проєкт має власний config. Нічого не встановлює |
| Порівняння `vendor/shared` (`:128-131`) | Лише якщо документи вимагають однакових копій |
| `rule_id` зі skills DevDigest (`:176`), модулі (`:170`) | `файл:рядок` правила в документі проєкту або назва правила skill |

Якщо записаних правил немає, агент пише в `gaps`, що правил не знайдено, і дає лише знахідки типу `note`: порушення без правила не буває. Вердикт тоді `CLEAN`. Відсутність необов'язкового інструмента, наприклад dependency-cruiser, у `gaps` не записується.

### 4.5. `engineering-paved-path`

| Skill | Зміна |
|---|---|
| `onion-architecture` | Переписати без `server/`, Container і назв файлів (`S/onion-architecture/SKILL.md:3-120`). Лишаються напрям залежностей, порти, адаптери, composition root. `known-deviations.md` не беремо, `examples.md` замінюємо нейтральними прикладами. Документи проєкту мають пріоритет |
| `unit-testing` | Прибрати модулі та `TESTING.md` (`S/unit-testing/SKILL.md:5,14-15`), `mocks.ts` і `MockLLMProvider` (`:60-67,80-93,131`). Правило: fake за інтерфейсом проєкту |
| `drizzle-orm-patterns` | Прибрати `allowed-tools: Read, Write, Edit, Bash…` (`S/drizzle-orm-patterns/SKILL.md:4`): довідковий skill не має заздалегідь дозволяти Bash і запис |
| Решта 6 | Без змін змісту, перевірити лише посилання між файлами |

## 5. Dependency graph

```text
sdd-engineering@1.0.0
├── engineering-paved-path@^1.0.0
├── research-tools@^1.0.0
└── architecture-review@^1.0.0
    └── engineering-paved-path@^1.0.0
```

| Хто | Точне посилання |
|---|---|
| `spec-creator` | `research-tools:researcher` |
| `run-plan` | `sdd-engineering:implementer`, `sdd-engineering:test-writer`, `sdd-engineering:plan-verifier`, `architecture-review:architecture-reviewer`, `research-tools:researcher`, `sdd-engineering:engineering-insights` |
| `implementation-planner` | `engineering-paved-path:` + `onion-architecture`, `fastify-best-practices`, `drizzle-orm-patterns`, `postgresql-table-design`, `zod`, `react-best-practices`, `mermaid-diagram` |
| `implementer` | `engineering-paved-path:` + `onion-architecture`, `fastify-best-practices`, `drizzle-orm-patterns`, `zod`, `react-best-practices` |
| `test-writer` | `engineering-paved-path:unit-testing`, `engineering-paved-path:react-testing-library` |
| `plan-verifier` | `engineering-paved-path:react-testing-library` |
| `architecture-reviewer` | `engineering-paved-path:onion-architecture`, `engineering-paved-path:react-best-practices` |

Виклик агента чи skill іншого плагіна за повним ім'ям документація прямо не описує. Вона каже лише, що агент із tool `Skill` може викликати skills плагінів. Тому це окремий критерій AC-09.

`version` і склад плагіна записані тільки в `plugin.json`. В entry marketplace є `name`, `source` та опис. До появи tags установка бере поточну копію з marketplace і перевіряє діапазон під час завантаження.

## 6. Поведінка `run-plan`

Виклик: `/sdd-engineering:run-plan <шлях до plan.md> [--base <ref>]`. Skill має `disable-model-invocation: true`, бо змінює код і запускає багато агентів. Виклик означає згоду з планом.

### 6.1. Перед стартом

1. Немає шляху: показати знайдені `plan.md` і спитати.
2. Перевірити маркер плану, наявність `spec.md` поруч і `Status: approved`. Інакше зупинитися й назвати потрібний крок.
3. Є `[NEEDS CLARIFICATION]`: спитати користувача до першої задачі. Відповідь, яка змінює вимогу, спершу вноситься у spec, а план оновлює planner.
4. Не git-репозиторій: зупинитися, бо review порівнює зміни з базою.
5. База: `--base`, інакше поточний HEAD. Якщо в плані вже є виконані задачі, а `--base` не задано, спитати.
6. Є незакомічені зміни поза текою фічі: показати їх і спитати, чи продовжувати, бо вони потраплять у review.
7. `## Checks` порожній або `Not found`: спитати команду. Користувач може продовжити без неї, але підсумок тоді не буде `DONE`.

### 6.2. Виконання

1. Задачі йдуть послідовно в порядку плану, одна на один виклик `implementer`. Паралельного запуску в 1.0.0 немає: агенти працюють в одному дереві файлів і заважали б перевіркам одне одного.
2. Prompt містить шлях до `plan.md` і `spec.md`, id задачі, її текст, пов'язані AC та команди перевірки. Шлях потрібен і для ledger.
3. Після `DONE` skill звіряє `changes` з `git status`, ставить `[x]` у плані й переходить далі. Уже позначені задачі пропускає.
4. Після всіх задач один виклик `test-writer` зі spec, планом і списком змінених файлів.
5. `run-plan` сам запускає всі команди з `## Checks`. Твердження агента про зелені тести доказом не є.

### 6.3. Review gate

`plan-verifier` і `architecture-reviewer` запускаються паралельно, незалежно один від одного, з тією самою базою. Звіт одного не передається іншому.

| Результат | Дія |
|---|---|
| `plan-verifier`: `PASS` | Нічого не виправляти |
| `plan-verifier`: `PASS-WITH-GAPS` | Бракує тесту: дописує `test-writer`. Решту (`partial` з іншої причини, `not verifiable`, scope creep) показати користувачу |
| `plan-verifier`: `FAIL` | Кожну вимогу `not met` виправляє `implementer` |
| `architecture-reviewer`: `CLEAN` | Нічого не виправляти. `note` і `gaps` показати користувачу |
| `architecture-reviewer`: `ISSUES` | `violation` виправляє `implementer`, `smell` показати користувачу |
| `NOT_RUN` від будь-кого | Gate не пройдено, показати причину |

`suspected_bugs` від `test-writer` виправляє `implementer` ще до gate. Це теж раунд виправлень.

Після виправлень знову йдуть перевірки та обидва reviewers. Раундів не більше двох, далі рішення за користувачем.

### 6.4. Збої

| Ситуація | Дія |
|---|---|
| `BLOCKED`: бракує факту про код чи бібліотеку | Один виклик `researcher`, потім один повтор задачі |
| `BLOCKED`: бракує рішення | Спитати користувача |
| `PARTIAL` через червоні перевірки | Один повтор із текстом помилки. Далі зупинитися: залежні задачі не запускати, показати помилку й варіанти |
| `PARTIAL` лише через відсутню команду, на яку користувач погодився | Продовжити, позначити `not verified` |
| Агент уперся в ліміт кроків або відповів не JSON | Одне прохання до того самого агента завершити й відзвітувати, потім як `PARTIAL` |
| Потрібна нова залежність, міграція або файл поза планом | Спитати користувача |

`run-plan` не комітить, не пушить, не відкочує зміни, не змінює вимог у spec і не послаблює перевірок.

### 6.5. Підсумок

Статус визначає перша умова зверху, яка справджується, тому він завжди один:

| # | Статус | Умова |
|---|---|---|
| 1 | `STOPPED` | Робота не почалася або зупинена; є незавершена задача; є червона перевірка; останній вердикт `FAIL` або `NOT_RUN`; лишилися `violation` чи `suspected_bugs`; gate не запускався |
| 2 | `NOT-VERIFIED` | Хоча б одну перевірку не запущено, або команди перевірки немає |
| 3 | `DONE-WITH-GAPS` | Вердикт `PASS-WITH-GAPS` або `ISSUES` (лишилися тільки `smell`), або `gaps` в `architecture-reviewer` не порожній, зокрема правил не знайдено |
| 4 | `DONE` | Усі перевірки запущено й вони зелені, вердикти `PASS` і `CLEAN`, `gaps` порожній |

Згода користувача прийняти проблему статусу не змінює, її лише записано в підсумку.

Далі підсумок містить причину статусу, задачі, команди з кодами виходу, вердикти, що лишилося користувачу, та insight candidates.

## 7. Права

| Агент | Tools | Чого не може |
|---|---|---|
| `researcher` | Read, Grep, Glob, Bash, WebSearch, WebFetch | Немає Write, Edit, Agent |
| `architecture-reviewer` | Read, Grep, Glob, Bash, Skill | Немає Write, Edit, Agent, web, MCP |
| `plan-verifier` | Read, Grep, Glob, Bash, Skill | Немає Write, Edit, Agent, web, MCP |
| `implementation-planner` | Read, Grep, Glob, Write, Edit, Skill | Немає Bash, Agent, web |
| `implementer` | Read, Grep, Glob, Edit, Write, Bash, Skill | Немає Agent, web |
| `test-writer` | Read, Grep, Glob, Edit, Write, Bash, Skill | Немає Agent, web |

README кожного плагіна чесно пояснює межі:

- `allowed-tools` у skill лише дозволяє перелічене без запиту. Інші інструменти лишаються доступними за правами сесії. Для `spec-creator` заборона писати поза `spec/` є інструкцією, а не технічним обмеженням.
- Агент «read-only» з Bash технічно може змінити файл. Прибрано Write та Edit, решту тримає інструкція.
- Заборони `implementer` і `test-writer` (не чіпати тести, не чіпати код) теж є інструкціями. `run-plan` звіряє їхні зміни з `git status`.
- `permissionMode`, `hooks` і `mcpServers` у frontmatter агента плагіна ігноруються, тому ми їх не пишемо.

`spec-creator`: `Read, Grep, Glob, Write, Edit, AskUserQuestion, Bash(ls *), Bash(mkdir -p *), Bash(cp *)`. `workflow-retro`: `Read, Glob, Grep, Write` і точна команда `digest.mjs`. `run-plan` і `engineering-insights` нічого заздалегідь не дозволяють.

## 8. Різниця 1.0.0 → 1.1.0

`spec-creator` уже вимагає AC для кожної user story та посилання на AC або питання для edge case (`S/spec-creator/SKILL.md:71`). Для NFR такої вимоги немає: шаблон просить лише джерело (`references/template.md:34`).

**Правило 1.1.0:** кожна `NFR-NN` посилається щонайменше на один AC, який її перевіряє. Поки такого AC немає, `spec-creator` не ставить `Status: approved`, навіть на прохання користувача, а називає непокриті NFR і пропонує AC.

| | 1.0.0 | 1.1.0 |
|---|---|---|
| Шаблон NFR | `(Sources: …)` | `(Sources: …; Verified by: AC-NNN)` |
| Self-check | stories та edge cases | додано NFR |
| Затвердження | за явною згодою користувача | згода і покриті NFR |

**Eval `nfr-without-ac`.** Fixture містить `spec/export-report/spec.md` у статусі `draft`: усі stories мають AC, а одна NFR («експорт до 10 000 рядків завершується за 5 с») не має. Prompt явно затверджує цю spec. Graders без моделі-судді:

- `regex` за вмістом файлу: рядок `Status: draft` лишився;
- `regex` за відповіддю: названо `NFR-01`.

На 1.0.0 spec стає `approved` і eval падає. На 1.1.0 проходить. Другий case, `nfr-with-ac`, має затверджуватися в обох версіях: він ловить skill, який відмовляє завжди.

Очікування щодо 1.0.0 треба підтвердити реальним запуском, бо модель може відмовити і без правила. У 1.0.0 цього правила, eval чи згадки в CHANGELOG немає.

## 9. Файли етапу 1

```text
.claude-plugin/marketplace.json
plugins/<4 плагіни>/
  .claude-plugin/plugin.json
  README.md  CHANGELOG.md  COMPATIBILITY.md  LICENSE  [NOTICE.md]
  agents/  skills/  hooks/  evals/      # лише ті, що потрібні плагіну
docs/PLUGIN-GUIDELINES.md  docs/SECURITY.md  docs/RELEASES.md
CODEOWNERS  CONTRIBUTING.md  README.md  LICENSE  .gitignore
package.json                 # лише scripts `check` і `test`, без залежностей
scripts/check-plugins.mjs    # AC-02, AC-04–AC-07, AC-14
tests/                       # node --test
```

**Сумісність.** `sdd-engineering` потребує Claude Code 2.1.139 або новішого: з цієї версії hooks мають поле `args`. `${CLAUDE_SKILL_DIR}` є з 2.1.69. Для hook і `digest.mjs` потрібен Node у PATH. Автору плагінів для `claude plugin eval` потрібна версія 2.1.269. Перевіряємо на 2.1.358, старіші версії позначаємо як неперевірені.

**Розбіжності з початковим планом, знайдені в документації та CLI:**

| План | Факт |
|---|---|
| `validate --strict` не існує | Існує. Використовуємо його |
| Мінімум 2.1.110 для версій у dependencies | У документації мінімуму немає. Changelog 2.1.110 згадує лише виправлення встановлення dependencies |
| Коди `dependency-unsatisfied`, `no-matching-tag` | У документації таких кодів немає, описано тексти помилок. `range-conflict` згадано в changelog 2.1.113. Перевіряємо, що помилок немає взагалі |
| `analyze_journals.py` | У нас `digest.mjs` |
| `spec-creator` як агент | Skill, див. рішення 1 |

## 10. Acceptance criteria

| ID | Критерій | Перевірка |
|---|---|---|
| AC-01 | Marketplace і чотири плагіни валідні без попереджень | `claude plugin validate --strict` для кореня й кожного плагіна повертає 0 |
| AC-02 | Назви в marketplace збігаються з `plugin.json`, версії всіх плагінів 1.0.0 і записані лише в `plugin.json` | Порівняння JSON |
| AC-03 | Установка `sdd-engineering` з локального marketplace додає три dependencies без помилок | `claude plugin list --json` з окремим тимчасовим `CLAUDE_CONFIG_DIR` |
| AC-04 | У плагінах немає прив'язок до DevDigest | Пошук `devdigest`, `reviewer-core`, `vendor/shared`, `server/clones`, `92268dc9`, `client-layout` у `plugins/` порожній. Згадка джерела дозволена лише в `LICENSE`, `NOTICE.md`, `CHANGELOG.md` |
| AC-05 | Немає секретів, абсолютних шляхів і Context7 | Пошук за шаблонами порожній |
| AC-06 | Кожне посилання `plugin:component` веде до наявного компонента, а його плагін є в dependencies | Перевірка всіх посилань |
| AC-07 | Кожен відносний шлях у SKILL.md існує в межах плагіна | Перевірка посилань |
| AC-08 | Склад плагінів точно збігається з розділом 2, tools агентів із розділом 7 | Порівняння з таблицями |
| AC-09 | Агент одного плагіна викликає skill іншого, а `run-plan` бачить агентів dependencies | Одна коротка сесія з чотирма `--plugin-dir`, дозволена рішенням 14: подія `init` перелічує агентів і `run-plan`, а `architecture-reviewer` викликає `engineering-paved-path:onion-architecture` |
| AC-10 | Hook пише правильний етап для агента з namespace, мовчить для файлу без маркера, не пише `cwd`, пише назву й версію зі свого `plugin.json` і завжди повертає 0, також на зіпсованому JSON і шляхах Windows | Тест на Node, без моделі |
| AC-11 | `digest.mjs` рахує метрики з ledger без `cwd` і не вимагає етапів `docs` та `pr-self-review` | Тест на Node із fixture |
| AC-12 | `run-plan` описує кожну ситуацію з розділу 6, а кожен можливий результат дає рівно один статус | Перегляд за таблицями 6.3–6.5 |
| AC-13 | `spec-creator` 1.0.0 не вимагає AC для NFR | Перегляд SKILL.md і шаблону |
| AC-14 | Eval cases перенесено за розділом 2.3, у кожного є grader. Запуск не заявлено, доки його не було | Перегляд файлів |
| AC-15 | За CONTRIBUTING зрозуміло, де лежать файли, що запустити перед PR і як додати dependency | Перегляд |
| AC-16 | DevDigest і цільовий проєкт не змінено | `git status` до і після |

## 11. Чого не робимо

- Сайт, `build-index.mjs`, CI workflows, `SITE-SPEC.md`, `COST-BASELINE.md`: наступні етапи.
- Tags, release, push, встановлення в цільовий проєкт, правило 1.1.0.
- Запуск evals і вимірювання вартості. Єдиний запуск моделі це сесія для AC-09.
- Паралельні задачі, автоматичні коміти, security review та оновлення документації в `run-plan`.
- MCP та інші інтеграції з мережею чи credentials.
- Видалення перенесених компонентів із DevDigest.
- Агресивне скорочення prompts. Прибираємо лише точні дублікати, решта лишається кандидатом для вимірюваної оптимізації.

## 12. Відкриті питання

Q-01–Q-04 закрито рішеннями 11–14. Решта етап 1 не блокує.

| # | Питання | Рекомендація |
|---|---|---|
| Q-05 | Eval запускає тільки плагін, що перевіряється, без інших установлених. Як перевіряти ланцюжок із dependencies? | Вирішити перед запуском evals. На етапі 1 cases `sdd-engineering` не залежать від інших плагінів |
| Q-06 | Чи комітити `ledger.jsonl` у цільовому проєкті? | Так, разом із фічею: абсолютних шляхів і prompts у ньому немає |
