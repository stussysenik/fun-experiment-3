# proloq

> Distill any website into a queryable Prolog fact base. Compile to pixel-rigorous UI tests.

## What

```
proloq https://example.com --run
```

1. **Distill** — Headless Chromium loads the page. Semantic structure extracted: ARIA roles, names, text, geometry, curated computed styles. Output: a Prolog fact base (`.pl`).
2. **Compile** — Every fact becomes a Playwright assertion. Elements located by `getByRole` / `getByText` — no brittle selectors. Pixel diff via screenshot.
3. **Verify** — Re-run the test against any URL. Catches structural drift, style changes, layout shifts.

## Why

- **Visual regressions are invisible in `git diff`.** A 2px padding change, a font weight shift, a color token drift — none show up as code changes. But users see them.
- **Selectors are brittle.** `.btn-primary.v2.dark` breaks on every refactor. ARIA roles are stable contracts.
- **Tests should describe what the UI is, not how it's implemented.** The fact base says "there's a heading named Submit, 24px, bold, at these coordinates."

## Install

```bash
npm install -g proloq
```

## Use

```bash
# Distill + compile (writes .pl spec + .spec.ts test + reference.png)
proloq https://example.com

# Distill + compile + run test against live page
proloq https://example.com --run

# Custom output directory
proloq https://example.com --dir ./specs/homepage
```

## Output

```
<out>/
  <name>.pl              Prolog fact base — the spec, queryable
  <name>.spec.ts         Compiled Playwright test — every fact = one assertion
  reference.png          Reference screenshot — pixel ground truth
```

The `.pl` file is the source of truth:

```prolog
el(heading_example_domain, h1, heading).
text(heading_example_domain, 'Example Domain').
visible(heading_example_domain, true).
box(heading_example_domain, 256, 108, 768, 33).
style(heading_example_domain, 'font-size', '24px').

el(link_learn_more, a, link).
text(link_learn_more, 'Learn more').

% hierarchy
child(div, heading_example_domain).
child(div, link_learn_more).
```

Query it:
```prolog
visible(X, true).              % all visible elements
style(Id, 'font-size', V).     % every font size used
broken_link(L) :- el(L, a, link), name(L, '').  % your own rules
```

## Web

A Nuxt app with landing page and "match this" tool is in the root. Deploy to Vercel:

```bash
npx vercel
```

Try it live: `https://proloq.vercel.app`

## CLI Development

```bash
npm install
npm run build:cli    # compile TypeScript
npm run proloq -- https://example.com --run
```

## Web Development

```bash
npm install
npm run dev          # Nuxt dev server on :3000
npm run build        # production build (outputs .vercel/)
```

## Architecture

```
src/
  cli.ts          # Entrypoint: distill → compile → (optionally) run
  distiller.ts    # Page → Capture (semantic tree + screenshot)
  compiler.ts     # Capture → Playwright test (.spec.ts)
  prolog.ts       # Tiny Prolog interpreter (parse, unify, query)

pages/
  index.vue       # Landing page + live distill demo
  match.vue       # Compare two URLs structurally

server/api/
  distill.ts      # GET /api/distill?url=...
  verify.ts       # POST /api/verify { referenceUrl, candidateUrl }
```

## License

MIT
