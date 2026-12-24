import { Pencil, ShoppingBasket, Star } from 'lucide-react';
import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/Button';
import { Badge } from '../components/Badge';
import { FoodForm } from '../components/FoodForm';
import { NameForm } from '../components/NameForm';
import { Page, PageSection } from '../components/Page';
import { Sheet } from '../components/Sheet';
import { foodIcon } from '../data/foodIcons';
import type { Space } from '../data/types';
import { useAppState } from '../state/appState';
import styles from './EditSpaceScreen.module.scss';

export function EditSpaceScreen() {
  const { spaceId } = useParams();
  const { data } = useAppState();
  const space = data.spaces.find(({ id }) => id === spaceId);
  return space ? <EditSpace key={space.id} space={space} /> : <Navigate to="/spaces" replace />;
}

function EditSpace({ space }: { space: Space }) {
  const { t } = useTranslation();
  const { data, dispatch, notify } = useAppState();
  const navigate = useNavigate();
  const [foodId, setFoodId] = useState<string>();
  const [removing, setRemoving] = useState(false);

  const foods = data.foods.filter((food) => food.spaceId === space.id);
  const food = foods.find(({ id }) => id === foodId);
  const onlySpace = data.spaces.length === 1;
  const closeFood = () => {
    setFoodId(undefined);
  };

  return (
    <Page title={t('editSpace.title', { name: space.name })} back="/spaces">
      <NameForm
        soft
        label={t('common.name')}
        submitLabel={t('editSpace.saveName')}
        initial={space.name}
        taken={data.spaces.filter(({ id }) => id !== space.id).map(({ name }) => name)}
        onSubmit={(name) => {
          if (name !== space.name) dispatch({ type: 'renameSpace', id: space.id, name });
          notify(t('editSpace.nameSaved'));
        }}
      />
      <PageSection title={t('common.favourite')} icon={Star}>
        {space.id === data.favouriteId ? (
          <p className={styles.favourite}>
            <Star size={20} fill="currentColor" aria-hidden />
            {t('editSpace.isFavourite', { name: space.name })}
          </p>
        ) : (
          <>
            <p>{t('editSpace.aboutFavourite')}</p>
            <Button
              kind="soft"
              onClick={() => {
                dispatch({ type: 'setFavourite', id: space.id });
                notify(t('editSpace.nowFavourite', { name: space.name }));
              }}
            >
              <Star aria-hidden />
              {t('editSpace.makeFavourite')}
            </Button>
          </>
        )}
      </PageSection>
      <PageSection title={t('editSpace.foods')} icon={ShoppingBasket}>
        {foods.length === 0 && <p>{t('editSpace.noFoods')}</p>}
        <ul className={styles.foods}>
          {foods.map(({ id, name, icon, suggested }) => (
            <li key={id}>
              <button
                type="button"
                onClick={() => {
                  setFoodId(id);
                }}
              >
                <Badge icon={foodIcon({ name, icon, suggested })} />
                <span>{name}</span>
                <Pencil size={20} role="img" aria-label={t('common.edit')} />
              </button>
            </li>
          ))}
        </ul>
      </PageSection>
      <div className={styles.remove}>
        <Button
          kind="danger"
          disabled={onlySpace}
          onClick={() => {
            setRemoving(true);
          }}
        >
          {t('editSpace.remove')}
        </Button>
        {onlySpace && <small>{t('editSpace.lastOne')}</small>}
      </div>

      <Sheet
        title={t('editSpace.editFood')}
        open={food !== undefined}
        onOpenChange={closeFood}
      >
        {food && (
          <>
            <FoodForm
              submitLabel={t('common.save')}
              initial={food}
              taken={foods.filter(({ id }) => id !== food.id).map(({ name }) => name)}
              onSubmit={(details) => {
                dispatch({ type: 'editFood', id: food.id, ...details });
                closeFood();
                notify(t('common.saved', { name: details.name }));
              }}
            />
            <Button
              kind="danger"
              onClick={() => {
                dispatch({ type: 'removeFood', id: food.id });
                closeFood();
                notify(t('common.removed', { name: food.name }));
              }}
            >
              {t('editSpace.removeFrom', { name: space.name })}
            </Button>
          </>
        )}
      </Sheet>
      <Sheet title={t('editSpace.removeQuestion', { name: space.name })} open={removing} onOpenChange={setRemoving}>
        <p>{foods.length === 0 ? t('editSpace.noUndo') : t('editSpace.noUndoFoods')}</p>
        <Button
          kind="danger"
          onClick={() => {
            notify(t('common.removed', { name: space.name }));
            void navigate('/spaces', { replace: true });
            dispatch({ type: 'removeSpace', id: space.id });
          }}
        >
          {t('editSpace.confirmRemove', { name: space.name })}
        </Button>
        <Button
          kind="soft"
          onClick={() => {
            setRemoving(false);
          }}
        >
          {t('editSpace.keep')}
        </Button>
      </Sheet>
    </Page>
  );
}
