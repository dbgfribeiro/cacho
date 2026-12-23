import { useState } from 'react';
import { Button } from '../components/Button';
import { Field } from '../components/Field';
import { ApiError, requestCode, signIn } from '../state/api';
import { StartScreen } from './StartScreen';

const OFFLINE = "That didn't work. Check your connection and try again.";

/** Two steps: the email, then the code that was sent to it. */
export function SignInScreen({ onDone }: { onDone: () => Promise<void> }) {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [error, setError] = useState<string>();
  const [note, setNote] = useState<string>();
  const [busy, setBusy] = useState(false);

  /** Runs one request at a time and shows the message for the answer it got. */
  const attempt = async (action: () => Promise<void>, messages: Record<number, string>) => {
    setBusy(true);
    setError(undefined);
    setNote(undefined);
    try {
      await action();
    } catch (problem) {
      setError((problem instanceof ApiError ? messages[problem.status] : undefined) ?? OFFLINE);
    }
    setBusy(false);
  };

  const send = (again: boolean) =>
    attempt(
      async () => {
        const localCode = await requestCode(email.trim());
        setStep('code');
        setCode(localCode ?? '');
        if (again) setNote('If a minute has passed, a new code is on its way.');
      },
      { 400: 'Type your full email, such as ana@example.com', 429: 'You asked for 5 codes. Try again in an hour.' },
    );

  if (step === 'email')
    return (
      <StartScreen title="Sign in">
        <p>Type your email and Cacho sends you a code.</p>
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            void send(false);
          }}
        >
          <Field type="email" label="Email" value={email} onChange={setEmail} error={error} />
          <Button type="submit" disabled={busy}>
            Send me a code
          </Button>
        </form>
      </StartScreen>
    );

  return (
    <StartScreen title="Type your code">
      <p>If {email.trim()} can use Cacho, a code arrives in the next minute. It works for 10 minutes.</p>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void attempt(
            async () => {
              await signIn(email.trim(), code);
              await onDone();
            },
            { 400: 'The code has 6 numbers', 401: "That code didn't work. Check it, or ask for a new one." },
          );
        }}
      >
        <Field type="code" label="Code" value={code} onChange={setCode} error={error} hint={note} />
        <Button type="submit" disabled={busy}>
          Sign in
        </Button>
        <Button kind="soft" disabled={busy} onClick={() => void send(true)}>
          Send a new code
        </Button>
        <Button
          kind="soft"
          disabled={busy}
          onClick={() => {
            setStep('email');
            setError(undefined);
            setNote(undefined);
          }}
        >
          Use another email
        </Button>
      </form>
    </StartScreen>
  );
}
