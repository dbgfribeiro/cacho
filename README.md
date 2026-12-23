# Cacho

A web app for the iPhone that reminds people to eat between meals, and suggests snacks they already have where they are.

## Run it

You need Node.js 22.19 or later.

```bash
npm install
npm run dev
```

The app opens at http://localhost:5173. In development, http://localhost:5173/components shows every component in every state.

| Command | What it does |
| --- | --- |
| `npm run dev` | Runs the app and updates it as you edit |
| `npm run build` | Checks types and builds the app into `dist/` |
| `npm run lint` | Checks the code with ESLint, including accessibility and React rules |
| `npm test` | Tests the rules: suggestions, stock, snack times, shopping and progress |
| `npm run typecheck` | Checks types only |

The screens use made-up data from `src/data/sample.ts`. Changes are lost when the page reloads, because there is no server yet.

## Built with

React, TypeScript, SCSS modules, Radix (Themes and Primitives), Lucide icons, React Router, Recharts, Vite and ESLint.

TypeScript stays on 6.0 and ESLint on 9, because typescript-eslint and eslint-plugin-jsx-a11y do not support newer versions yet.

## Styles

- `src/styles/_foundations.scss`: raw colours. Only the tokens file may use them.
- `src/styles/_tokens.scss`: semantic tokens, such as `--primary` and `--accent`. Components use these.
- `src/styles/_radix-theme.scss`: points the Radix theme at the tokens.
- `src/styles/radix.css`: loads Radix in its own CSS layer, so Cacho styles always win.

Radix calls its main colour "accent". In Cacho that is brown. The yellow `--accent` marks what to eat next and nothing else.

## Folders

- `src/`: the app
- `design-system/`: the approved design, logo and icons
- `wireframes/`: the first clickable wireframes, kept for reference. They still suggest lunch and dinner, which the app no longer does

## Documents

[Decisions](DECISIONS.md), [tasks](TASKS.md), [golden path](GOLDEN_PATH.md) and [user flows](USER_FLOWS.md).
