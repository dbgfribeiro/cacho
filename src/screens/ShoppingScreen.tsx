import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/Button';
import { CheckRow } from '../components/CheckRow';
import { ChipGroup } from '../components/ChipGroup';
import { FloatingAction } from '../components/FloatingAction';
import { FoodGroups } from '../components/FoodGroups';
import { Page } from '../components/Page';
import { PutAway } from '../components/PutAway';
import { Sheet } from '../components/Sheet';
import { foodIcon } from '../data/foodIcons';
import { favouriteFirst, shoppingList } from '../data/rules';
import { useAppState } from '../state/appState';

const ALL = 'all';

export function ShoppingScreen() {
  const { t } = useTranslation();
  const { data, dispatch, notify } = useAppState();
  const [tab, setTab] = useState(ALL);
  const [ticked, setTicked] = useState<readonly string[]>([]);
  const [putting, setPutting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const items = shoppingList(data.foods);
  const bought = items.filter(({ name }) => ticked.includes(name));
  const spaces = favouriteFirst(data);
  const shown = tab === ALL ? items : items.filter(({ spaceIds }) => spaceIds.includes(tab));
  const names = (ids: readonly string[]) =>
    spaces
      .filter(({ id }) => ids.includes(id))
      .map(({ name }) => name)
      .join(', ');
  const note = (spaceIds: readonly string[]) => {
    if (tab === ALL) return names(spaceIds);
    const others = spaceIds.filter((id) => id !== tab);
    return others.length > 0 ? t('shopping.alsoFor', { names: names(others) }) : undefined;
  };

  return (
    <Page
      title={t('shopping.title')}
      back="/spaces"
      hero={
        items.length === 0 ? (
          <h2>{t('shopping.nothing')}</h2>
        ) : (
          <>
            <h2>{t('shopping.toBuy', { count: shown.length })}</h2>
            <ChipGroup label={t('common.space')} options={[{ id: ALL, name: t('shopping.all') }, ...spaces]} value={tab} onChange={setTab} floating />
          </>
        )
      }
    >
      {items.length === 0 && <p>{t('shopping.about')}</p>}
      {items.length > 0 && shown.length === 0 && <p>{t('shopping.nothingFor', { name: names([tab]) })}</p>}
      {shown.length > 0 && (
        <FoodGroups foods={shown}>
          {({ name, icon, suggested, spaceIds }) => (
            <CheckRow
              key={name}
              label={name}
              icon={foodIcon({ name, icon, suggested })}
              note={note(spaceIds)}
              checked={ticked.includes(name)}
              onChange={(checked) => {
                setTicked((all) => (checked ? [...all, name] : all.filter((other) => other !== name)));
              }}
            />
          )}
        </FoodGroups>
      )}
      {bought.length > 0 && (
        <FloatingAction row>
          <Button
            floating
            onClick={() => {
              setPutting(true);
            }}
          >
            {t('shopping.putAway', { count: bought.length })}
          </Button>
          <Button
            kind="glass"
            onClick={() => {
              setDeleting(true);
            }}
          >
            {t('shopping.delete')}
          </Button>
        </FloatingAction>
      )}
      <Sheet title={t('shopping.where')} open={putting} onOpenChange={setPutting}>
        <PutAway
          items={bought}
          spaces={spaces}
          onConfirm={(chosen) => {
            dispatch({ type: 'putAway', items: chosen });
            setTicked([]);
            setPutting(false);
            notify(t('shopping.done', { count: chosen.length }));
          }}
        />
      </Sheet>
      <Sheet title={t('shopping.deleteQuestion', { count: bought.length, name: bought[0]?.name })} open={deleting} onOpenChange={setDeleting}>
        <div>
          {bought.map(({ name, spaceIds }) => (
            <p key={name}>{t('shopping.deleteFrom', { name, spaces: names(spaceIds) })}</p>
          ))}
        </div>
        <p>{t('shopping.deleteAbout', { count: bought.length })}</p>
        <Button
          kind="danger"
          onClick={() => {
            dispatch({ type: 'removeMissing', names: bought.map(({ name }) => name) });
            setTicked([]);
            setDeleting(false);
            notify(t('shopping.deleted', { count: bought.length }));
          }}
        >
          {t('shopping.delete')}
        </Button>
        <Button
          kind="soft"
          onClick={() => {
            setDeleting(false);
          }}
        >
          {t('editSpace.keep')}
        </Button>
      </Sheet>
    </Page>
  );
}
