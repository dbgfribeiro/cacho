import { useTranslation } from 'react-i18next';
import { suggestedTime } from '../data/rules';
import type { Settings } from '../data/types';
import { weightAdvice } from '../data/weight';
import { useAppState } from '../state/appState';
import { Tip } from './Tip';

/** What to try when the weight does not go up. Any answer keeps it quiet for three weeks. */
export function WeightTip() {
  const { t } = useTranslation();
  const { data, dispatch, notify } = useAppState();
  const advice = weightAdvice(data, data.day);
  if (!advice) return null;

  const answer = (settings: Partial<Settings> = {}) => {
    dispatch({ type: 'changeSettings', settings: { ...settings, weightTip: { about: advice === 'down' ? 'down' : 'steady', date: data.day } } });
  };
  const text = t(`weightTip.${advice}`);
  const close = {
    label: t(advice === 'more' || advice === 'night' ? 'today.tipClose' : 'common.close'),
    onClose: () => {
      answer();
    },
  };
  if (advice === 'more') {
    const start = () => {
      answer({ alwaysBoost: true });
      notify(t('weightTip.moreOn'));
    };
    return <Tip text={text} action={t('weightTip.moreOpen')} to={start} close={close} />;
  }
  if (advice === 'night') {
    const start = () => {
      dispatch({ type: 'setNightSnack', on: true });
      answer();
      notify(t('weightTip.nightOn', { time: suggestedTime('night', data.mainMeals) }));
    };
    return <Tip text={text} action={t('weightTip.nightOpen')} to={start} close={close} />;
  }
  return <Tip text={text} close={close} />;
}
