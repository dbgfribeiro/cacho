import { beforeEach, describe, expect, it } from 'vitest';
import { toDay } from '../data/dates';
import script from './cacho.js?raw';

const KEY = 'a'.repeat(64);
const content = {
  day: toDay(new Date()),
  label: 'Lanche da tarde',
  time: '16:30',
  title: 'Pão com queijo',
  path: '/snacks/afternoon',
  water: { title: 'Água', total: '0,6 L', goal: 'de 1 L', glasses: [1, 1, 0.4, 0] },
};

/** Stands in for the parts of Scriptable that draw. Keeps every text and every box with a set size. */
class Stack {
  texts: string[] = [];
  boxes: number[] = [];
  url = '';
  set size(size: { width: number }) {
    this.boxes.push(size.width);
  }
  addText(text: string) {
    this.texts.push(text);
    return {};
  }
  addStack() {
    const inner = new Stack();
    inner.texts = this.texts;
    inner.boxes = this.boxes;
    return inner;
  }
  addSpacer() {
    return undefined;
  }
  setPadding() {
    return undefined;
  }
  layoutVertically() {
    return undefined;
  }
}

let keys: Map<string, string>;
let files: Map<string, string>;
let asked: { url: string; headers?: Record<string, string> }[];
let answer: { status: number; body?: unknown } | 'offline';

async function run(family = 'medium') {
  let shown: Stack | undefined;
  class Request {
    headers?: Record<string, string>;
    response = { statusCode: 0 };
    url: string;
    constructor(url: string) {
      this.url = url;
    }
    loadString() {
      asked.push(this);
      if (answer === 'offline') return Promise.reject(new Error('offline'));
      this.response.statusCode = answer.status;
      return Promise.resolve(JSON.stringify(answer.body));
    }
  }
  const font = function () {
    return {};
  };
  const scriptable = {
    Alert: Stack,
    Color: Object.assign(font.bind(undefined), { dynamic: font }),
    Device: { preferredLanguages: () => ['pt-PT'] },
    FileManager: {
      local: () => ({
        cacheDirectory: () => '/cache',
        joinPath: (a: string, b: string) => `${a}/${b}`,
        fileExists: (path: string) => files.has(path),
        remove: (path: string) => files.delete(path),
        writeString: (path: string, text: string) => files.set(path, text),
        readString: (path: string) => files.get(path),
      }),
    },
    Font: { mediumSystemFont: font, boldSystemFont: font, semiboldSystemFont: font, systemFont: font },
    Keychain: { contains: (name: string) => keys.has(name), get: (name: string) => keys.get(name) },
    ListWidget: Stack,
    Request,
    Script: {
      setWidget: (widget: Stack) => {
        shown = widget;
      },
      complete: () => undefined,
    },
    Size: class {
      width: number;
      constructor(width: number) {
        this.width = width;
      }
    },
    config: { runsInWidget: true, widgetFamily: family },
  };
  const AsyncFunction = (async () => Promise.resolve()).constructor as new (...parts: string[]) => (...values: unknown[]) => Promise<void>;
  await new AsyncFunction(...Object.keys(scriptable), script.replace('{{address}}', 'https://cacho.test'))(...Object.values(scriptable));
  if (!shown) throw new Error('No widget');
  return shown;
}

beforeEach(() => {
  keys = new Map([['cacho-widget-key', KEY]]);
  files = new Map();
  asked = [];
  answer = { status: 200, body: content };
});

describe('the script for Scriptable', () => {
  it('has one address to fill in', () => {
    expect(script.split('{{address}}')).toHaveLength(2);
  });

  it('shows the snack, and the water in the medium size', async () => {
    const medium = await run();
    expect(medium.texts).toEqual(['Lanche da tarde', '16:30', 'Pão com queijo', 'Água', '0,6 L', 'de 1 L']);
    expect(medium.url).toBe('https://cacho.test/snacks/afternoon');
    // The width of the water, then each glass and how full it is.
    expect(medium.boxes.map((width) => Math.round(width * 10) / 10)).toEqual([112, 26.5, 26.5, 26.5, 26.5, 26.5, 10.6, 26.5]);
    expect((await run('small')).texts).toEqual(['Lanche da tarde', '16:30', 'Pão com queijo']);
  });

  it('sends the key in a header, never in the address', async () => {
    await run();
    expect(asked[0]?.headers).toEqual({ Authorization: `Bearer ${KEY}` });
    expect(asked[0]?.url).toMatch(/^https:\/\/cacho\.test\/api\/widget\?timeZone=[\w%]+&language=pt$/);
  });

  it('keeps the last answer for when there is no connection, only on the same day', async () => {
    await run();
    answer = 'offline';
    expect((await run('small')).texts).toEqual(['Lanche da tarde', '16:30', 'Pão com queijo', expect.stringMatching(/^Dados das \d\d:\d\d$/)]);
    for (const [path, text] of files) files.set(path, text.replace(content.day, '2020-01-01'));
    expect((await run()).texts).toEqual(['Cacho', 'Sem ligação ao Cacho']);
  });

  it('says what to do without a key, and forgets the data when the key is removed', async () => {
    await run();
    answer = { status: 401 };
    expect((await run()).texts[1]).toContain('A chave já não funciona');
    expect(files.size).toBe(0);
    keys.clear();
    asked = [];
    expect((await run()).texts[1]).toContain('cola a chave');
    expect(asked).toEqual([]);
  });
});
