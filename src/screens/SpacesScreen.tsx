import { Pencil, Plus, ShoppingBasket } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/Button';
import { ChipGroup } from '../components/ChipGroup';
import { EquipmentRow } from '../components/EquipmentRow';
import { EquipmentTiles } from '../components/EquipmentTiles';
import { FloatingAction } from '../components/FloatingAction';
import { IconButton } from '../components/IconButton';
import { FoodForm } from '../components/FoodForm';
import { FoodGroups } from '../components/FoodGroups';
import { NameForm } from '../components/NameForm';
import { Page } from '../components/Page';
import { Sheet } from '../components/Sheet';
import { SwitchRow } from '../components/SwitchRow';
import { equipmentOf } from '../data/equipment';
import { foodIcon } from '../data/foodIcons';
import { favouriteFirst } from '../data/rules';
import { placeText } from '../i18n/text';
import { newId, useAppState } from '../state/appState';
import styles from './SpacesScreen.module.scss';

export function SpacesScreen() {
  const { t } = useTranslation();
  const { data, space, dispatch, notify } = useAppState();
  const navigate = useNavigate();
  const [sheet, setSheet] = useState<'space' | 'food' | 'equipment'>();
  const close = () => {
    setSheet(undefined);
  };

  const place = placeText(space);
  const foods = data.foods.filter((food) => food.spaceId === space.id);
  const left = foods.filter(({ available }) => available).length;

  return (
    <Page
      title={t('tabs.spaces')}
      action={
        <IconButton
          icon={Plus}
          label={t('spaces.add')}
          floating
          onClick={() => {
            setSheet('space');
          }}
        />
      }
      hero={
        <>
          <h2>
            {t('spaces.foodsHere', { count: left, place })}
          </h2>
          <ChipGroup
            label={t('common.space')}
            options={favouriteFirst(data)}
            value={space.id}
            floating
            onChange={(id) => {
              dispatch({ type: 'chooseSpace', id });
            }}
          />
        </>
      }
    >
      <EquipmentRow
        space={space}
        onClick={() => {
          setSheet('equipment');
        }}
      />
      <div className={styles.tools}>
        <Button kind="soft" small onClick={() => void navigate(`/spaces/${space.id}/edit`)}>
          <Pencil size={20} aria-hidden />
          {t('spaces.edit')}
        </Button>
        <Button
          kind="soft"
          small
          onClick={() => {
            setSheet('food');
          }}
        >
          <Plus size={20} aria-hidden />
          {t('spaces.addFood')}
        </Button>
      </div>
      <section aria-label={t('spaces.foodsLabel', { place })}>
        {foods.length === 0 && <p>{t('spaces.empty', { place })}</p>}
        <FoodGroups foods={foods}>
          {(food) => (
            <SwitchRow
              key={food.id}
              label={food.name}
              icon={foodIcon(food)}
              checked={food.available}
              note={food.available ? undefined : t('spaces.onList')}
              onChange={(available) => {
                dispatch({ type: 'setAvailable', id: food.id, available });
              }}
            />
          )}
        </FoodGroups>
      </section>
      <FloatingAction>
        <Button floating onClick={() => void navigate('/spaces/shopping')}>
          <ShoppingBasket aria-hidden />
          {t('spaces.openList')}
        </Button>
      </FloatingAction>

      <Sheet title={t('spaces.add')} open={sheet === 'space'} onOpenChange={close}>
        <NameForm
          label={t('common.name')}
          submitLabel={t('spaces.addSubmit')}
          taken={data.spaces.map(({ name }) => name)}
          onSubmit={(name) => {
            dispatch({ type: 'addSpace', id: newId(), name });
            close();
            notify(t('common.added', { name }));
          }}
        />
      </Sheet>
      <Sheet title={t('equipment.title')} open={sheet === 'equipment'} onOpenChange={close}>
        <p className={styles.about}>{t('equipment.about', { place })}</p>
        <EquipmentTiles
          value={equipmentOf(space)}
          onChange={(equipment) => {
            dispatch({ type: 'setEquipment', id: space.id, equipment });
          }}
        />
      </Sheet>
      <Sheet title={t('spaces.addFood')} open={sheet === 'food'} onOpenChange={close}>
        <FoodForm
          submitLabel={t('spaces.addFoodSubmit')}
          taken={foods.map(({ name }) => name)}
          onSubmit={(food) => {
            dispatch({ type: 'addFood', id: newId(), spaceId: space.id, ...food });
            close();
            notify(t('common.added', { name: food.name }));
          }}
        />
      </Sheet>
    </Page>
  );
}
