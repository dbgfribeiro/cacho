import { Pencil, Plus, ShoppingBasket } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '../components/Button';
import { ChipGroup } from '../components/ChipGroup';
import { FloatingAction } from '../components/FloatingAction';
import { IconButton } from '../components/IconButton';
import { NameForm } from '../components/NameForm';
import { Sheet } from '../components/Sheet';
import { SwitchRow } from '../components/SwitchRow';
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

  return (
    <>
      <title>Spaces · Cacho</title>
      <meta name="theme-color" content="#ffffff" />
      <header className={styles.top}>
        <div className={styles.line}>
          <h1>Spaces</h1>
          <IconButton
            icon={Plus}
            label="Add a space"
            floating
            onClick={() => {
              setAdding('space');
            }}
          />
        </div>
        <ChipGroup
          label="Space"
          options={favouriteFirst(data)}
          value={space.id}
          floating
          onChange={(id) => {
            dispatch({ type: 'chooseSpace', id });
          }}
        />
      </header>
      <section className={styles.foods}>
        <div className={styles.line}>
          <h2>{place.charAt(0).toUpperCase() + place.slice(1)}</h2>
          <div className={styles.tools}>
            <IconButton icon={Pencil} label={`Edit ${space.name}`} onClick={() => void navigate(`/spaces/${space.id}/edit`)} />
            <Button
              kind="soft"
              small
              onClick={() => {
                setAdding('food');
              }}
            >
              Add a food
            </Button>
          </div>
        </div>
        {foods.length === 0 && <p>No foods here yet. Add what you usually keep {place}.</p>}
        {foods.map((food) => (
          <SwitchRow
            key={food.id}
            label={food.name}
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
    </>
  );
}
