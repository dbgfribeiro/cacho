import styles from './EmptyScreen.module.scss';

interface EmptyScreenProps {
  title: string;
  text?: string;
}

/** Holds the place of a screen that has not been built yet. */
export function EmptyScreen({ title, text = "This screen isn't built yet." }: EmptyScreenProps) {
  return (
    <div className={styles.screen}>
      <title>{`${title} · Cacho`}</title>
      <meta name="theme-color" content="#ffffff" />
      <h1>{title}</h1>
      <p>{text}</p>
    </div>
  );
}
