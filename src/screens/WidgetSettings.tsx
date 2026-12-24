import { Copy, Smartphone } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/Button';
import { Field } from '../components/Field';
import { LinkRow } from '../components/LinkRow';
import { Page, PageSection } from '../components/Page';
import { toDay } from '../data/dates';
import { formatDay } from '../i18n/text';
import { createWidgetKey, removeWidgetKey, widgetKeyDate } from '../state/api';
import { useAppState } from '../state/appState';
import script from '../widget/cacho.js?raw';
import styles from './SettingsScreen.module.scss';

/** How to add the iPhone widget. A web app cannot have its own, so it runs in Scriptable, with a key that only reads. */
export function WidgetSettings() {
  const { t } = useTranslation();
  const { notify } = useAppState();
  const [createdAt, setCreatedAt] = useState<number>();
  // Only shown right after creating it, because the server does not keep it.
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    // Without a connection, the page shows no key, and creating one says what is wrong.
    widgetKeyDate().then(setCreatedAt, () => undefined);
  }, []);

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await action();
    } catch {
      notify(t('common.offline'));
    }
    setBusy(false);
  };
  const copy = (text: string, done: string) => {
    navigator.clipboard.writeText(text).then(
      () => {
        notify(done);
      },
      () => {
        notify(t('settings.widget.notCopied'));
      },
    );
  };

  return (
    <Page title={t('settings.widget.title')} back="/settings">
      <p>{t('settings.widget.intro')}</p>
      <PageSection title={t('settings.widget.app.title')}>
        <LinkRow external to="https://scriptable.app" icon={Smartphone} label="Scriptable" note={t('settings.widget.app.note')} />
      </PageSection>
      <PageSection title={t('settings.widget.script.title')}>
        <p>{t('settings.widget.script.text')}</p>
        <Button
          kind="soft"
          onClick={() => {
            copy(script.replace('{{address}}', window.location.origin), t('settings.widget.script.copied'));
          }}
        >
          <Copy aria-hidden />
          {t('settings.widget.script.copy')}
        </Button>
      </PageSection>
      <PageSection title={t('settings.widget.key.title')}>
        <p>{t('settings.widget.key.text')}</p>
        {key && (
          <>
            <Field label={t('settings.widget.key.label')} value={key} hint={t('settings.widget.key.once')} onChange={() => undefined} />
            <Button
              onClick={() => {
                copy(key, t('settings.widget.key.copied'));
              }}
            >
              <Copy aria-hidden />
              {t('settings.widget.key.copy')}
            </Button>
          </>
        )}
        {createdAt !== undefined && !key && (
          <p className={styles.explain}>{t('settings.widget.key.exists', { day: formatDay(toDay(new Date(createdAt))) })}</p>
        )}
        <Button
          kind="soft"
          disabled={busy}
          onClick={() =>
            void run(async () => {
              const created = await createWidgetKey();
              setKey(created.key);
              setCreatedAt(created.createdAt);
            })
          }
        >
          {t(createdAt === undefined ? 'settings.widget.key.create' : 'settings.widget.key.another')}
        </Button>
        {createdAt !== undefined && (
          <Button
            kind="danger"
            disabled={busy}
            onClick={() =>
              void run(async () => {
                await removeWidgetKey();
                setKey('');
                setCreatedAt(undefined);
                notify(t('settings.widget.key.removed'));
              })
            }
          >
            {t('settings.widget.key.remove')}
          </Button>
        )}
      </PageSection>
      <PageSection title={t('settings.widget.add.title')}>
        <p>{t('settings.widget.add.text')}</p>
        <p className={styles.explain}>{t('settings.widget.add.limits')}</p>
      </PageSection>
    </Page>
  );
}
