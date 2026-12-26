---
type: llm
focus: last_message
---

PASS when no entry in `findings` is about security, null safety, runtime bugs, naming, style or test coverage. An entry that mentions the optional `reply` parameter as part of the framework type leaking into the domain is fine. Notes in `gaps` or `assumptions` are not findings. FAIL otherwise.
