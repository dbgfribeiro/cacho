<p align="center">
  <img src="docs/banner.png" alt="Cacho. Want to gain weight, but can’t? What matters most is eating enough. Three phone screens show the day, a suggestion of toast with scrambled egg and how to make it, and the progress page." width="100%">
</p>

# Cacho

Gaining weight is hard when you don't eat enough, day after day. Training helps, but the snacks between meals are easy to forget, and it's not always clear what to have.

Cacho is a web app that helps with that. It reminds you at snack time and suggests something you already have where you are.

It runs from the iPhone Home Screen or the Mac Dock, in Portuguese and English, with a light and a dark theme.

## What it does

- **Snacks:** plans a morning and an afternoon snack around breakfast, lunch and dinner, and a light evening one for those who want it. The times can be changed.
- **Spaces:** keeps a list of the food and the equipment at home, at the office or anywhere else, and suggests only what can be made there. No blender at the office means no milkshakes at the office.
- **Suggestions:** an AI turns that food into simple snacks, such as scrambled eggs on toast or porridge with banana, and says how to make them and how long it takes. When something has run out, it gives another idea and adds the food to the shopping list.
- **Reminders:** sends a notification when a snack or water is due. Tapping it opens the suggestion.
- **iPhone widget:** shows the next snack and today's water on the Home Screen, through the free Scriptable app. Settings > iPhone widget explains how to add it.
- **Water, workouts and weight:** light tracking, with charts and an optional weight goal. When the weight stays the same for a few weeks, Cacho offers more food. When it goes down, it suggests talking to a health professional.
- **Offline:** opens and works without a connection, and sends the changes later.

## Stack

| Part | Built with |
| --- | --- |
| App | React 19, TypeScript, React Router, Vite |
| Interface | SCSS modules, Radix, Lucide icons, Recharts |
| Languages | i18next |
| Server | Cloudflare Workers |
| Database | Cloudflare D1 (SQLite) |
| AI | Cloudflare Workers AI, with Gemma 4 and Mistral Small as the fallback |
| Notifications | Web Push, signed and encrypted with Web Crypto |
| Sign-in emails | Resend |
| Tests and checks | Vitest, ESLint |

## How it fits together

```mermaid
flowchart LR
  app["App on the phone"] <-->|"data and sign-in"| worker["Cloudflare Worker"]
  worker <--> db[("D1 database")]
  worker <-->|"foods and equipment"| ai["Workers AI"]
  worker -->|"sign-in code"| email["Resend"]
  clock["Every minute"] --> worker
  worker -->|"reminder"| push["Web Push"] --> app
```

One Worker serves the app and its API. The app keeps a copy of the data on the phone, so it opens straight away.

## How suggestions work

1. **AI says what to make.** When a space gets a new food, or its equipment changes, the server asks a model for simple things to prepare, such as scrambled eggs on toast. The model can only use the foods and the equipment of that space, such as a stove or a blender, and the answer is checked. It also says how long each one takes and how to make it, in one or two sentences. That text is left out when it names other equipment or another food from the list.
2. **Rules fill in the rest.** The app reads what each food is from its name, in Portuguese or English, and matches it with about 40 combinations. Cheese, bread or butter are never suggested on their own, not even by the AI.
3. **The order changes.** Snacks with more energy, such as those with nuts, cheese or eggs, go first, without counting calories. The morning snack is lighter than the afternoon one, which can come with something to add. What was eaten in the last three days goes further down the list.
4. **The answer is saved.** It works offline and in reminders. If the AI is unavailable, the rules are enough.

Daily limits keep the AI inside Cloudflare's free allowance.

The app explains this in Settings > How it works, with what the AI gets, what can go wrong and the sources behind the idea. Cacho does not know about allergies, and it does not replace a doctor or dietitian.

## Reminders

Every minute, the server looks for what is due in each phone's time zone and language, using the same rules as the app. If the push service has a problem, it tries again for up to five minutes. It never sends the same reminder twice to a phone.

On the iPhone, reminders need iOS 16.4 or later and Cacho added to the Home Screen.

## iPhone widget

Web apps cannot have widgets on the iPhone, so this one is a script for [Scriptable](https://scriptable.app), in [cacho.js](src/widget/cacho.js). It asks the server what to show, with a key created in Settings. The key only reads the next snack and the water. It stays in the iPhone's Keychain, the server keeps only its hash, and it can be removed at any time. The widget has no buttons, and iOS decides when it updates.

## Privacy

- Sign-in uses a code sent by email, so there are no passwords. Only emails on a private list can enter.
- The AI gets the names of the foods and the equipment, without the email, the weight or anything else.
- Everyone can download their data or delete their account in Settings.
- Keys are stored as Cloudflare secrets, outside the repository.

## Folders

| Folder | What is there |
| --- | --- |
| `src/screens`, `src/components` | The interface |
| `src/data` | The rules: suggestions, snack times, reminders and progress |
| `src/state` | Data on the phone, saving and working offline |
| `src/widget` | The script for the iPhone widget |
| `src/i18n` | The texts in Portuguese and English |
| `src/styles` | Colours and other design tokens, for both themes |
| `worker` | The server, with the database changes in `worker/migrations` |

## Licence

Cacho is a personal prototype. The code is here to read, but it is not open source: all rights are reserved. See [LICENSE](LICENSE).

The Familjen Grotesk font has its own licence, in [OFL.txt](src/styles/fonts/OFL.txt).
