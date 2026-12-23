import { Plus, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Button } from '../components/Button';
import { FoodSwitch } from '../components/FoodSwitch';
import { IconButton } from '../components/IconButton';
import { MealStatus } from '../components/MealStatus';
import { Message } from '../components/Message';
import { SpacePicker } from '../components/SpacePicker';
import { TimeField } from '../components/TimeField';
import styles from './ComponentsScreen.module.scss';

const spaces = [
  { id: 'office', name: 'Office' },
  { id: 'home', name: 'Home' },
  { id: 'parents', name: "Parents' house" },
];

function Section({ title, onYellow = false, children }: { title: string; onYellow?: boolean; children: ReactNode }) {
  return (
    <section className={[styles.section, onYellow && styles.yellow].filter(Boolean).join(' ')}>
      <h2>{title}</h2>
      {children}
    </section>
  );
}

/** Every component in every state, to compare with design-system/index.html. Only in development, at /components. */
export function ComponentsScreen() {
  const [space, setSpace] = useState('office');
  const [peanuts, setPeanuts] = useState(true);
  const [yoghurt, setYoghurt] = useState(false);
  const [lunch, setLunch] = useState('13:00');
  const ignore = () => undefined;

  return (
    <div className={styles.screen}>
      <title>Components · Cacho</title>
      <h1>Components</h1>
      <Section title="On white">
        <Button>I ate it</Button>
        <Button kind="soft">Add a food</Button>
        <Button disabled>I ate it</Button>
        <Button failed>Try again</Button>
        <div className={styles.line}>
          <IconButton icon={Plus} label="Add" />
          <IconButton icon={Plus} label="Add, unavailable" disabled />
          <IconButton icon={Plus} label="Add, failed" failed />
        </div>
      </Section>
      <Section title="Floating" onYellow>
        <Button floating>I ate it</Button>
        <Button kind="glass">Remind me in 20 min</Button>
        <div className={styles.line}>
          <Button kind="glass">I don't have it</Button>
          <Button kind="glass">Show another</Button>
        </div>
        <IconButton icon={X} label="Close" floating />
        <SpacePicker spaces={spaces} value={space} onChange={setSpace} floating />
      </Section>
      <Section title="Spaces">
        <SpacePicker spaces={spaces} value={space} onChange={setSpace} />
        <SpacePicker spaces={spaces} value={space} onChange={setSpace} disabled />
      </Section>
      <Section title="Foods">
        <div>
          <FoodSwitch name="Peanuts" available={peanuts} onChange={setPeanuts} />
          <FoodSwitch
            name="Yoghurt"
            available={yoghurt}
            onChange={setYoghurt}
            note={yoghurt ? undefined : 'On your shopping list'}
          />
          <FoodSwitch name="Milk" available={false} onChange={ignore} disabled />
          <FoodSwitch name="Apples" available onChange={ignore} failed />
        </div>
      </Section>
      <Section title="Times">
        <TimeField label="Lunch" value={lunch} onChange={setLunch} changed={lunch !== '13:00'} />
        <TimeField label="Dinner" value="20:00" onChange={ignore} disabled />
        <TimeField label="Snack" value="" onChange={ignore} error="Choose a time" />
      </Section>
      <Section title="Meals and messages">
        <div className={styles.line}>
          <MealStatus status="eaten" />
          <MealStatus status="moved" time="10:50" />
          <MealStatus status="no-answer" />
        </div>
        <Message>Peanuts are on your shopping list.</Message>
        <Message failed>That didn't save. Check your connection and try again.</Message>
      </Section>
    </div>
  );
}
