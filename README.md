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
| `npm test` | Tests the rules: suggestions, stock, snack times, shopping, progress, saving, working without internet, workouts, signing in, privacy and reminders |
| `npm run db` | Updates the local database. `npm run dev` does this by itself |
| `npm run key` | Creates the key for reminders in the published app, once. Add `-- --local` for the local one |
| `npm run typecheck` | Checks types only |

`npm run dev` also starts the server, with its own database on your computer in `.wrangler/`. Nothing leaves the computer. To sign in, type any email. No email is sent, and the app fills in the code. New accounts get made-up data from `src/data/sample.ts` while developing, and the first-time setup in the published app. To see the setup while developing, open http://localhost:5173/setup.

## Server

`npm run deploy` builds the app, updates the published database and publishes. It prints the address.

One Cloudflare Worker serves the app and the `/api` addresses, and keeps the data in a D1 database. In the published version it needs three secrets. Set the first two with `npx wrangler secret put`:

- `RESEND_API_KEY`: sends the sign-in codes
- `ALLOWED_EMAILS`: the emails that can sign in, separated by commas. Without it, nobody can.
- `VAPID_JWK`: the key that signs reminders. `npm run key` creates it, sends it to Cloudflare and never shows it. With a new key, every phone has to turn reminders on again.

Never put any of them in a file that goes to GitHub.

## Reminders

Every minute the server looks for snacks and water reminders that are due, with the same rules as the app (`src/data/reminders.ts`), in the time zone and language of each phone. It sends a Web Push notification, encrypted for that phone, and tries again for up to five minutes if the push service has a problem. The same reminder is never sent twice to the same phone.

On the iPhone this needs iOS 16.4 and Cacho opened from the Home Screen. Tapping a reminder opens its suggestion. The `reminders` table records when each one was due, sent and received, for 30 days.

`npm run dev` does not run the check every minute. To run it once, open http://localhost:5173/cdn-cgi/handler/scheduled.

## Without internet

In the published app, `public/sw.js` keeps the page and all its files on the phone, and replaces them when a new version has arrived whole. `src/state/local.ts` keeps the data and the changes that still have to be sent. If another device saved something in the meantime, `src/state/changes.ts` repeats the changes on top of it.

`npm run dev` does not keep the page.

## Security headers

`public/_headers` only allows the app's own scripts, and the one inside `index.html` by its hash. After changing that script, `npm test` fails until the hash is updated.

## Built with

React, TypeScript, SCSS modules, Radix (Themes and Primitives), Lucide icons, React Router, i18next, Recharts, Vite and ESLint. The server uses Cloudflare Workers and D1.

TypeScript stays on 6.0 and ESLint on 9, because typescript-eslint and eslint-plugin-jsx-a11y do not support newer versions yet. The Cloudflare plugin for Vite stays on version 1, because version 2 no longer reads `wrangler.jsonc`.

## Styles

- `src/styles/_foundations.scss`: raw colours. Only the tokens file may use them.
- `src/styles/_tokens.scss`: semantic tokens, such as `--primary` and `--accent`. Components use these.
- `src/styles/_radix-theme.scss`: points the Radix theme at the tokens.
- `src/styles/radix.css`: loads Radix in its own CSS layer, so Cacho styles always win.

Radix calls its main colour "accent". In Cacho that is brown. The yellow `--accent` marks what is next, on or selected.

The dark theme is the second block in `_tokens.scss`. Components use the same tokens in both themes, so they need no dark styles of their own.

## Texts

The texts are in `src/i18n/en.ts` and `src/i18n/pt.ts`, with i18next. TypeScript reports a text that is missing in Portuguese. Reminders use them too. The texts of the sign-in email are in `worker/email.ts`.

## Folders

- `src/`: the app
- `worker/`: the server, and the changes to its database in `worker/migrations`
- `public/sw.js`: opens the app without internet, and shows reminders while it is closed
- `scripts/`: creates the key for reminders
