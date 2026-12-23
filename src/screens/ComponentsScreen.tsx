import { Banana, Check, Nut, Plus, Utensils, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { ChipGroup } from '../components/ChipGroup';
import { Field } from '../components/Field';
import { IconButton } from '../components/IconButton';
import { Message } from '../components/Message';
import { SwitchRow } from '../components/SwitchRow';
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
        <ChipGroup label="Space" options={spaces} value={space} onChange={setSpace} floating />
      </Section>
      <Section title="Spaces">
        <ChipGroup label="Space" options={spaces} value={space} onChange={setSpace} />
        <ChipGroup label="Space" options={spaces} value={space} onChange={setSpace} disabled />
      </Section>
      <Section title="Foods">
        <div>
          <SwitchRow label="Peanuts" icon={Nut} checked={peanuts} onChange={setPeanuts} />
          <SwitchRow
            label="Yoghurt"
            checked={yoghurt}
            onChange={setYoghurt}
            note={yoghurt ? undefined : 'On your shopping list'}
          />
          <SwitchRow label="Milk" checked={false} onChange={ignore} disabled />
          <SwitchRow label="Apples" checked onChange={ignore} failed />
        </div>
      </Section>
      <Section title="Times">
        <Field type="time" label="Lunch" value={lunch} onChange={setLunch} changed={lunch !== '13:00'} />
        <Field type="time" label="Dinner" value="20:00" onChange={ignore} disabled />
        <Field type="time" label="Snack" value="" onChange={ignore} error="Choose a time" />
      </Section>
      <Section title="Badges and messages">
        <div className={styles.line}>
          <Badge icon={Banana} />
          <Badge icon={Banana} tone="strong" />
          <Badge icon={Check} tone="done" />
          <Badge icon={Utensils} tone="quiet" />
        </div>
        <Message>Peanuts are on your shopping list.</Message>
        <Message failed>That didn't save. Check your connection and try again.</Message>
      </Section>
    </div>
  );
}
