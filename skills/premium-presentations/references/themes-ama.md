# AMA theme

AMA is a light, instructional theme for live Q&A, workshops, and module-based
teaching. It uses a blue action cue, dark ink, compact mono labels, white
surfaces, and a dark question/closing surface. Keep one decision or question
dominant on each slide.

## Start from the native scaffold

```bash
./scripts/new-deck.sh ama my-session "Perguntas que viram decisões" 8
```

`assets/templates/ama-base.html` is the source of truth for the reusable
layouts. It includes a cover with a right-hand schedule, a module marker,
agenda cards, two-panel contrast, a semantic data table, a native setup flow,
an accessible staged question reveal, and a closing quote. Replace the
representative Portuguese copy; keep the structure and shared classes.

## Layout hooks

- `.ama-cover` + `.ama-schedule`: cover and light schedule panel. Keep 4–6
  agenda rows, with a short code and a duration on each row.
- `.ama-agenda` + `.ama-agenda-grid` + `.ama-topic-card`: module map. Use
  concrete verbs in each card rather than topic-only labels.
- `.ama-module-marker`: white module opener. Pair a compact B1 badge and left
  summary with a dark `.ama-question-list` on the right.
- `.ama-panel-slide` + `.panel`: compare a loose request with a usable
  contract. Keep both panels content-sized and label the preferred path.
- `.ama-table-slide` + `.table-scroll` + `.data-table`: use a real table with
  `<caption>`, scoped headers, and no decorative empty cells.
- `.ama-motion-slide` + `.setup-flow`: show a 3–4 step causal path. The shared
  `.reveal` runtime supplies restrained entrance motion. Use the shared AMA
  hooks `.ama-pop`, `.ama-flip`, `.ama-grow`, and (for a connected SVG path)
  `.ama-draw` with `pathLength="1"` plus `.ama-endpoint`.
- `.ama-question` + `.ama-wait` + `.ama-answer`: use the AMA staged beat. Keep
  the question on the section, the prompt in `.ama-wait`, and the answer in a
  single `.ama-answer`; right-arrow advances the answer before the next slide.
- `.ama-close`: reserve the dark closing surface for one memorable rule or
  question, not a second agenda.

## Authoring rules

- Keep `data-motion-profile="workshop"` for restrained entrance motion; respect
  `prefers-reduced-motion` and never make meaning depend on animation.
- Use `.reveal` on the slide's meaningful groups, not every word. Speaker notes
  are required and must be the last child of each section; explain the concept
  in plain language without staging cues.
- Keep tables and panels content-sized. If a slide needs more than one idea,
  split it before adding another card or paragraph.
- Do not add remote images, fonts, QR codes, or sidecar data to the template or
  preview. AMA previews are intentionally self-contained and use representative
  copy only.
