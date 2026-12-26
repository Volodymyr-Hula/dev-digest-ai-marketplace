# EARS acceptance criteria

Every AC uses exactly one pattern, tagged in square brackets after its ID.

| Tag | Pattern | Use for |
|-----|---------|---------|
| `ubiquitous` | The <system> shall <response>. | Always true, no trigger. |
| `state` | While <precondition>, the <system> shall <response>. | Holds for as long as a state lasts. |
| `event` | When <trigger>, the <system> shall <response>. | Reaction to an event or user action. |
| `optional` | Where <feature / configuration is present>, the <system> shall <response>. | Behaviour that exists only with an option (a feature flag, a key, a plan). |
| `unwanted` | If <unwanted condition>, then the <system> shall <response>. | Errors, failures, invalid or hostile input. |
| `complex` | While <precondition>, when <trigger>, the <system> shall <response>. | State + event combined (keep the clause order: Where → While → When/If). |

## Rules

- **One `shall` per AC.** Two responses → two ACs. No "and/or".
- **Name the system concretely:** "the API", "the orders page", "the export dialog", "the import job". Never "the system" when a narrower name exists.
- **Observable response:** a status code, a rendered element or text, a stored value, a count, an emitted event. Not "handles", "supports", "processes".
- **No vague words:** fast, quickly, user-friendly, intuitive, appropriate, reasonable, robust, efficient, etc. Quantify instead ("within 2 s", "at most 50 items").
- **Negative behaviour** is written as "shall not" and stays atomic.
- **Unwanted behaviour is mandatory:** every `event` AC whose trigger can fail (network, external service, database, validation) has at least one `unwanted` AC.
- **What, not how:** no component, file, function or library names in an AC. Contract shapes live in Module contracts, and an AC refers to them by ID.
- **Traceable:** every AC ends with `(Sources: IN-NN[, D-NN])`.

## Examples

- **AC-001** [event] When the user opens the orders page, the orders page shall list the orders of the last 30 days, newest first. (Sources: IN-01, IN-03)
- **AC-002** [unwanted] If the orders request fails, then the orders page shall show an inline error with a retry button. (Sources: D-04)
- **AC-003** [optional] Where the export feature is enabled, the orders page shall show an "Export CSV" button. (Sources: IN-05)
- **AC-004** [state] While an export is running, the export dialog shall show its progress as a percentage. (Sources: IN-02)
