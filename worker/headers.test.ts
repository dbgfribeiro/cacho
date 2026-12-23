import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { expect, it } from 'vitest';

it('the published app only runs its own scripts, and the one inside index.html is allowed by its exact text', () => {
  const inside = /<script>(.*?)<\/script>/s.exec(readFileSync('index.html', 'utf8'))?.[1] ?? '';
  const allowed = createHash('sha256').update(inside).digest('base64');
  expect(readFileSync('public/_headers', 'utf8')).toContain(`script-src 'self' 'sha256-${allowed}'`);
});
