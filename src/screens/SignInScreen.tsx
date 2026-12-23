import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/Button';
import { Field } from '../components/Field';
import { ApiError, requestCode, signIn } from '../state/api';
import { currentLanguage } from '../i18n';
import { StartScreen } from './StartScreen';

/** Two steps: the email, then the code that was sent to it. */
export function SignInScreen({ onDone }: { onDone: () => Promise<void> }) {
  const { t } = useTranslation();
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
      setError((problem instanceof ApiError ? messages[problem.status] : undefined) ?? t('common.offline'));
    }
    setBusy(false);
  };

  const send = (again: boolean) =>
    attempt(
      async () => {
        const localCode = await requestCode(email.trim(), currentLanguage());
        setStep('code');
        setCode(localCode ?? '');
        if (again) setNote(t('signIn.onItsWay'));
      },
      { 400: t('signIn.badEmail'), 429: t('signIn.tooMany') },
    );

  if (step === 'email')
    return (
      <StartScreen title={t('signIn.title')}>
        <p>{t('signIn.intro')}</p>
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            void send(false);
          }}
        >
          <Field type="email" label={t('signIn.email')} value={email} onChange={setEmail} error={error} />
          <Button type="submit" disabled={busy}>
            {t('signIn.send')}
          </Button>
        </form>
      </StartScreen>
    );

  return (
    <StartScreen title={t('signIn.codeTitle')}>
      <p>{t('signIn.codeIntro', { email: email.trim() })}</p>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void attempt(
            async () => {
              await signIn(email.trim(), code);
              await onDone();
            },
            { 400: t('signIn.badCode'), 401: t('signIn.wrongCode') },
          );
        }}
      >
        <Field type="code" label={t('signIn.code')} value={code} onChange={setCode} error={error} hint={note} />
        <Button type="submit" disabled={busy}>
          {t('signIn.submit')}
        </Button>
        <Button kind="soft" disabled={busy} onClick={() => void send(true)}>
          {t('signIn.sendAgain')}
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
          {t('signIn.otherEmail')}
        </Button>
      </form>
    </StartScreen>
  );
}
