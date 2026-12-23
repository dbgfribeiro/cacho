import { Pencil, ShoppingBasket, Star } from 'lucide-react';
import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import { Button } from '../components/Button';
import { Badge } from '../components/Badge';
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
    <Page title={`Edit ${space.name}`} back="/spaces">
      <NameForm
        soft
        label="Name"
        submitLabel="Save name"
        initial={space.name}
        taken={data.spaces.filter(({ id }) => id !== space.id).map(({ name }) => name)}
        onSubmit={(name) => {
          if (name !== space.name) dispatch({ type: 'renameSpace', id: space.id, name });
          notify('Name saved.');
        }}
      />
      <PageSection title="Favourite" icon={Star}>
        {space.id === data.favouriteId ? (
          <p className={styles.favourite}>
            <Star size={20} fill="currentColor" aria-hidden />
            {space.name} comes first, and each day starts here.
          </p>
        ) : (
          <>
            <p>Your favourite comes first, and each day starts there.</p>
            <Button
              kind="soft"
              onClick={() => {
                dispatch({ type: 'setFavourite', id: space.id });
                notify(`${space.name} is your favourite.`);
              }}
            >
              <Star aria-hidden />
              Make it my favourite
            </Button>
          </>
        )}
      </PageSection>
      <PageSection title="Foods" icon={ShoppingBasket}>
        {foods.length === 0 && <p>No foods here yet.</p>}
        <ul className={styles.foods}>
          {foods.map(({ id, name }) => (
            <li key={id}>
              <button
                type="button"
                onClick={() => {
                  setFoodId(id);
                }}
              >
                <Badge icon={foodIcon(name)} />
                <span>{name}</span>
                <Pencil size={20} aria-label="Edit" />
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
          Remove this space
        </Button>
        {onlySpace && <small>You need at least one space.</small>}
      </div>

      <Sheet
        title="Edit food"
        open={food !== undefined}
        onOpenChange={closeFood}
      >
        {food && (
          <>
            <NameForm
              label="Food"
              submitLabel="Save"
              initial={food.name}
              taken={foods.filter(({ id }) => id !== food.id).map(({ name }) => name)}
              onSubmit={(name) => {
                dispatch({ type: 'editFood', id: food.id, name });
                closeFood();
                notify(`${name} saved.`);
              }}
            />
            <Button
              kind="danger"
              onClick={() => {
                dispatch({ type: 'removeFood', id: food.id });
                closeFood();
                notify(`${food.name} removed.`);
              }}
            >
              Remove from {space.name}
            </Button>
          </>
        )}
      </Sheet>
      <Sheet title={`Remove ${space.name}?`} open={removing} onOpenChange={setRemoving}>
        <p>{foods.length === 0 ? "You can't undo this." : "Its foods are removed too. You can't undo this."}</p>
        <Button
          kind="danger"
          onClick={() => {
            notify(`${space.name} removed.`);
            void navigate('/spaces', { replace: true });
            dispatch({ type: 'removeSpace', id: space.id });
          }}
        >
          Remove {space.name}
        </Button>
        <Button
          kind="soft"
          onClick={() => {
            setRemoving(false);
          }}
        >
          Keep it
        </Button>
      </Sheet>
    </Page>
  );
}
