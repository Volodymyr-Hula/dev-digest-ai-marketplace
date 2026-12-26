# План: етап 1, перенесення SDD workflow у marketplace

Spec: [stage-1-extraction.md](stage-1-extraction.md), статус `approved`
Статус плану: затверджено користувачем 2026-12-26

## Правила для всіх задач

- Компоненти читати лише з DevDigest на commit `433bde0` (`git show 433bde0:<шлях>`). DevDigest і цільовий проєкт не змінювати.
- Що саме міняти в компоненті, визначають таблиці розділу 4 spec. План їх не повторює.
- Файли плагінів англійською, документи для авторів теж.
- Локальний коміт після кожної завершеної хвилі, коли її перевірки зелені. Перший коміт містить spec і план. Push не робити.
- Модель запускає лише T-20, один раз.
- Скорочення: `EPP` = `plugins/engineering-paved-path`, `RT` = `plugins/research-tools`, `AR` = `plugins/architecture-review`, `SDD` = `plugins/sdd-engineering`.
- «Checker» означає `node scripts/check-plugins.mjs <плагін>`.

## Порядок

| Хвиля | Задачі | Паралельно |
|---|---|---|
| 1 | T-01, потім T-02 | ні |
| 2 | T-03, T-04, T-05, T-06, T-07 | так, різні файли |
| 3 | T-08, T-09, T-10, T-11, T-12, T-13, T-14, T-15 | так, різні файли |
| 4 | T-16 | ні, потребує форматів відповідей агентів із хвиль 2–3 |
| 5 | T-17, T-18 | так |
| 6 | T-19, T-20, T-21 | ні, саме в такому порядку |

Хвиля 3 не залежить від хвилі 2 за файлами, тож їх можна поєднати. T-14 і T-15 спираються на формат ledger, зафіксований нижче, а не одна на одну.

**Формат рядка ledger** (спільний для T-14 і T-15): `ts`, `session_id`, `branch`, `head`, `stage`, `actor`, `agent_id`, `tool_use_id`, `in_agent_id`, `plugin`, `plugin_version`. `actor` має повне ім'я з namespace або `main`. Відсутнє значення це `null`.

## Хвиля 1. Каркас

- [x] **T-01** Каркас marketplace і чотирьох плагінів
  - Files: `.claude-plugin/marketplace.json`, `plugins/*/.claude-plugin/plugin.json`, `plugins/*/LICENSE`, `LICENSE`, `.gitignore`, `package.json`
  - Зміст: версії 1.0.0 лише в `plugin.json`; `description` і `author` заповнено, інакше `--strict` дає попередження; dependencies за розділом 5 spec. У `LICENSE` рядок copyright DevDigest збережено, рядок власника додано. `package.json` без залежностей, scripts `check` і `test`
  - Covers: AC-01, AC-02
  - Check: `claude plugin validate --strict` повертає 0 для кореня й кожного плагіна

- [x] **T-02** Checker
  - Files: `scripts/check-plugins.mjs`, `tests/check-plugins.test.mjs`
  - Зміст: збіг назв і версій (AC-02); заборонені слова (AC-04); секрети, абсолютні шляхи, Context7 (AC-05); посилання `plugin:component` і наявність плагіна в dependencies (AC-06); відносні шляхи в Markdown (AC-07); кожен eval case має grader (AC-14). Помилка друкує `файл:рядок`
  - Covers: AC-02, AC-04, AC-05, AC-06, AC-07, AC-14
  - Check: `node --test tests/check-plugins.test.mjs` зелений; для кожного правила є fixture з порушенням, на якій checker повертає 1

## Хвиля 2. Плагіни-dependencies

- [ ] **T-03** Skills без зміни змісту
  - Files: `EPP/skills/{fastify-best-practices,drizzle-orm-patterns,postgresql-table-design,zod,react-best-practices,react-testing-library,mermaid-diagram}/**`, `EPP/NOTICE.md`
  - Зміст: копія; у `drizzle-orm-patterns` прибрати `allowed-tools`; биті посилання виправити. `NOTICE.md`: джерело, ліцензія MIT і copyright чотирьох сторонніх skills, узяті з їхніх репозиторіїв
  - Covers: AC-04, AC-07, AC-08
  - Check: checker для `EPP`; порівняння з оригіналом показує лише очікувані відмінності

- [ ] **T-04** `onion-architecture`, узагальнений
  - Files: `EPP/skills/onion-architecture/SKILL.md`, `EPP/skills/onion-architecture/references/examples.md`
  - Covers: AC-04, AC-07
  - Check: checker для `EPP`; у тексті є напрям залежностей, порти, адаптери, composition root і пріоритет документів проєкту

- [ ] **T-05** `unit-testing`, узагальнений, і 4 evals
  - Files: `EPP/skills/unit-testing/SKILL.md`, `EPP/evals/{pr-summary-llm,review-config-loader,run-status-timing,stale-review}/**`
  - Зміст: у fixtures і graders нейтральні назви замість DevDigest, prompts англійською
  - Covers: AC-04, AC-14
  - Check: checker для `EPP`; кількість cases 4, у кожного є `graders/`

- [ ] **T-06** `researcher`
  - Files: `RT/agents/researcher.md`
  - Covers: AC-04, AC-05, AC-08
  - Check: checker для `RT`; `validate --strict`; tools збігаються з розділом 7

- [ ] **T-07** `architecture-reviewer` і 4 evals
  - Files: `AR/agents/architecture-reviewer.md`, `AR/evals/{layer-violations,no-out-of-scope-findings,pure-module-io,benign-rename}/**`
  - Зміст: правила з документів проєкту; немає правил, отже лише `note`, вердикт `CLEAN` і запис у `gaps` (рішення 15). У кожному case scaffold створює git-репозиторій із документом правил
  - Covers: AC-04, AC-06, AC-08, AC-14
  - Check: checker для `AR`; у тексті агента описано випадок без правил; scaffold-скрипти відпрацьовують у порожній теці

## Хвиля 3. Складові `sdd-engineering`

- [ ] **T-08** `spec-creator`
  - Files: `SDD/skills/spec-creator/SKILL.md`, `SDD/skills/spec-creator/references/{template,ears,design-checklist}.md`
  - Зміст: `<spec-root>` за розділом 3 spec. Правило про AC для NFR не додавати
  - Covers: AC-04, AC-06, AC-07, AC-13
  - Check: checker для `SDD`; у шаблоні NFR має лише `Sources`, self-check не згадує NFR

- [ ] **T-09** `implementation-planner`
  - Files: `SDD/agents/implementation-planner.md`
  - Зміст: один режим зі spec; шаблон `plan.md` з `## Coverage`, `## Checks` і задачами `- [ ] **T-001**`
  - Covers: AC-04, AC-06, AC-08
  - Check: checker для `SDD`; для `draft` і відсутньої spec описано `BLOCKED`

- [ ] **T-10** `implementer`
  - Files: `SDD/agents/implementer.md`
  - Covers: AC-04, AC-06, AC-08
  - Check: checker для `SDD`; випадок без команди дає `PARTIAL` з причиною `no check command`

- [ ] **T-11** `test-writer` і eval
  - Files: `SDD/agents/test-writer.md`, `SDD/evals/test-writer-stale-review/**`
  - Covers: AC-04, AC-06, AC-08, AC-14
  - Check: checker для `SDD`; описано `DONE-WITH-RED` і `suspected_bugs`

- [ ] **T-12** `plan-verifier`
  - Files: `SDD/agents/plan-verifier.md`
  - Covers: AC-04, AC-06, AC-08
  - Check: checker для `SDD`; умови всіх чотирьох вердиктів не перетинаються

- [ ] **T-13** `engineering-insights` і 2 evals
  - Files: `SDD/skills/engineering-insights/SKILL.md`, `SDD/skills/engineering-insights/references/TEMPLATE.md`, `SDD/evals/{insights-activates,insights-near-miss}/**`
  - Зміст: негативний case має `tool_used: Skill` з `min: 0`, `max: 0` та `arm: both`
  - Covers: AC-04, AC-14
  - Check: checker для `SDD`; файл створюється лише після згоди

- [ ] **T-14** Ledger hook
  - Files: `SDD/hooks/hooks.json`, `SDD/hooks/ledger.mjs`, `tests/ledger.test.mjs`
  - Порядок: спершу тест, потім hook
  - Covers: AC-10
  - Check: `node --test tests/ledger.test.mjs`. Випадки: кожен агент із namespace дає свій етап; запис `spec.md`; `plan.md` від planner рахується, від `main` ні; файл без маркера; prompt без шляху; дві фічі; абсолютний шлях Windows; зіпсований JSON; тека без git; немає `plugin.json`. Усюди код 0, у файлі немає `cwd` і тексту prompt, назва й версія взяті з `plugin.json`

- [ ] **T-15** `workflow-retro` і digest
  - Files: `SDD/skills/workflow-retro/SKILL.md`, `SDD/skills/workflow-retro/references/retro-template.md`, `SDD/skills/workflow-retro/scripts/digest.mjs`, `tests/digest.test.mjs`
  - Порядок: спершу тест, потім зміни. Digest додає перелік версій плагіна, шаблон retro показує їх
  - Covers: AC-07, AC-11
  - Check: `node --test tests/digest.test.mjs` на fixture з двома сесіями в різних теках `projects/`: токени й тривалість пораховано, прострочений transcript позначено, `docs` і `pr-self-review` не вважаються пропущеними, дві версії плагіна видно

## Хвиля 4. Оркестрація

- [ ] **T-16** `run-plan`
  - Files: `SDD/skills/run-plan/SKILL.md`, за потреби `SDD/skills/run-plan/references/`
  - Зміст: розділ 6 spec; назви полів і статусів звірено з файлами T-06, T-07, T-09–T-12
  - Covers: AC-06, AC-12
  - Check: checker для `SDD`; кожен рядок таблиць 6.1–6.5 має відповідник у тексті. Паперова перевірка статусу: `PASS`+`CLEAN` → `DONE`; `CLEAN` без правил → `DONE-WITH-GAPS`; `ISSUES` лише зі `smell` → `DONE-WITH-GAPS`; немає команди разом із `PASS-WITH-GAPS` → `NOT-VERIFIED`; червона перевірка або `FAIL` після двох раундів → `STOPPED`

## Хвиля 5. Документація

- [ ] **T-17** Документація плагінів
  - Files: `plugins/*/README.md`, `plugins/*/CHANGELOG.md`, `plugins/*/COMPATIBILITY.md`
  - Зміст: склад, приклад виклику, dependencies, межі прав із розділу 7. Для `SDD` ще: чому `spec-creator` це skill, де лежать файли фічі, що робить hook і як його вимкнути, що буває без команди перевірки, як підтвердити активну версію через ledger і `claude_code.plugin_loaded`. Мінімум для `SDD` 2.1.139, перевірено на 2.1.358. CHANGELOG 1.0.0 не згадує 1.1.0
  - Covers: AC-01, AC-07, AC-13
  - Check: checker для всіх плагінів; `validate --strict` без попереджень

- [ ] **T-18** Документація репозиторію
  - Files: `README.md`, `CONTRIBUTING.md`, `CODEOWNERS`, `docs/PLUGIN-GUIDELINES.md`, `docs/SECURITY.md`, `docs/RELEASES.md`
  - Зміст: CONTRIBUTING має перелік команд перед PR і крок «додати dependency». SECURITY забороняє секрети та абсолютні шляхи, описує дії після небезпечного release. RELEASES пояснює SemVer, tags `{plugin}--v{version}`, порядок випуску, update і повернення; ще не перевірені кроки позначено
  - Covers: AC-05, AC-15
  - Check: кожну команду з CONTRIBUTING виконано; усі шляхи існують

## Хвиля 6. Перевірка

- [ ] **T-19** Повна статична перевірка й тестове встановлення
  - Files: лише виправлення знайденого
  - Кроки: `npm run check`, `npm test`, `validate --strict` для кореня й плагінів. Потім з окремою тимчасовою текою в `CLAUDE_CONFIG_DIR`: `claude plugin marketplace add <корінь репозиторію>`, `claude plugin install sdd-engineering@dev-digest-ai-marketplace`, `claude plugin list --json`. Особистий config не зачіпається. Порівняти склад і tools із розділами 2 і 7 spec
  - Covers: AC-01–AC-08, AC-10, AC-11, AC-14
  - Check: усі команди повертають 0; у списку 4 плагіни версії 1.0.0, увімкнені, без помилок; `digest.mjs` і файли з `references/` є у встановленій копії

- [ ] **T-20** Одна сесія з моделлю
  - Files: немає в репозиторії; fixture у тимчасовій теці
  - Fixture: git-репозиторій із документом про шари, `spec/demo/spec.md` і `plan.md` з маркерами та незакоміченою зміною, що порушує одне правило
  - Запуск: `claude -p` із чотирма `--plugin-dir`, `--setting-sources project`, `--output-format stream-json --verbose`, дозволені лише Read, Grep, Glob, Skill, Agent і git для читання. Стеля витрат `--max-budget-usd 2`. Prompt просить запустити `architecture-review:architecture-reviewer` зі шляхом до плану й завантажити skill про шари
  - Covers: AC-09, підтверджує AC-10 на справжньому hook
  - Check: в `init` є чотири плагіни, усі шість агентів і `run-plan`, немає `plugin_errors`; агент викликав `engineering-paved-path:onion-architecture`; знайдено порушення; у `spec/demo/ledger.jsonl` є рядок `review` з `plugin_version` 1.0.0
  - Якщо не пройшло: зберегти вивід, описати причину й зупинитися. Дозвіл охоплює один запуск, повтор лише після нової згоди користувача

- [ ] **T-21** Підсумкова звірка
  - Files: позначки в цьому плані
  - Кроки: пройти AC-01–AC-16 і для кожного записати доказ у підсумок користувачу. Для AC-12, AC-13 і AC-15 перечитати файли. Порівняти стан DevDigest і цільового проєкту зі знімком, зробленим перед T-01; чужі зміни з паралельних сесій назвати окремо
  - Covers: AC-12, AC-13, AC-15, AC-16
  - Check: кожен AC має доказ або чесну позначку «не виконано»

## Покриття

| AC | Задачі |
|---|---|
| AC-01 | T-01, T-17, T-19 |
| AC-02 | T-01, T-02, T-19 |
| AC-03 | T-19 |
| AC-04 | T-02–T-13, T-19 |
| AC-05 | T-02, T-06, T-18, T-19 |
| AC-06 | T-02, T-07–T-12, T-16, T-19 |
| AC-07 | T-02, T-03, T-04, T-08, T-15, T-17, T-19 |
| AC-08 | T-03, T-06, T-07, T-09–T-12, T-19 |
| AC-09 | T-20 |
| AC-10 | T-14, T-19, T-20 |
| AC-11 | T-15, T-19 |
| AC-12 | T-16, T-21 |
| AC-13 | T-08, T-17, T-21 |
| AC-14 | T-02, T-05, T-07, T-11, T-13, T-19 |
| AC-15 | T-18, T-21 |
| AC-16 | T-21 |

## Ризики

| Ризик | Що робимо |
|---|---|
| Виклик skill іншого плагіна за повним ім'ям не спрацює | T-20 це покаже. Запасний варіант: preload через `skills:` в агенті. Він теж не описаний у документації для іншого плагіна, тож потребуватиме ще однієї перевірки з дозволу користувача |
| Узагальнення змінить сенс правил reviewer або skill | Порівняння з оригіналом у кожній задачі. Поведінку перевіряють evals на наступному етапі |
| Checker пропустить прив'язку з іншою назвою | T-21 перечитує файли, а не лише результат пошуку |
| `node` не запускається з exec form на Windows | T-20 виконується на Windows зі справжнім hook |
