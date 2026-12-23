const texts = {
  en: (code: string) => ({
    subject: `${code} is your Cacho code`,
    text: `Your code is ${code}. It works for 10 minutes.\n\nIf you didn't try to sign in to Cacho, you can ignore this email.`,
  }),
  pt: (code: string) => ({
    subject: `${code} é o teu código do Cacho`,
    text: `O teu código é ${code}. Funciona durante 10 minutos.\n\nSe não tentaste entrar no Cacho, ignora este email.`,
  }),
};
export type Language = keyof typeof texts;

/** Sends the sign-in code. To change the email service, change only this file. */
export async function sendCode(env: Env, to: string, code: string, language: Language) {
  if (!env.RESEND_API_KEY) {
    if (!import.meta.env.DEV) throw new Error('RESEND_API_KEY is not set');
    console.log(`Sign-in code: ${code}`);
    return;
  }
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      // Resend's own address needs no domain, but only reaches the email of the Resend account.
      from: 'Cacho <onboarding@resend.dev>',
      to,
      ...texts[language](code),
    }),
  });
  if (!response.ok) throw new Error(`Resend answered ${String(response.status)}: ${await response.text()}`);
}
