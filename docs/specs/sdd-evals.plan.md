# План: evals для SDD workflow

Spec: [sdd-evals.md](sdd-evals.md), статус `approved`
Статус плану: затверджено користувачем для хвиль 1–3. Хвиля 4 чекає окремої згоди на бюджет

## Правила

- Робота в гілці `feat/sdd-evals`, для T-10 локальна `feat/nfr-ac`. Локальний коміт після кожної хвилі, push і PR лише з дозволу користувача.
- Хвилі 1–3 не викликають модель. Хвиля 4 починається після згоди користувача на суму з розділу 11 spec.
- «Заглушка» це локальний сервер, що відповідає замість API. Він перевіряє завантаження плагінів, scaffold і graders безкоштовно.
- Спільні файли, які змінюємо: `package.json` (scripts), `CONTRIBUTING.md` (команда evals), `.gitignore` (`evals/results/`, `_deps/node_modules/`). Інша гілка теж може їх міняти, тому правки мінімальні.

## Порядок

| Хвиля | Задачі | Паралельно |
|---|---|---|
| 1 | T-01, T-02, T-03 | T-01 робить користувач; T-02 і T-03 паралельно |
| 2 | T-04, потім T-05–T-10 | T-05–T-10 паралельно |
| 3 | T-11, T-12, T-13 | T-11 і T-12 паралельно, T-13 останньою |
| 4 | T-14 → T-15 → T-16 → T-17 → T-18 | ні, після кожної звірка витрат |

## Хвиля 1. Середовище й інструменти

- [x] **T-01** WSL2
  - Користувач: `wsl --install Ubuntu`, вхід у Claude Code всередині Ubuntu
  - Далі: Node 22, Claude Code тієї ж версії, `bubblewrap`, `socat`; клон репозиторію у файловій системі Ubuntu, а не на диску Windows
  - Covers: AC-03
  - Check: eval із заглушкою й дозволом на Bash стартує без відмови sandbox

- [x] **T-02** `eval-stats.mjs`
  - Files: `scripts/eval-stats.mjs`, `tests/eval-stats.test.mjs`, `tests/fixtures/eval-stats/`
  - Спершу тести. Метрики, gate, cost per successful workflow, permutation test, відмова на `plugin_errors` і `partial`. Trace зберігає поруч із результатом, бо тимчасову теку прибирають
  - Covers: AC-05
  - Check: `node --test`; числа на fixture збігаються з порахованими вручну

- [x] **T-03** `eval-ref.sh` і заглушка для тестів
  - Files: `scripts/eval-ref.sh`, `tests/helpers/fake-api.mjs`, `tests/eval-ref.test.mjs`
  - Covers: AC-06
  - Check: на двох commits із різним текстом skill завантажується правильний; `git status` і список worktree після запуску ті самі

## Хвиля 2. Cases

- [x] **T-04** Fixture й перевірки структури
  - Files: `evals/_fixture/**`, `evals/_deps/{package.json,package-lock.json}`, `scripts/check-plugins.mjs`, `tests/check-plugins.test.mjs`
  - Checker: перевіряє й кореневу `evals/`; падає, якщо в плагіні з dependencies є `evals/`, якщо case не має чотирьох плагінів або `crit-` grader
  - Covers: AC-01, AC-02, AC-03
  - Check: тести fixture й typecheck зелені; нові правила checker мають приклади з порушенням

- [x] **T-05** `spec-and-plan`, `spec-asks-first`, `plan-refuses-draft`, `smoke-spec`
  - Covers: AC-02, AC-04
- [x] **T-06** `run-plan-happy`, `run-plan-gate`, `run-plan-no-checks`, `verifier-unmet-ac`
  - Стан кожного case будує scaffold із `_fixture`
  - Covers: AC-02, AC-04
- [x] **T-07** Перенесення 7 cases етапу 1 у корінь, `crit-` префікси
  - Covers: AC-01, AC-04
- [x] **T-08** `retro-explicit`, `retro-not-on-mention`, `ignores-unrelated`
  - Covers: AC-02, AC-04
- [x] **T-09** Виправлення 4 cases `unit-testing`
  - Files: `plugins/engineering-paved-path/evals/**`
  - Covers: AC-03, AC-07
- [x] **T-10** `nfr-without-ac`, `nfr-with-ac` у гілці `feat/nfr-ac`
  - Covers: AC-09

  Check для T-05–T-10: `npm run check`; приклади доброго й поганого результату для кожного `regex` у `tests/graders.test.mjs`; прогін case із заглушкою показує чотири плагіни (для `unit-testing` один), робочий scaffold і graders без помилок читання

## Хвиля 3. Документи й безкоштовна звірка

- [x] **T-11** `docs/COST-BASELINE.md`: методика, порожня таблиця з `not measured yet`
  - Covers: AC-10
- [x] **T-12** CONTRIBUTING, `.gitignore`, `package.json`; у README двох плагінів і CHANGELOG згадка, що evals лежать у корені
  - Covers: AC-13
- [x] **T-13** Повний прогін усіх cases із заглушкою у WSL2
  - Covers: AC-01, AC-03, AC-13
  - Check: 0 помилок завантаження, scaffold і sandbox. Падіння graders тут очікувані

## Хвиля 4. Запуски з моделлю

- [x] **T-14** По одному run дешевих і середніх cases, стеля $5
  - Звірити ціну з оцінкою, з'ясувати Q-02, полагодити cases, які падають через сам case
- [x] **T-15** Решта evals, по одному run, стеля разом із T-14 $15
  - `verifier-unmet-ac`, `run-plan-happy`, `run-plan-gate`; зупинка й розбір
  - Виправлення плагіна чи case лише за згодою користувача, потім повтор cases, яких воно торкнулося. Уже чекають на повтор після змін: 4 `architecture-*`, `test-writer-stale-review`, `retro-explicit`
  - `nfr-without-ac` на 1.0.0, 1 run
  - Covers: AC-07, AC-08, AC-09
- [x] **T-16** Baseline: 1 run `spec-and-plan`, рішення щодо Q-01, потім ще 4, стеля $7
  - Лише після зеленого gate й на зафіксованому commit
  - Covers: AC-10
- [ ] **T-17** Прогін користувача в цільовому проєкті, стеля $9
  - Дати користувачу готові команди; потім розібрати ledger, transcript і `git status`
  - Covers: AC-11
- [ ] **T-18** Підсумок: gate, витрати проти оцінки, доказ для кожного AC, що лишилося невідомим
  - Covers: AC-08, AC-12

## Ризики

| Ризик | Що робимо |
|---|---|
| Sandbox у WSL2 не дає агентам git або Vitest | T-01 і T-13 перевіряють це безкоштовно, до витрат |
| Справжня ціна значно вища | Зупинка після T-14, якщо різниця більш ніж удвічі |
| Виправлення плагіна змінює baseline | Baseline міряємо останнім і прив'язуємо до commit |
| Ліміт підписки закінчиться посеред набору | Такі runs недійсні; продовжуємо після оновлення ліміту тими самими командами |
