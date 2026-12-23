import { Plus, ShoppingBasket } from 'lucide-react';
import { Button } from '../components/Button';
import { FoodSwitch } from '../components/FoodSwitch';
import { IconButton } from '../components/IconButton';
import { SpacePicker } from '../components/SpacePicker';
import { useAppState } from '../state/appState';
import styles from './SpacesScreen.module.scss';

export function SpacesScreen() {
  const { spaces, space, foods, chooseSpace, setAvailable, notify } = useAppState();
  const heading = space.at.charAt(0).toUpperCase() + space.at.slice(1);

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
              notify("Adding spaces isn't built yet.");
            }}
          />
        </div>
        <SpacePicker spaces={spaces} value={space.id} onChange={chooseSpace} floating />
      </header>
      <section className={styles.foods}>
        <div className={styles.line}>
          <h2>{heading}</h2>
          <Button
            kind="soft"
            small
            onClick={() => {
              notify("Adding foods isn't built yet.");
            }}
          >
            Add a food
          </Button>
        </div>
        {foods
          .filter((food) => food.spaceId === space.id)
          .map((food) => (
            <FoodSwitch
              key={food.id}
              name={food.name}
              available={food.available}
              note={food.available ? undefined : 'On your shopping list'}
              onChange={(available) => {
                setAvailable(food.id, available);
              }}
            />
          ))}
      </section>
      <div className={styles.action}>
        <Button
          floating
          onClick={() => {
            notify("The shopping list isn't built yet.");
          }}
        >
          <ShoppingBasket aria-hidden />
          Open shopping list
        </Button>
      </div>
    </>
  );
}
