import { useTranslation } from 'react-i18next';
import { Button } from '../components/Button';
import { Page } from '../components/Page';
import { StartScreen } from './StartScreen';

/** Shows when a screen breaks. With `whole`, the tabs broke too. */
export function CrashedScreen({ whole = false }: { whole?: boolean }) {
  const { t } = useTranslation();
  const Screen = whole ? StartScreen : Page;
  return (
    <Screen title={t('errors.crashed')}>
      <p role="alert">{t('errors.crashedAbout')}</p>
      <Button
        onClick={() => {
          location.reload();
        }}
      >
        {t('errors.openAgain')}
      </Button>
    </Screen>
  );
}
