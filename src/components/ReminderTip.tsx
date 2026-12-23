import { X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { readChoice, saveChoice } from '../state/device';
import { useReminders } from '../state/reminders';
import { Button } from './Button';
import { IconButton } from './IconButton';
import styles from './ReminderTip.module.scss';

/** Offers reminders on a phone where they are off, until the person closes it. */
export function ReminderTip() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const status = useReminders();
  const [closed, setClosed] = useState(() => readChoice('reminderTip') !== null);
  if (closed || (status !== 'off' && status !== 'install')) return null;
  return (
    <section className={styles.tip} aria-label={t('settings.reminders.title')}>
      <p>{t('today.tip')}</p>
      <IconButton
        icon={X}
        label={t('today.tipClose')}
        onClick={() => {
          saveChoice('reminderTip', 'closed');
          setClosed(true);
        }}
      />
      <Button kind="soft" onClick={() => void navigate('/settings/reminders')}>
        {t('today.tipOpen')}
      </Button>
    </section>
  );
}
