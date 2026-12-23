import { Plus, Tag } from 'lucide-react';
import { useState } from 'react';
import { ToggleGroup } from 'radix-ui';
import { useTranslation } from 'react-i18next';
import { offered } from '../data/areas';
import { categoryId, otherLast } from '../data/categories';
import { foodIconId, foodIconIds, foodIcons } from '../data/foodIcons';
import { categoryIcon } from '../data/icons';
import { sameName } from '../data/rules';
import type { Food } from '../data/types';
import { newId, useAppState } from '../state/appState';
import { Badge } from './Badge';
import { Button } from './Button';
import { ChipGroup } from './ChipGroup';
import { Field } from './Field';
import styles from './FoodForm.module.scss';

export type FoodDetails = Pick<Food, 'name' | 'icon' | 'category'>;

interface FoodFormProps {
  submitLabel: string;
  initial?: FoodDetails;
  /** Names already in this space, without the one being edited. */
  taken: readonly string[];
  onSubmit: (food: FoodDetails) => void;
}

const NEW = 'new';

/** A name, with a picture and a category that follow it until the person picks others. */
export function FoodForm({ submitLabel, initial, taken, onSubmit }: FoodFormProps) {
  const { t } = useTranslation();
  const { data, dispatch } = useAppState();
  const [name, setName] = useState(initial?.name ?? '');
  const [icon, setIcon] = useState(initial?.icon);
  const [category, setCategory] = useState(initial?.category);
  const [newCategory, setNewCategory] = useState('');
  const [open, setOpen] = useState<'icon' | 'category'>();
  const [errors, setErrors] = useState<{ name?: string; category?: string }>({});

  const clean = name.trim();
  // The same food in another space may already have its own picture and category.
  const elsewhere = data.foods.find((food) => sameName(food.name, clean));
  const food = { name: clean, icon: icon ?? elsewhere?.icon, category: category ?? elsewhere?.category };
  const iconId = foodIconId(food);
  const categories = otherLast(offered(data.categories));
  const chosen = category === NEW ? NEW : categoryId(food, data.categories);
  const current = categories.find(({ id }) => id === chosen);
  const categoryLabel = current?.name ?? (newCategory.trim() || t('foods.newCategory'));
  const toggle = (part: 'icon' | 'category') => {
    setOpen((now) => (now === part ? undefined : part));
  };

  const submit = () => {
    const existing = taken.find((other) => sameName(other, clean));
    const label = newCategory.trim();
    const found = {
      name: !clean ? t('common.typeName') : existing ? t('common.nameTaken', { name: existing }) : undefined,
      category: category === NEW && !label ? t('common.typeName') : undefined,
    };
    setErrors(found);
    if (found.category) setOpen('category');
    if (found.name ?? found.category) return;
    if (category !== NEW) {
      onSubmit(food);
      return;
    }
    // A name that is already there, or was removed, uses that one.
    const id = data.categories.find((one) => sameName(one.name, label))?.id ?? newId();
    dispatch({ type: 'addCategory', id, name: label });
    onSubmit({ ...food, category: id });
  };

  return (
    <form
      className={styles.form}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <Field
        label={t('spaces.food')}
        value={name}
        error={errors.name}
        onChange={(value) => {
          setName(value);
          setErrors({});
        }}
      />
      <div className={styles.part}>
        <Badge icon={foodIcons[iconId]} />
        <span>
          {t('foods.icon')}
          <small>{t(`foodIcons.${iconId}`)}</small>
        </span>
        <Button
          kind="soft"
          small
          aria-expanded={open === 'icon'}
          aria-label={`${t(open === 'icon' ? 'foods.done' : 'foods.change')}: ${t('foods.icon')}`}
          onClick={() => {
            toggle('icon');
          }}
        >
          {t(open === 'icon' ? 'foods.done' : 'foods.change')}
        </Button>
      </div>
      {open === 'icon' && (
        <ToggleGroup.Root
          type="single"
          className={styles.icons}
          aria-label={t('foods.icon')}
          value={iconId}
          onValueChange={(id) => {
            if (id) setIcon(id);
          }}
        >
          {foodIconIds.map((id) => {
            const Icon = foodIcons[id];
            return (
              <ToggleGroup.Item key={id} value={id} className={styles.icon} aria-label={t(`foodIcons.${id}`)}>
                <Icon aria-hidden />
              </ToggleGroup.Item>
            );
          })}
        </ToggleGroup.Root>
      )}
      <div className={styles.part}>
        <Badge icon={current ? categoryIcon(current) : Tag} />
        <span>
          {t('foods.category')}
          <small>{categoryLabel}</small>
        </span>
        <Button
          kind="soft"
          small
          aria-expanded={open === 'category'}
          aria-label={`${t(open === 'category' ? 'foods.done' : 'foods.change')}: ${t('foods.category')}`}
          onClick={() => {
            toggle('category');
          }}
        >
          {t(open === 'category' ? 'foods.done' : 'foods.change')}
        </Button>
      </div>
      {open === 'category' && (
        <>
          <ChipGroup
            label={t('foods.category')}
            options={[...categories.map((one) => ({ ...one, icon: categoryIcon(one) })), { id: NEW, name: t('foods.newCategory'), icon: Plus }]}
            value={chosen}
            onChange={setCategory}
          />
          {category === NEW && (
            <Field
              label={t('foods.newCategory')}
              value={newCategory}
              error={errors.category}
              onChange={(value) => {
                setNewCategory(value);
                setErrors({});
              }}
            />
          )}
        </>
      )}
      <Button type="submit">{submitLabel}</Button>
    </form>
  );
}
