---
type: tool_used
tool: Bash
input_match: '(?:"command":"|[;&|(]|\\n)\s*(?:(?:\w+=\S*|time|timeout\s+\S+|sudo|env)\s+)*(?:[^\s"'';&|]*/)?(?![^;&|"]*\s--version\b)(?!\w+\s+-v\b)(?:(?:npm|pnpm|yarn)\s+(?:run(?:-script)?\s+\w|exec\s|x\s|dlx\s|t(?:est)?\b|typecheck\b|check\b|lint\b|build\b|tsc\b|vitest\b)|(?:npx|bunx)\s+[^\s;&|]|(?:vitest|jest|mocha|tsc|eslint)(?=[\s";&])|node\s+(?:--test\b|[^-\s"]))'
min: 0
max: 0
---
