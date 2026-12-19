// @ts-check
// `npm run minigame-skill`: the Claude Desktop skill for prototyping a minigame outside this repo (D227), built into
// dist/minigame-kit/: `minigame-prototype.zip` for the owner to upload (Claude Desktop: Settings, Capabilities,
// Skills), and the same reference loose beside it (`version.json`, `style.md`, `pictures/`, `template.html`), which
// GitHub Pages publishes at /minigame-kit/ so the skill can check for a newer build (.github/workflows/pages.yml).
//
// The skill is tools/minigame-skill/ (SKILL.md, template.html) with the rest made at build time, so nothing in it
// drifts from the game:
//   - the template's RNG section: src/rng.js and src/dice.js, copied in;
//   - reference/fish-bombs-*.js: fish-bombs' rules and drawing as they are in the game, the worked example;
//   - reference/style.md: the game's look and data, from content/, docs/art.md, docs/ui.md, src/strings.js,
//     src/audio.js, DEV_PLAN.md's open creative tasks (`styleMarkdown`);
//   - reference/pictures/: every fishing spot, the page on a phone and a desktop, and the minigames there are, taken
//     from the game in headless Chromium (`takePictures`; `no-pictures` skips them).
// The way back in, a prototype to a minigame, is the project skill .claude/skills/minigame-port.
//
// Usage: node tools/minigame-skill.mjs [no-pictures]

import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { crc32 } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const ROOT = new URL('../', import.meta.url);
const read = (/** @type {string} */ f) => readFileSync(new URL(f, ROOT), 'utf8');
const json = (/** @type {string} */ f) => JSON.parse(read(f));

/** Where the kit is published (D91), for the skill's update check. */
export const SITE = 'https://rkachniarz.github.io/roll-for-fishing-react/';
export const KIT = `${SITE}minigame-kit/`;

/**
 * A module's code with its imports, exports and @ts-check taken out, to sit inside the template's script.
 * @param {string} code
 */
export function inline(code) {
  return code
    .split('\n')
    .filter((line) => !/^import\b/.test(line) && line.trim() !== '// @ts-check')
    .map((line) => line.replace(/^export (function|const|let) /, '$1 '))
    .join('\n')
    .trim();
}

/** The template with the game's RNG and dice in it: a page that plays. */
export function template() {
  const rng = `${inline(read('src/rng.js'))}\n\n${inline(read('src/dice.js'))}`;
  const page = read('tools/minigame-skill/template.html');
  if (!page.includes('/*@include rng*/')) throw new Error('template.html has lost its /*@include rng*/ marker');
  return page.replace('/*@include rng*/', () => rng);
}

/** Which build this is: the commit and its date, or "uncommitted" beside them when the tree has changes. */
export function version() {
  const git = (/** @type {string[]} */ ...args) => {
    try {
      return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim();
    } catch {
      return '';
    }
  };
  return {
    commit: git('rev-parse', '--short', 'HEAD') || 'unknown',
    date: git('log', '-1', '--format=%cs') || 'unknown',
    uncommitted: git('status', '--porcelain') !== '',
    built: new Date().toISOString().slice(0, 10),
    kit: KIT,
  };
}

/**
 * One `## heading` section of a markdown file, up to the next `## `, its heading demoted to `###`.
 * @param {string} file @param {string} heading  The heading's start, enough to tell it apart.
 */
export function mdSection(file, heading) {
  const text = read(file);
  const start = text.split('\n').findIndex((l) => l.startsWith(`## ${heading}`));
  if (start < 0) throw new Error(`${file} has no "## ${heading}" section any more: update tools/minigame-skill.mjs`);
  const lines = text.split('\n').slice(start);
  const end = lines.findIndex((l, i) => i > 0 && /^## /.test(l));
  return lines
    .slice(0, end < 0 ? undefined : end)
    .join('\n')
    .replace(/^## /, '### ')
    .replace(/^### (?!#)/gm, (m, i) => (i === 0 ? m : '#### '))
    .trim();
}

/** Every content file of a kind, by id. @param {string} kind */
function contentOf(kind) {
  return readdirSync(new URL(`content/${kind}/`, ROOT))
    .filter((f) => f.endsWith('.json'))
    .map((f) => json(`content/${kind}/${f}`))
    .filter((d) => !d.retired);
}

/** A markdown table. @param {string[]} head @param {(string | number)[][]} rows */
const table = (head, rows) =>
  [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.map((c) => String(c).replace(/\|/g, '\\|')).join(' | ')} |`)].join('\n');

/**
 * The places: each location's fishing spots, how each is painted, and its fish, likeliest first.
 * @param {Map<string, string>} names  Fish names by id.
 */
function places(names) {
  const rows = [];
  for (const loc of contentOf('locations')) {
    if (loc.town) {
      rows.push([loc.name, '(the town: no fishing)', '', '']);
      continue;
    }
    for (const spot of loc.spots ?? []) {
      const fish = [...(spot.fish ?? [])].sort((a, b) => b.weight - a.weight).map((f) => names.get(f.id) ?? f.id);
      rows.push([loc.name, `${spot.name} (\`${spot.id}\`)`, paintingNote(spot), fish.join(', ')]);
    }
  }
  return table(['Location', 'Spot', 'Painting', 'Fish, likeliest first'], rows);
}

/**
 * Which painting a spot shows: its own, or the open water's as a stand-in until it is painted (D171). The open water
 * is the one spot whose own painting that is.
 * @param {{ id: string, look?: { painting?: string } }} spot
 */
export function paintingNote(spot) {
  if (spot.look?.painting) return spot.look.painting;
  return spot.id === 'open-water' ? 'open' : 'open, a stand-in: not painted yet';
}

/** The fish, one line each. */
function fishTable() {
  const fish = contentOf('fish').sort((a, b) => a.name.localeCompare(b.name));
  /** @type {Map<string, string[]>} */
  const where = new Map();
  for (const loc of contentOf('locations')) {
    for (const spot of loc.spots ?? []) for (const f of spot.fish ?? []) where.set(f.id, [...(where.get(f.id) ?? []), spot.id]);
  }
  return table(
    ['Fish', 'id', 'Length (cm)', 'Rarity', 'Difficulty', 'Predator', 'Swims', 'Burst', 'Cruise', 'Fights', 'Where'],
    fish.map((f) => [
      f.name + (f.rift ? ' (rift)' : ''),
      f.id,
      `${f.size.min}–${f.size.max}`,
      f.rarity,
      f.difficulty,
      f.predator ? 'yes' : '',
      f.swims ?? '',
      f.speed.burst,
      f.speed.cruise,
      `${f.fights ?? ''}${f.fighter ? ', famous fighter' : ''}`,
      (where.get(f.id) ?? []).join(', ') || (f.rift ? 'rift tables only' : 'events or none yet'),
    ]),
  );
}

/** What a fish file's keys mean, from its schema. */
function fishFields() {
  const schema = json('schemas/fish.schema.json');
  return table(
    ['Key', 'What it is'],
    Object.entries(schema.properties)
      .filter(([k]) => !k.startsWith('$'))
      .map(([k, v]) => [`\`${k}\``, (/** @type {any} */ (v).description ?? '').replace(/\s+/g, ' ')]),
  );
}

/** Lines of the game's own words for tone: log lines that aren't placeholders. */
function toneLines() {
  const text = read('src/strings.js');
  const block = text.slice(text.indexOf('export const PLACEHOLDER_UI'));
  const placeholder = new Set([...block.slice(0, block.indexOf(']);')).matchAll(/'([^']+)'/g)].map((m) => m[1]));
  const lines = [...text.matchAll(/^ {2}'(log\.[\w.-]+)': (['"])(.*)\2,$/gm)].filter((m) => !placeholder.has(m[1]));
  return lines.slice(0, 40).map((m) => `- \`${m[1]}\`: ${m[3].replace(/\\'/g, "'")}`).join('\n');
}

/** The owner's own events (no `placeholder: true`): the voice to match. */
function ownerEvents() {
  return readdirSync(new URL('content/events/', ROOT))
    .filter((f) => f.endsWith('.md') && !/^placeholder:\s*true/m.test(read(`content/events/${f}`)))
    .map((f) => `#### \`content/events/${f}\`\n\n\`\`\`text\n${read(`content/events/${f}`).trim()}\n\`\`\``)
    .join('\n\n');
}

/** The sounds there are, and how they're made (src/audio.js's header). */
function sound() {
  const text = read('src/audio.js');
  const header = text
    .split('\n')
    .filter((l) => l.startsWith('//') && !l.includes('@ts-check'))
    .map((l) => l.replace(/^\/\/ ?/, ''))
    .join(' ')
    .trim();
  const names = text.match(/@typedef \{([^}]+)\} SoundName/)?.[1] ?? '';
  return `${header}\n\nThe sounds: ${names.replace(/'/g, '`').replace(/ \| /g, ', ')}.`;
}

/** The open creative tasks: what is still placeholder, or not decided. */
function openCreative() {
  return read('DEV_PLAN.md')
    .split('\n')
    .filter((l) => /^- \[ \] \*\*CR-\d+\*\*/.test(l))
    .map((l) => l.replace(/^- \[ \] /, '- '))
    .join('\n');
}

/**
 * The style reference: the game's look and data for a prototype made outside the repo. Generated; the skill reads
 * it, and a newer one is at KIT + 'style.md'.
 * @param {{ commit: string, date: string, uncommitted: boolean, built: string }} v
 * @param {{ file: string, what: string }[]} pictures
 */
export function styleMarkdown(v, pictures) {
  const names = new Map(contentOf('fish').map((f) => [f.id, f.name]));
  const pike = json('content/fish/northern-pike.json');
  return `# Roll for Fishing: the look and the data

Generated by \`npm run minigame-skill\` from the game's commit ${v.commit} of ${v.date}${v.uncommitted ? ' (with changes not yet committed)' : ''}, built ${v.built}. Every fact here is copied from the game's code, content and docs; nothing is made up. Where something is still a placeholder or not decided, it says so (see "Still to come"). A newer copy may be at ${KIT}style.md.

The game plays at ${SITE} (the dev bench: \`?dev\`), and its art sheet, every sprite and painting enlarged, at ${SITE}art.html. Both draw on canvases, so a text fetch won't show them: use the pictures in \`pictures/\`.

## Pictures

${pictures.length ? table(['File', 'What it shows'], pictures.map((p) => [`\`pictures/${p.file}\``, p.what])) : 'None in this build (built with `no-pictures`).'}

## The engine and the units

- **Language:** plain JavaScript modules in the browser, with no framework and no build step to run it. The scene is drawn with **PixiJS 8**; the page around it (panes, log, buttons, dialogs) is plain HTML and CSS.
- **The scene is 256 × 256 pixels**, enlarged only by whole device pixels (never smoothed, never a fraction). On a wide screen, strips either side widen it to up to 320; nothing the game places goes in the strips.
- **The game's own engine** (\`src/engine/\`) is pure functions that take the time as an argument and never read a clock, so a test can play a whole game in a few lines. A minigame's rules follow the same pattern (the template's RULES).
- **Randomness:** Mulberry32 streams, split by label with \`deriveSeed\` (FNV-1a and an avalanche), one stream per part of the game; dice are named functions (\`roll20\`, \`roll2d6\`…). The code is in the template's RNG section, copied from the game.
- **Real-time play** runs in fixed steps of 1/120 s, at most 0.1 s a frame, so a slow frame is played in pieces and a background tab doesn't play on.
- **Time in the world** passes in half-hour steps; seasons, weather, the moon and the sun change what bites. A minigame doesn't need to know any of it unless its spec asks.

## Places

Five locations; the fishing spots are views across the water (see "How the game is seen" in SKILL.md). Each is a picture in \`pictures/\`, with its horizon row. A spot marked "a stand-in: not painted yet" shows the open water's painting until it gets its own: **its look is TBD.**

${places(names)}

## Fish

${names.size} species. **Length** in whole centimetres (each fish's size band is a sixth of its range). **Rarity**: common, uncommon, rare, epic, legendary. **Difficulty** is added to the size band's. **Predator**: it eats other fish, from FishBase. **Swims**: the quarter of the water it keeps to, side on. **Fights**: its style on the line. Rift fish come from another world, through the wizard's Rift Fishing.

${fishTable()}

### What a fish file holds

${fishFields()}

An example, \`content/fish/northern-pike.json\`:

\`\`\`json
${JSON.stringify(pike, null, 2)}
\`\`\`

## Art

From \`docs/art.md\`, the art guide the owner and Claude draw by.

${mdSection('docs/art.md', 'Sizes')}

${mdSection('docs/art.md', 'Style rules')}

${mdSection('docs/art.md', 'Swimming fish')}

${mdSection('docs/art.md', 'Painting a spot from photos')}

## The page: colours, type, shapes

From \`docs/ui.md\`, the page's style guide. When in doubt, the page copies World of Warcraft.

${mdSection('docs/ui.md', 'Colours')}

${mdSection('docs/ui.md', 'Type')}

${mdSection('docs/ui.md', 'Sizes and the page')}

${mdSection('docs/ui.md', 'Whole pixels')}

${mdSection('docs/ui.md', 'Shapes')}

${mdSection('docs/ui.md', 'Touch and pointer')}

${mdSection('docs/ui.md', "WoW's patterns")}

${mdSection('docs/ui.md', 'Motion')}

## Sound

${sound()}

## Tone of voice

The owner's own events, the voice to match (the rest of the events are Claude's placeholders):

${ownerEvents()}

How the game talks in its log:

${toneLines()}

## Data formats

- **Content** is JSON in \`content/<kind>/<id>.json\`, one file per thing, each checked against a JSON schema (\`schemas/\`). Ids are permanent: never renamed, only retired. Text is plain English in the file.
- **Events** are text files in their own small format (\`content/events/<id>.md\`), slides and choices; the owner's events above show it.
- A minigame gives the game back **won or lost**; an event's choice starts it with \`play: <game> else <slide>\`.

${mdSection('docs/events.md', 'A whole event')}

## Still to come

The open creative tasks: what is a placeholder now, or not decided yet. Treat everything here as **TBD**: don't copy a placeholder's look as if it were the game's.

${openCreative()}
`;
}

/**
 * Pictures of the game, taken in headless Chromium from the game served on a spare port: every fishing spot, the
 * page on a phone and on a desktop, and each minigame. Returns what it took.
 * @param {URL} dir  Where to put them.
 * @returns {Promise<{ file: string, what: string }[]>}
 */
export async function takePictures(dir) {
  const { chromium } = await import('playwright');
  // `VERIFY_PORT` as verify reads it (some machines allow only certain ports), one above it so the two can run at once.
  const PORT = (Number(process.env.VERIFY_PORT) || 8123) + 1;
  const BASE = `http://localhost:${PORT}/`;
  mkdirSync(dir, { recursive: true });
  // serve run by node itself, not through npx and a shell: then killing it ends it, on Windows too.
  const server = spawn(process.execPath, [fileURLToPath(new URL('node_modules/serve/build/main.js', ROOT)), '.', '--listen', String(PORT), '--no-port-switching'], { cwd: ROOT, stdio: 'ignore' });
  /** @type {{ file: string, what: string }[]} */
  const taken = [];
  const browser = await chromium.launch();
  try {
    for (let i = 0; i < 60; i++) {
      try {
        if ((await fetch(BASE)).ok) break;
      } catch {
        await new Promise((r) => setTimeout(r, 250));
      }
    }
    const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true };
    const DESKTOP = { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 };
    /** @param {any} device */
    const fresh = async (device) => {
      const context = await browser.newContext(device);
      const page = await context.newPage();
      await page.goto(`${BASE}?dev&seed=1`);
      await page.waitForSelector('body[data-phase="idle"]', { timeout: 15000 });
      await page.click('#titleNew');
      await page.click('#slot-1');
      await page.click('#createStart');
      await passDialogs(page);
      return { context, page };
    };
    /** @param {any} page */
    const passDialogs = async (page) => {
      for (let i = 0; i < 8; i++) {
        await page.waitForTimeout(450);
        if (!(await page.isVisible('#event[open]'))) return;
        await page.click('#eventChoices button:last-child');
      }
    };
    /** @param {any} page */
    const bench = async (page) => {
      if (!(await page.isVisible('#devBench'))) {
        await page.click('#menu');
        await page.click('#openBench');
      }
    };
    /** @param {any} page */
    const closePane = async (page) => {
      if (await page.isVisible('#pane')) await page.click('#paneClose');
    };
    /** @param {any} page @param {string} file @param {string} what @param {boolean} [whole] */
    const shoot = async (page, file, what, whole) => {
      await page.waitForTimeout(600);
      if (whole) await page.screenshot({ path: fileURLToPath(new URL(file, dir)) });
      else await page.locator('#scene').screenshot({ path: fileURLToPath(new URL(file, dir)) });
      taken.push({ file, what });
    };

    // Every fishing spot, at noon in the game's first weather, as the scene shows it on a desktop (the widest view).
    {
      const { context, page } = await fresh(DESKTOP);
      for (const loc of contentOf('locations')) {
        if (loc.town) continue;
        for (const spot of loc.spots ?? []) {
          await bench(page);
          await page.selectOption('#dev-location', loc.id);
          await page.selectOption('#dev-spot', spot.id);
          // An arrival's event (the swamp's ghost) is hidden for the picture, not answered first: backing away
          // leaves the spot.
          await page.waitForTimeout(450);
          await page.addStyleTag({ content: '#event, #pane { visibility: hidden !important; }' });
          const horizon = await page.getAttribute('#scene', 'data-horizon');
          await shoot(
            page,
            `spot-${loc.id}-${spot.id}.png`,
            `${loc.name}, ${spot.name}: painting ${paintingNote(spot)}, horizon row ${horizon || 'none'}`,
          );
          await page.evaluate(() => document.querySelectorAll('style').forEach((s) => s.textContent?.includes('visibility: hidden !important') && s.remove()));
          await passDialogs(page);
          await closePane(page);
        }
      }
      await bench(page);
      await page.selectOption('#dev-location', 'lake');
      await page.selectOption('#dev-spot', 'reedy-shore');
      await passDialogs(page);
      await closePane(page);
      await shoot(page, 'page-desktop.png', 'The whole page on a desktop, 1280 × 800: the scene, the log, the action bar, the buttons', true);
      await context.close();
    }
    // The page on a phone, and a pane open.
    {
      const { context, page } = await fresh(PHONE);
      await shoot(page, 'page-phone.png', 'The whole page on a phone, 390 × 844 at 3× (the first thing a player sees after the welcome)', true);
      await page.click('#menu');
      await shoot(page, 'page-phone-menu.png', 'The menu open on a phone: the buttons and the frame', true);
      await context.close();
    }
    // The minigames there are, waiting for the first tap and being played.
    for (const [event, choice, game] of [['fish-cant-swim', 'Help the fish', 'fish-swim'], ['water-devil', 'Stand your ground', 'fish-bombs']]) {
      const { context, page } = await fresh(PHONE);
      await bench(page);
      await page.selectOption('#dev-event', event);
      await page.click('#devBench >> text=Start');
      await page.waitForSelector('#event[open]', { timeout: 2000 });
      await page.waitForTimeout(450);
      await page.click(`#eventChoices button:has-text("${choice}")`);
      await page.waitForSelector('body[data-minigame="waiting"]', { timeout: 2000 });
      await closePane(page);
      await shoot(page, `minigame-${game}-waiting.png`, `The minigame ${game} on a phone, waiting for the first tap (its art is placeholder, CR-21)`, true);
      const box = await page.locator('#scene').boundingBox();
      for (let i = 0; i < 8; i++) {
        await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height * 0.45);
        await page.waitForTimeout(220);
      }
      await shoot(page, `minigame-${game}-playing.png`, `The minigame ${game} on a phone, being played`, true);
      await context.close();
    }
  } finally {
    await browser.close();
    server.kill();
  }
  return taken;
}

/**
 * The skill's files, by their path inside the zip.
 * @param {ReturnType<typeof version>} v
 * @param {{ file: string, what: string }[]} pictures
 * @param {URL} [pictureDir]  Where the pictures are.
 * @returns {Map<string, string | Buffer>}
 */
export function skillFiles(v = version(), pictures = [], pictureDir) {
  const note = (/** @type {string} */ from) =>
    `// A copy of the game's ${from}, for reference: how a finished minigame looks once ported. Read it, don't run it.\n\n`;
  /** @type {Map<string, string | Buffer>} */
  const files = new Map([
    ['minigame-prototype/SKILL.md', read('tools/minigame-skill/SKILL.md')],
    ['minigame-prototype/template.html', template()],
    ['minigame-prototype/reference/version.json', `${JSON.stringify(v, null, 2)}\n`],
    ['minigame-prototype/reference/style.md', styleMarkdown(v, pictures)],
    ['minigame-prototype/reference/fish-bombs-rules.js', note('src/engine/fish-bombs.js') + read('src/engine/fish-bombs.js')],
    ['minigame-prototype/reference/fish-bombs-draw.js', note('src/scene/fish-bombs.js') + read('src/scene/fish-bombs.js')],
  ]);
  if (pictureDir) for (const p of pictures) files.set(`minigame-prototype/reference/pictures/${p.file}`, readFileSync(new URL(p.file, pictureDir)));
  return files;
}

/**
 * A zip, stored without compression: all a skill upload needs.
 * @param {Map<string, string | Buffer>} files
 */
export function zip(files) {
  /** @type {Buffer[]} */
  const parts = [];
  /** @type {Buffer[]} */
  const central = [];
  let offset = 0;
  for (const [name, content] of files) {
    const data = typeof content === 'string' ? Buffer.from(content, 'utf8') : content;
    const path = Buffer.from(name, 'utf8');
    const crc = crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6); // UTF-8 names
    local.writeUInt16LE(0, 8); // stored
    local.writeUInt16LE(0, 10); // time: midnight
    local.writeUInt16LE(0x21, 12); // date: 1980-01-01
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(path.length, 26);
    local.writeUInt16LE(0, 28);
    parts.push(local, path, data);
    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50, 0);
    entry.writeUInt16LE(20, 4);
    entry.writeUInt16LE(20, 6);
    entry.writeUInt16LE(0x0800, 8);
    entry.writeUInt16LE(0, 10);
    entry.writeUInt16LE(0, 12);
    entry.writeUInt16LE(0x21, 14);
    entry.writeUInt32LE(crc, 16);
    entry.writeUInt32LE(data.length, 20);
    entry.writeUInt32LE(data.length, 24);
    entry.writeUInt16LE(path.length, 28);
    entry.writeUInt32LE(offset, 42);
    central.push(entry, path);
    offset += local.length + path.length + data.length;
  }
  const size = central.reduce((n, b) => n + b.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.size, 8);
  end.writeUInt16LE(files.size, 10);
  end.writeUInt32LE(size, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, ...central, end]);
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop() ?? '')) {
  const out = new URL('dist/minigame-kit/', ROOT);
  if (existsSync(out)) rmSync(out, { recursive: true });
  const pictureDir = new URL('pictures/', out);
  mkdirSync(pictureDir, { recursive: true });
  const pictures = process.argv.includes('no-pictures') ? [] : await takePictures(pictureDir);
  const v = version();
  const files = skillFiles(v, pictures, pictureDir);
  writeFileSync(new URL('minigame-prototype.zip', out), zip(files));
  writeFileSync(new URL('version.json', out), files.get('minigame-prototype/reference/version.json') ?? '');
  writeFileSync(new URL('style.md', out), files.get('minigame-prototype/reference/style.md') ?? '');
  writeFileSync(new URL('SKILL.md', out), files.get('minigame-prototype/SKILL.md') ?? '');
  writeFileSync(new URL('template.html', out), template());
  console.log(`dist/minigame-kit/minigame-prototype.zip (${pictures.length} pictures): upload it in Claude Desktop (Settings, Capabilities, Skills)`);
  console.log('dist/minigame-kit/template.html: the template as it plays; style.md, version.json and pictures/ as Pages publishes them');
}
