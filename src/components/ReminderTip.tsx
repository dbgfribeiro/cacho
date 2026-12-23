import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { readChoice, saveChoice } from '../state/device';
import { useReminders } from '../state/reminders';
import { Tip } from './Tip';

/** Offers reminders on a phone where they are off, until the person closes it. */
export function ReminderTip() {
  const { t } = useTranslation();
  const status = useReminders();
  const [closed, setClosed] = useState(() => readChoice('reminderTip') !== null);
  if (closed || (status !== 'off' && status !== 'install')) return null;
  const onClose = () => {
    saveChoice('reminderTip', 'closed');
    setClosed(true);
  };
  return <Tip text={t('today.tip')} action={t('today.tipOpen')} to="/settings/reminders" close={{ label: t('today.tipClose'), onClose }} />;
}
