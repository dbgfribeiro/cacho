/** Sends the sign-in code. To change the email service, change only this file. */
export async function sendCode(env: Env, to: string, code: string) {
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
      subject: `${code} is your Cacho code`,
      text: `Your code is ${code}. It works for 10 minutes.\n\nIf you didn't try to sign in to Cacho, you can ignore this email.`,
    }),
  });
  if (!response.ok) throw new Error(`Resend answered ${String(response.status)}: ${await response.text()}`);
}
