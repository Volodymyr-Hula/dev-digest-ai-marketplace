# Design analysis checklist

Walk every screen and every interactive element through these questions. Each "not shown" / "not clear" becomes a finding `D-NN`.

## States (gap / corner case)
- Loading: first load, refetch, slow network (> 2 s).
- Empty: no data yet, filtered to nothing, feature not configured (a missing key or permission).
- Error: request failed, partial failure (some items loaded), validation error, conflict / stale data.
- Long content: very long names / paths / text, many items (pagination, virtualisation, truncation + full value on hover).
- Concurrency: a background run changes the data while the screen is open; two tabs; a repeated click on the same action.
- Lifecycle: a run in progress, cancelled, failed; an entity deleted while viewed.

## Interactions (gap / UX)
- Every control: what happens on click, what is disabled when, what feedback the user gets.
- Destructive or irreversible actions: confirmation, undo.
- Keyboard: focus order, shortcuts, Escape closes overlays.
- Navigation: deep link / URL state, back button, where the user lands after the action.
- Screens or transitions the flow implies but the design omits.

## Data (contract)
For every value shown or sent:
- Which module produces it (route, database, library, external service) and which consumes it.
- Does an existing contract already carry it? If not: new field, new route or derived on the client?
- Units, formats, time zones, sort order, nullability ("—" vs hidden).
- Is it untrusted (comes from a user, another system or an LLM)? Where is it rendered (escaping, Markdown, links)?

## UX
- Can the user's main task be done in fewer steps or with less reading?
- Is the most important information first; is noise collapsible?
- Consistency with the product's existing screens (colours, counters, panels).
- Accessibility: contrast, text alternatives, information not carried by colour alone.
- i18n: where the project has a message catalogue, every string comes from it; no text baked into images.
