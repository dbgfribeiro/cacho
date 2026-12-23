import { Page } from '../components/Page';

export function EmptyScreen({ title, text }: { title: string; text: string }) {
  return (
    <Page title={title}>
      <p>{text}</p>
    </Page>
  );
}
