import { Pencil, Plus, ShoppingBasket } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '../components/Button';
import { ChipGroup } from '../components/ChipGroup';
import { FloatingAction } from '../components/FloatingAction';
import { IconButton } from '../components/IconButton';
import { NameForm } from '../components/NameForm';
import { Page } from '../components/Page';
import { Sheet } from '../components/Sheet';
import { SwitchRow } from '../components/SwitchRow';
import { foodIcon } from '../data/foodIcons';
import { favouriteFirst, placeText } from '../data/rules';
import { newId, useAppState } from '../state/appState';
import styles from './SpacesScreen.module.scss';

export function SpacesScreen() {
  const { data, space, dispatch, notify } = useAppState();
  const navigate = useNavigate();
  const [adding, setAdding] = useState<'space' | 'food'>();
  const close = () => {
    setAdding(undefined);
  };

  const place = placeText(space);
  const foods = data.foods.filter((food) => food.spaceId === space.id);
  const left = foods.filter(({ available }) => available).length;

  return (
    <Page
      title="Spaces"
      action={
        <IconButton
          icon={Plus}
          label="Add a space"
          floating
          onClick={() => {
            setAdding('space');
          }}
        />
      }
      hero={
        <>
          <h2>
            {left || 'No'} {left === 1 ? 'food' : 'foods'} {place}
          </h2>
          <ChipGroup
            label="Space"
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
      <div className={styles.tools}>
        <Button kind="soft" small onClick={() => void navigate(`/spaces/${space.id}/edit`)}>
          <Pencil size={20} aria-hidden />
          Edit space
        </Button>
        <Button
          kind="soft"
          small
          onClick={() => {
            setAdding('food');
          }}
        >
          <Plus size={20} aria-hidden />
          Add a food
        </Button>
      </div>
      <section aria-label={`Foods ${place}`}>
        {foods.length === 0 && <p>No foods here yet. Add what you usually keep {place}.</p>}
        {foods.map((food) => (
          <SwitchRow
            key={food.id}
            label={food.name}
            icon={foodIcon(food.name)}
            checked={food.available}
            note={food.available ? undefined : 'On your shopping list'}
            onChange={(available) => {
              dispatch({ type: 'setAvailable', id: food.id, available });
            }}
          />
        ))}
      </section>
      <FloatingAction>
        <Button floating onClick={() => void navigate('/spaces/shopping')}>
          <ShoppingBasket aria-hidden />
          Open shopping list
        </Button>
      </FloatingAction>

      <Sheet title="Add a space" open={adding === 'space'} onOpenChange={close}>
        <NameForm
          label="Name"
          submitLabel="Add space"
          taken={data.spaces.map(({ name }) => name)}
          onSubmit={(name) => {
            dispatch({ type: 'addSpace', id: newId(), name });
            close();
            notify(`${name} added.`);
          }}
        />
      </Sheet>
      <Sheet title="Add a food" open={adding === 'food'} onOpenChange={close}>
        <NameForm
          label="Food"
          submitLabel="Add food"
          taken={foods.map(({ name }) => name)}
          onSubmit={(name) => {
            dispatch({ type: 'addFood', id: newId(), spaceId: space.id, name });
            close();
            notify(`${name} added.`);
          }}
        />
      </Sheet>
    </Page>
  );
}
