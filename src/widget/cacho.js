// Cacho for the iPhone Home Screen. Runs in the Scriptable app.
// Run it once inside Scriptable to paste the key from Cacho > Settings > Widget.
const CACHO = '{{address}}';
const KEY = 'cacho-widget-key';
const REFRESH_MINUTES = 15;

const language = (Device.preferredLanguages()[0] ?? 'en').toLowerCase().startsWith('pt') ? 'pt' : 'en';
const words = {
  pt: {
    ask: 'Chave do widget',
    askAbout: 'Cria-a no Cacho, em Definições > Widget, e cola-a aqui.',
    save: 'Guardar',
    cancel: 'Cancelar',
    change: 'Mudar a chave',
    preview: 'Ver o widget',
    noKey: 'Abre este script na Scriptable e cola a chave',
    wrongKey: 'A chave já não funciona. Cria outra no Cacho, em Definições > Widget',
    offline: 'Sem ligação ao Cacho',
    from: 'Dados das',
  },
  en: {
    ask: 'Widget key',
    askAbout: 'Create it in Cacho, in Settings > Widget, and paste it here.',
    save: 'Save',
    cancel: 'Cancel',
    change: 'Change the key',
    preview: 'See the widget',
    noKey: 'Open this script in Scriptable and paste the key',
    wrongKey: 'The key no longer works. Create another in Cacho, in Settings > Widget',
    offline: 'No connection to Cacho',
    from: 'Data from',
  },
}[language];

// The colours of the top of the app, in light and dark.
const colour = (light, dark, darkAlpha = 1) => Color.dynamic(new Color(light), new Color(dark, darkAlpha));
const cover = colour('#ffd60a', '#33240f');
const text = colour('#1a100d', '#fff8dc');
const quiet = colour('#574400', '#e3d3a3');
const full = colour('#221512', '#ffd60a');
const empty = Color.dynamic(new Color('#ffffff', 0.6), new Color('#ffffff', 0.16));

const pad = (n) => String(n).padStart(2, '0');
const today = () => {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

const files = FileManager.local();
const kept = files.joinPath(files.cacheDirectory(), 'cacho-widget.json');

/** The last answer, only while it is still about today. */
function readKept() {
  try {
    const { at, content } = JSON.parse(files.readString(kept));
    return content.day === today() ? { ...content, from: at } : undefined;
  } catch {
    return undefined;
  }
}

async function load() {
  if (!Keychain.contains(KEY)) return { problem: words.noKey };
  try {
    const request = new Request(`${CACHO}/api/widget?timeZone=${encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone)}&language=${language}`);
    request.headers = { Authorization: `Bearer ${Keychain.get(KEY)}` };
    request.timeoutInterval = 10;
    const answer = await request.loadString();
    if (request.response.statusCode === 401) {
      if (files.fileExists(kept)) files.remove(kept);
      return { problem: words.wrongKey };
    }
    if (request.response.statusCode !== 200) throw new Error(`Cacho answered ${request.response.statusCode}`);
    const content = JSON.parse(answer);
    const now = new Date();
    files.writeString(kept, JSON.stringify({ at: `${pad(now.getHours())}:${pad(now.getMinutes())}`, content }));
    return content;
  } catch {
    return readKept() ?? { problem: words.offline };
  }
}

function write(stack, value, font, color, lines = 1) {
  const line = stack.addText(value);
  line.font = font;
  line.textColor = color;
  line.lineLimit = lines;
  line.minimumScaleFactor = 0.7;
  return line;
}

function drawSnack(stack, { label, time, title, from }) {
  stack.layoutVertically();
  write(stack, label, Font.mediumSystemFont(13), quiet, time ? 1 : 2);
  if (time) write(stack, time, Font.boldSystemFont(30), text);
  stack.addSpacer();
  write(stack, title, Font.semiboldSystemFont(17), text, 3);
  if (from) write(stack, `${words.from} ${from}`, Font.systemFont(11), quiet);
}

const WATER_WIDTH = 112;
const GAP = 2;

/** The total for today, and a bar with one part for each glass of the goal. */
function drawWater(stack, { title, total, goal, glasses }) {
  stack.layoutVertically();
  stack.size = new Size(WATER_WIDTH, 0);
  write(stack, title, Font.mediumSystemFont(13), quiet);
  write(stack, total, Font.boldSystemFont(30), text);
  stack.addSpacer();
  write(stack, goal, Font.systemFont(13), quiet);
  stack.addSpacer(6);
  const bar = stack.addStack();
  bar.spacing = GAP;
  bar.cornerRadius = 6;
  const width = (WATER_WIDTH - GAP * (glasses.length - 1)) / glasses.length;
  for (const level of glasses) {
    const glass = bar.addStack();
    glass.size = new Size(width, 14);
    glass.cornerRadius = 2;
    glass.backgroundColor = empty;
    if (level > 0) {
      const water = glass.addStack();
      water.size = new Size(width * level, 14);
      water.backgroundColor = full;
    }
    if (level < 1) glass.addSpacer();
  }
}

function draw(content, family) {
  const widget = new ListWidget();
  widget.backgroundColor = cover;
  widget.setPadding(16, 16, 16, 16);
  // iOS decides the exact moment.
  widget.refreshAfterDate = new Date(Date.now() + REFRESH_MINUTES * 60_000);
  widget.url = CACHO + (content.path ?? '/');
  if (content.problem) {
    write(widget, 'Cacho', Font.boldSystemFont(17), text);
    widget.addSpacer();
    write(widget, content.problem, Font.systemFont(13), text, 5);
    return widget;
  }
  const row = widget.addStack();
  drawSnack(row.addStack(), content);
  row.addSpacer();
  if (content.water && family !== 'small') {
    row.addSpacer(12);
    drawWater(row.addStack(), content.water);
  }
  return widget;
}

/** Returns false when the person cancels. */
async function askForKey() {
  const alert = new Alert();
  alert.title = words.ask;
  alert.message = words.askAbout;
  alert.addSecureTextField(words.ask);
  alert.addAction(words.save);
  alert.addCancelAction(words.cancel);
  if ((await alert.presentAlert()) === -1) return false;
  const key = alert.textFieldValue(0).trim();
  if (key) Keychain.set(KEY, key);
  return key !== '';
}

async function openInScriptable() {
  if (Keychain.contains(KEY)) {
    const menu = new Alert();
    menu.title = 'Cacho';
    menu.addAction(words.preview);
    menu.addAction(words.change);
    menu.addCancelAction(words.cancel);
    const choice = await menu.presentSheet();
    if (choice === -1 || (choice === 1 && !(await askForKey()))) return;
  } else if (!(await askForKey())) return;
  await draw(await load(), 'medium').presentMedium();
}

if (config.runsInWidget) Script.setWidget(draw(await load(), config.widgetFamily));
else await openInScriptable();
Script.complete();
