import { BookOpen, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LinkRow } from '../components/LinkRow';
import { Page, PageSection } from '../components/Page';
import { preparationText } from '../i18n/text';
import styles from './SettingsScreen.module.scss';

/** Read on 24 December 2026. They support the idea of the app and src/data/why.ts, and the AI does not use them. */
const sources = [
  { id: 'gain', icon: BookOpen, url: 'https://www.nhs.uk/live-well/healthy-weight/managing-your-weight/healthy-ways-to-gain-weight/' },
  { id: 'foods', icon: BookOpen, url: 'https://www.nhs.uk/live-well/eat-well/food-guidelines-and-food-labels/the-eatwell-guide/' },
  { id: 'nuts', icon: BookOpen, url: 'https://www.nutrition.org.uk/news/go-nuts-for-nuts/' },
  { id: 'sport', icon: BookOpen, url: 'https://www.nutrition.org.uk/creating-a-healthy-diet/sport-and-exercise/' },
  { id: 'loss', icon: BookOpen, url: 'https://www.nhs.uk/symptoms/unintentional-weight-loss/' },
  { id: 'data', icon: ShieldCheck, url: 'https://developers.cloudflare.com/workers-ai/platform/data-usage/' },
] as const;

/** What the app does and why, in plain words. Keep it in line with the rules in src/data and worker/ideas.ts. */
export function HowItWorks() {
  const { t } = useTranslation();
  return (
    <Page title={t('settings.how.title')} back="/settings">
      <PageSection title={t('settings.how.ideas.title')}>
        <p>{t('settings.how.ideas.text')}</p>
        {/* A real answer from the AI. */}
        <div className={styles.example}>
          <p className={styles.explain}>{t('settings.how.example.from')}</p>
          <p className={styles.dish}>{t('settings.how.example.title')}</p>
          <p className={styles.explain}>{preparationText({ minutes: 5, uses: ['toaster', 'stove'] })}</p>
          <p>{t('settings.how.example.steps')}</p>
        </div>
      </PageSection>
      {(['order', 'weight', 'privacy', 'limits'] as const).map((id) => (
        <PageSection key={id} title={t(`settings.how.${id}.title`)}>
          <p>{t(`settings.how.${id}.text`)}</p>
        </PageSection>
      ))}
      <PageSection title={t('settings.how.sources.title')}>
        <p>{t('settings.how.sources.text')}</p>
        <div>
          {sources.map(({ id, icon, url }) => (
            <LinkRow key={id} external to={url} icon={icon} label={t(`settings.how.sources.${id}`)} note={t(`settings.how.sources.${id}From`)} />
          ))}
        </div>
      </PageSection>
    </Page>
  );
}
