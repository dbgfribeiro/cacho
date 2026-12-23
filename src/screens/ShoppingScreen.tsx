import { useState } from 'react';
import { Button } from '../components/Button';
import { CheckRow } from '../components/CheckRow';
import { ChipGroup } from '../components/ChipGroup';
import { FloatingAction } from '../components/FloatingAction';
import { Page } from '../components/Page';
import { PutAway } from '../components/PutAway';
import { Sheet } from '../components/Sheet';
import { foodIcon } from '../data/foodIcons';
import { favouriteFirst, shoppingList } from '../data/rules';
import { useAppState } from '../state/appState';

const ALL = 'all';

export function ShoppingScreen() {
  const { data, dispatch, notify } = useAppState();
  const [tab, setTab] = useState(ALL);
  const [ticked, setTicked] = useState<readonly string[]>([]);
  const [putting, setPutting] = useState(false);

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
    return others.length > 0 ? `Also for ${names(others)}` : undefined;
  };

  return (
    <Page
      title="Shopping list"
      back="/spaces"
      hero={
        items.length === 0 ? (
          <h2>Nothing to buy</h2>
        ) : (
          <>
            <h2>
              {shown.length || 'No'} {shown.length === 1 ? 'food' : 'foods'} to buy
            </h2>
            <ChipGroup label="Space" options={[{ id: ALL, name: 'All' }, ...spaces]} value={tab} onChange={setTab} floating />
          </>
        )
      }
    >
      {items.length === 0 && <p>Foods you run out of show up here.</p>}
      {items.length > 0 && shown.length === 0 && <p>Nothing to buy for {names([tab])}.</p>}
      {shown.length > 0 && (
        <div>
          {shown.map(({ name, spaceIds }) => (
            <CheckRow
              key={name}
              label={name}
              icon={foodIcon(name)}
              note={note(spaceIds)}
              checked={ticked.includes(name)}
              onChange={(checked) => {
                setTicked((all) => (checked ? [...all, name] : all.filter((other) => other !== name)));
              }}
            />
          ))}
        </div>
      )}
      {bought.length > 0 && (
        <FloatingAction>
          <Button
            floating
            onClick={() => {
              setPutting(true);
            }}
          >
            Put away {bought.length} {bought.length === 1 ? 'food' : 'foods'}
          </Button>
        </FloatingAction>
      )}
      <Sheet title="Where do they go?" open={putting} onOpenChange={setPutting}>
        <PutAway
          items={bought}
          spaces={spaces}
          onConfirm={(chosen) => {
            dispatch({ type: 'putAway', items: chosen });
            setTicked([]);
            setPutting(false);
            notify(chosen.length === 1 ? 'Food put away.' : `${String(chosen.length)} foods put away.`);
          }}
        />
      </Sheet>
    </Page>
  );
}
