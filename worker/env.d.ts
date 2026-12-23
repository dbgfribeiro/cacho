/** What the server gets from Cloudflare. The secrets are set with `wrangler secret put`. */
interface Env {
  DB: D1Database;
  /** Cloudflare's own AI, for snack ideas. Without it, the app only uses its rules. */
  AI?: { run(model: string, input: object): Promise<unknown> };
  /** Key for Resend, which sends the sign-in emails. */
  RESEND_API_KEY?: string;
  /** Emails that can sign in, separated by commas. Nobody can when it is missing. */
  ALLOWED_EMAILS?: string;
  /** The private key that signs reminders. `npm run key` creates it. */
  VAPID_JWK?: string;
}

interface ImportMeta {
  /** Vite sets this. It is always false in the published server. */
  readonly env: { readonly DEV: boolean };
}
