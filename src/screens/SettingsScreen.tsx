import { Bell, Clock, Database, Dumbbell, GlassWater, Info, LayoutGrid, Lightbulb, ListRestart, LogOut, Moon, Sun, SunMoon, Tags, Weight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/Button';
import { ChipGroup } from '../components/ChipGroup';
import { LinkRow } from '../components/LinkRow';
import { Page, PageSection } from '../components/Page';
import { offered } from '../data/areas';
import { chooseLanguage, currentLanguage, languages, type Language } from '../i18n';
import { kilos, litres } from '../i18n/text';
import { useAppState } from '../state/appState';
import { useReminders } from '../state/reminders';
import { chooseTheme, themes, useTheme } from '../state/theme';
import styles from './SettingsScreen.module.scss';

const themeIcons = { auto: SunMoon, light: Sun, dark: Moon };

/** Four groups. Longer ones open their own page, and theme and language can be changed right here. */
export function SettingsScreen() {
  const { t } = useTranslation();
  const { data, email, notify, signOut } = useAppState();
  const theme = useTheme();
  const reminders = useReminders();
  const { mainMeals, settings } = data;

  return (
    <Page title={t('settings.title')}>
      <PageSection title={t('settings.groups.food')}>
        <div>
          <LinkRow to="times" icon={Clock} label={t('settings.times.title')} note={t('settings.times.summary', { ...mainMeals })} />
          <LinkRow
            to="reminders"
            icon={Bell}
            label={t('settings.reminders.title')}
            note={reminders === 'on' ? t('settings.reminders.summary', { minutes: settings.remindMinutes }) : t('settings.reminders.off')}
          />
          <LinkRow
            to="suggestions"
            icon={Lightbulb}
            label={t('settings.suggestions.title')}
            note={t(settings.extraAfterMissed ? 'settings.suggestions.withExtra' : 'settings.suggestions.noExtra')}
          />
          <LinkRow
            to="categories"
            icon={Tags}
            label={t('settings.categories.title')}
            note={t('settings.categories.summary', { count: offered(data.categories).length })}
          />
          <LinkRow to="how" icon={Info} label={t('settings.how.title')} note={t('settings.how.about')} />
        </div>
      </PageSection>
      <PageSection title={t('settings.groups.goals')}>
        <div>
          <LinkRow
            to="water"
            icon={GlassWater}
            label={t('water.title')}
            note={t('settings.water.summary', { litres: litres(settings.waterGoal) })}
          />
          <LinkRow
            to="workouts"
            icon={Dumbbell}
            label={t('workouts.title')}
            note={t('settings.workouts.summary', { count: settings.workoutGoal })}
          />
          <LinkRow
            to="weight"
            icon={Weight}
            label={t('settings.weight.title')}
            note={settings.weightGoal ? t('settings.weight.summary', { kg: kilos(settings.weightGoal) }) : t('settings.weight.none')}
          />
        </div>
      </PageSection>
      <PageSection title={t('settings.groups.app')}>
        <div className={styles.choice}>
          <ChipGroup
            showLabel
            label={t('settings.theme.title')}
            options={themes.map((id) => ({ id, icon: themeIcons[id], name: t(`settings.theme.${id}`) }))}
            value={theme.choice}
            onChange={chooseTheme}
          />
          <p className={styles.explain}>{t('settings.theme.about')}</p>
        </div>
        <ChipGroup<Language>
          showLabel
          label={t('settings.language')}
          options={[
            { id: 'pt', name: languages.pt },
            { id: 'en', name: languages.en },
          ]}
          value={currentLanguage()}
          onChange={chooseLanguage}
        />
        <LinkRow to="widget" icon={LayoutGrid} label={t('settings.widget.title')} note={t('settings.widget.about')} />
        <LinkRow to="/setup" icon={ListRestart} label={t('setup.repeat')} note={t('setup.repeatAbout')} />
      </PageSection>
      <PageSection title={t('settings.groups.account')}>
        <p>{t('settings.signedInAs', { email })}</p>
        <LinkRow to="data" icon={Database} label={t('settings.data.title')} note={t('settings.data.about')} />
        <Button
          kind="soft"
          onClick={() => {
            signOut().catch(() => {
              notify(t('common.offline'));
            });
          }}
        >
          <LogOut aria-hidden />
          {t('settings.signOut')}
        </Button>
      </PageSection>
    </Page>
  );
}
