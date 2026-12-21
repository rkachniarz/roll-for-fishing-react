// Browser checks against the real page, in headless Chromium.
//
//   npm run verify                 all checks
//   node tools/verify.mjs strike   only the checks whose label contains "strike"
//   npm run verify:laptop          laptop mode, on a slower machine (below)
//
// Starts its own static server, so it needs nothing else running. Chromium
// only for now, as in SuperRollies (docs/decisions.md, D6). Screenshots of
// each viewport go to dist/verify/ (not tracked) for a look by eye.

import { chromium } from 'playwright';
import { spawn, spawnSync } from 'node:child_process';
import { mkdir, readFile } from 'node:fs/promises';
import { decodePng } from './sprite-png.mjs';

/** The port the checks serve on: `VERIFY_PORT` when set (some machines allow only certain ports), else 8123. */
const PORT = Number(process.env.VERIFY_PORT) || 8123;
const BASE = `http://localhost:${PORT}/`;
const ARGS = process.argv.slice(2);
/**
 * Laptop mode (`--laptop`, or VERIFY_LAPTOP=1), for the owner's laptop, which is
 * slower than the main PC (2026-12-09). Some checks race the game's animations:
 * they look at the dice, the floating words or a dialog's 400 ms guard a fixed
 * time after a tap, and on a slow machine Playwright's own round trips eat that
 * time, so they failed there while the game was fine. In laptop mode such a
 * check (`racy`) still runs, but a miss prints SLOW and does not fail the run;
 * a click meant to land inside a guard is not made at all, since one that lands
 * late goes through and breaks the rest of the check; and the art sheet gets
 * longer to build. Every racy check still counts on the main PC.
 */
const LAPTOP = ARGS.includes('--laptop') || process.env.VERIFY_LAPTOP === '1';
const ONLY = ARGS.find((a) => !a.startsWith('--'));
/** How long the whole art sheet may take to build: 107 s on the laptop before D230. */
const ART_SHEET_TIMEOUT = LAPTOP ? 300000 : 30000;
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true };
const ODD_PHONE = { viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true };
// The owner's Pixel 9 Pro at its default "High resolution" (960 device pixels across), as read off a screenshot.
const PIXEL = { viewport: { width: 427, height: 830 }, deviceScaleFactor: 2.25, isMobile: true, hasTouch: true };
const DESKTOP = { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 };

let failures = 0;
let slow = 0;
function report(name, ok, detail = '') {
  if (!ok) failures++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  - ' + detail : ''}`);
}
/** A check that races the animations: in laptop mode a miss is SLOW, not a failure (see LAPTOP). */
function racy(name, ok, detail = '') {
  if (ok || !LAPTOP) return report(name, ok, detail);
  slow++;
  console.log(`SLOW  ${name}${detail ? '  - ' + detail : ''}  (laptop mode: not counted)`);
}
/** In laptop mode, a click meant to land inside a dialog's guard is skipped (see LAPTOP); says so. */
function skipOnLaptop(name) {
  if (!LAPTOP) return false;
  slow++;
  console.log(`SKIP  ${name}  (laptop mode)`);
  return true;
}

/** The log's lines, as text. */
const logText = async (page) => (await page.textContent('#log')) ?? '';
/** The game's clock, which the page keeps out of sight (R16.4). */
const clockShown = (page) => page.getAttribute('#world', 'data-clock');
const closePane = async (page) => {
  if (await page.isVisible('#pane')) await page.click('#paneClose');
};
/**
 * The welcome at the start of a new game (R17.3): its last choices, each
 * after the dialog's 400 ms guard, until it closes.
 */
const passWelcome = async (page) => {
  try {
    await page.waitForSelector('#event[open]', { timeout: 2000 });
  } catch {
    return;
  }
  for (let i = 0; i < 6 && (await page.isVisible('#event[open]')); i++) {
    await page.waitForTimeout(450);
    await page.click('#eventChoices button:last-child');
  }
};
/** From the title screen: New game, a slot, and character creation's defaults; past the welcome. */
const newGameIn = async (page, slot) => {
  await page.click('#titleNew');
  await page.click(`#slot-${slot}`);
  await page.click('#createStart');
  await passWelcome(page);
};
/** From the title screen: Load game, a slot. */
const loadFrom = async (page, slot) => {
  await page.waitForSelector('#title[open]', { timeout: 15000 });
  await page.click('#titleLoad');
  await page.click(`#slot-${slot}`);
};
/** Opens the dev bench from the menu. */
const openBench = async (page) => {
  await page.click('#menu');
  await page.click('#openBench');
};

const server = spawn('npx', ['serve', '.', '--listen', String(PORT), '--no-port-switching'], {
  stdio: 'ignore',
  shell: true,
});
await waitForServer();
const browser = await chromium.launch();
await mkdir('dist/verify', { recursive: true });

/**
 * A fresh page at `query`, with page errors collected. `fn` gets the page and
 * a tap helper that taps the middle of the water. With `query` null, `fn`
 * opens its own page.
 */
/**
 * At a fishing spot's overview, taps its water to go to the close-up, where the line goes out (17.2, D270).
 * @param {import('playwright').Page} page
 * @param {boolean} [touch]
 */
async function toCloseUp(page, touch = false) {
  const water = await page.getAttribute('body', 'data-water');
  if (!water) return;
  const p = JSON.parse(water);
  if (touch) await page.touchscreen.tap(p.x, p.y);
  else await page.mouse.click(p.x, p.y);
  await page.waitForSelector('body[data-close="1"]', { timeout: 2000 });
}

async function check(label, device, query, fn) {
  if (ONLY && !label.includes(ONLY)) return;
  const context = await browser.newContext(device);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  try {
    // A null query: a page other than the game (the content editor), which `fn` opens.
    if (query !== null) {
      await page.goto(BASE + query);
      await page.waitForSelector('body[data-phase="idle"]', { timeout: 15000 });
      // A fresh browser has no save: a new game in slot 1, with character creation's defaults.
      await newGameIn(page, 1);
    }
    // A tap that fishes: with `?closeup` (D270, D271) on the overview it goes to the close-up first, and with the line
    // out it strikes the bobber; without it, the middle of the scene.
    const tap = async () => {
      const at = (/** @type {number} */ x, /** @type {number} */ y) => (device.hasTouch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
      await toCloseUp(page, device.hasTouch);
      const bobber = await page.getAttribute('body', 'data-bobber');
      if (bobber) {
        const p = JSON.parse(bobber);
        return at(p.x, p.y);
      }
      const box = await page.locator('#scene').boundingBox();
      return at(box.x + box.width / 2, box.y + box.height * 0.45);
    };
    await fn(page, tap);
  } catch (e) {
    // The first line, and what was in the way if something was.
    const lines = e.message.split('\n');
    report(label, false, [lines[0], ...lines.filter((l) => /intercepts|not visible|not stable/.test(l)).slice(-1)].join(' | '));
  }
  report(`${label}: no page errors`, errors.length === 0, errors.join(' | '));
  await context.close();
}

for (const [name, device] of [
  ['phone', PHONE],
  ['phone at dpr 2.625', ODD_PHONE],
  ['Pixel 9 Pro', PIXEL],
  ['desktop', DESKTOP],
]) {
  await check(`layout on ${name}`, device, '?seed=1', async (page) => {
    const m = await page.evaluate(() => {
      const c = /** @type {HTMLCanvasElement} */ (document.getElementById('scene'));
      const r = c.getBoundingClientRect();
      return { w: c.width, h: c.height, css: r.width, cssH: r.height, dpr: devicePixelRatio, vw: innerWidth, vh: innerHeight };
    });
    // 256 tall, and 256 to 320 wide: strips either side of the play area (D93).
    report(`layout on ${name}: scene drawn 256 tall, 256-320 wide`, m.h === 256 && m.w >= 256 && m.w <= 320, `${m.w}×${m.h}`);
    const scale = (m.cssH * m.dpr) / 256;
    report(
      `layout on ${name}: scaled by a whole number of device pixels`,
      Math.abs(scale - Math.round(scale)) < 0.01 && scale >= 1 && Math.abs((m.css * m.dpr) / m.w - scale) < 0.01,
      `×${scale.toFixed(3)}`,
    );
    report(`layout on ${name}: scene fits the screen width`, m.css <= m.vw - 4, `${m.css.toFixed(1)} of ${m.vw}`);
    if (device.isMobile) {
      // Less the margins and border, the scene loses under one scale step.
      report(`layout on ${name}: scene fills the width`, m.css >= m.vw - 8 - Math.round(scale) / m.dpr, `${m.css.toFixed(1)} of ${m.vw}`);
    }
    const hud = await page.evaluate(() => {
      const box = (/** @type {string} */ sel) => /** @type {Element} */ (document.querySelector(sel)).getBoundingClientRect();
      const buttons = [...document.querySelectorAll('.bar .bar-button')].map((b) => b.getBoundingClientRect());
      return {
        square: buttons.every((b) => Math.abs(b.width - b.height) < 1),
        inside: buttons.every((b) => b.left >= 0 && b.right <= innerWidth && b.bottom <= innerHeight),
        log: box('#log').height,
        logBottom: box('.log-frame').bottom,
        scroll: document.documentElement.scrollWidth - innerWidth,
        vh: innerHeight,
      };
    });
    report(`layout on ${name}: the row's buttons are square and on screen`, hud.square && hud.inside);
    report(`layout on ${name}: the log has room and ends on screen`, hud.log >= 100 && hud.logBottom <= hud.vh, `${hud.log.toFixed(0)} px tall`);
    report(`layout on ${name}: no sideways scrolling`, hud.scroll <= 0, `${hud.scroll} px`);
    await page.screenshot({ path: `dist/verify/${name.replace(/\W+/g, '-')}.png` });
  });
}

await check('panes over the scene', PHONE, '?seed=1', async (page) => {
  // The map isn't here yet: it shows once there are two places (12.1), checked below.
  for (const id of ['player', 'journal', 'bucket', 'menu']) {
    await page.click(`#${id}`);
    const open = (await page.isVisible('#pane')) && (await page.getAttribute(`#${id}`, 'aria-pressed')) === 'true';
    report(`panes: ${id} opens`, open);
    await page.screenshot({ path: `dist/verify/pane-${id}.png` });
  }
  // The menu is a box in the middle of the scene, and no line goes out past it (D94).
  const centred = await page.evaluate(() => {
    const p = /** @type {Element} */ (document.getElementById('pane')).getBoundingClientRect();
    const s = /** @type {Element} */ (document.getElementById('scene')).getBoundingClientRect();
    return Math.abs(p.left + p.width / 2 - (s.left + s.width / 2)) < 2 && Math.abs(p.top + p.height / 2 - (s.top + s.height / 2)) < 2;
  });
  report('panes: the menu sits in the middle of the scene', centred);
  await page.keyboard.press('Space');
  await page.waitForTimeout(200);
  report('panes: no casting with the menu open', (await page.getAttribute('body', 'data-phase')) === 'idle');
  // On a phone a tap on the scene closes it, and casts nothing (D162).
  const box = await page.locator('#scene').boundingBox();
  await page.touchscreen.tap(box.x + 12, box.y + 12);
  await page.waitForTimeout(200);
  report('panes: a tap on the scene closes the menu', !(await page.isVisible('#pane')) && (await page.getAttribute('body', 'data-phase')) === 'idle');
  await page.click('#menu');
  await page.click('#menu');
  report('panes: a second tap closes it', !(await page.isVisible('#pane')));
  await page.click('#journal');
  await page.click('#paneClose');
  report('panes: the close button closes it', !(await page.isVisible('#pane')));
  // The bag is its own pane, over the log, open alongside the others (D83).
  await page.click('#bag');
  await page.click('#bucket');
  report('panes: the bag stays open beside another pane', (await page.isVisible('#bagPane')) && (await page.isVisible('#pane')));
  report('panes: the bag button shows it is open', (await page.getAttribute('#bag', 'aria-pressed')) === 'true');
  await page.screenshot({ path: 'dist/verify/pane-bag.png' });
  const names = await page.locator('#bagPane .tab').allTextContents();
  report('panes: the bag has its four tabs', names.join(',') === 'Equipment,Consumables,Stuff,Junk', names.join(','));
  await page.click('#bagClose');
  report('panes: the bag closes on its own', !(await page.isVisible('#bagPane')) && (await page.isVisible('#pane')));
});

/** Taps (or clicks) the scene's water to the right, clear of a pane down the left side. */
const tapBeside = async (page, touch) => {
  const box = await page.locator('#scene').boundingBox();
  const x = box.x + box.width - 8;
  const y = box.y + box.height * 0.6;
  if (touch) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
};

await check('panes: on a phone a tap on the scene closes them first (D162)', PHONE, '?seed=1&wait=6000', async (page) => {
  await page.click('#bucket');
  await tapBeside(page, true);
  await page.waitForTimeout(200);
  report('pane tap: the pane closes', !(await page.isVisible('#pane')));
  report('pane tap: no line goes out', (await page.getAttribute('body', 'data-phase')) === 'idle');
  await page.click('#bag');
  await tapBeside(page, true);
  await page.waitForTimeout(200);
  report('pane tap: the bag closes, and no line goes out', !(await page.isVisible('#bagPane')) && (await page.getAttribute('body', 'data-phase')) === 'idle');
  await page.waitForTimeout(400);
  await tapBeside(page, true);
  await page.waitForSelector('body[data-phase="waiting"]', { timeout: 2000 });
  report('pane tap: the next tap casts', true);
});

await check('panes: on a wide screen a click on the scene casts with a pane open (D162)', DESKTOP, '?seed=1&wait=6000', async (page) => {
  await page.click('#bucket');
  await tapBeside(page, false);
  await page.waitForSelector('body[data-phase="waiting"]', { timeout: 2000 });
  report('pane tap wide: the line goes out and the pane stays', await page.isVisible('#pane'));
});

await check('the map: going to another spot (D101, 12.1)', PHONE, '?seed=1', async (page) => {
  // A new game knows only the reedy shore: no map button (12.1).
  report('map: no button with one place to go', (await page.evaluate(() => getComputedStyle(/** @type {Element} */ (document.getElementById('map'))).visibility)) === 'hidden');
  // The town opened, as the nightfall event does (D130), and the save loaded again.
  await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('roll-for-fishing:save:1') ?? '{}');
    save.places = { ...save.places, town: 'open' };
    localStorage.setItem('roll-for-fishing:save:1', JSON.stringify(save));
  });
  await page.reload();
  await loadFrom(page, 1);
  await page.waitForSelector('body[data-phase="idle"]', { timeout: 15000 });
  await page.click('#map');
  report('map: opens over the screen', await page.isVisible('#mapPopup .map-sheet'));
  const marks = await page.locator('.map-mark').evaluateAll((els) => els.map((e) => `${e.getAttribute('aria-label')}${e.classList.contains('here') ? '*' : ''}`));
  report('map: the reedy shore, red, and the town', marks.join(', ') === 'The reedy shore*, The town', marks.join(', '));
  report('map: names where the player is', ((await page.textContent('.map-spot-name')) ?? '') === 'The reedy shore');
  const fits = await page.evaluate(() => {
    const r = /** @type {Element} */ (document.querySelector('.map-sheet')).getBoundingClientRect();
    return r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && r.width > 0.8 * Math.min(innerWidth, innerHeight);
  });
  report('map: most of the screen, all on it', fits);
  await page.screenshot({ path: 'dist/verify/map.png' });
  // On a touch screen the first tap names the spot, the second goes.
  const town = /** @type {{ x: number, y: number, width: number, height: number }} */ (await page.locator('.map-mark[aria-label="The town"]').boundingBox());
  // A little off the circle: a finger needn't be exact.
  const tapTown = () => page.touchscreen.tap(town.x + town.width / 2 - 4, town.y + town.height / 2 + 6);
  await tapTown();
  report('map: a first tap names the spot', ((await page.textContent('.map-spot-name')) ?? '') === 'The town' && (await page.isVisible('#mapPopup')));
  await tapTown();
  await page.waitForTimeout(300);
  report('map: a second tap goes there, and the map closes', (await logText(page)).includes('You move to the square.') && !(await page.isVisible('#mapPopup')), await logText(page));
});

await check('the map on a wide screen: a mouse over a spot names it (12.1)', DESKTOP, '?seed=1', async (page) => {
  await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('roll-for-fishing:save:1') ?? '{}');
    save.places = { ...save.places, town: 'open', river: 'open' };
    for (const spot of ['swamp', 'still-water', 'rocky-shore', 'open-water', 'deep-water']) save.known[`lake:spot:${spot}`] = 'heard';
    save.known['river:spot:river-mouth'] = 'heard';
    save.known['river:spot:lower-river'] = 'heard';
    save.known['river:spot:upper-river'] = 'heard'; // told of only, by the dwarf gourmet (D247)
    save.places['mage-tower'] = 'open';
    localStorage.setItem('roll-for-fishing:save:1', JSON.stringify(save));
  });
  await page.reload();
  await loadFrom(page, 1);
  await page.waitForSelector('body[data-phase="idle"]', { timeout: 15000 });
  await page.click('#map');
  report('map: every spot drawn on it', (await page.locator('.map-mark').count()) === 11, String(await page.locator('.map-mark').count()));
  const box = /** @type {{ x: number, y: number, width: number, height: number }} */ (await page.locator('.map-mark[aria-label="The swamp"]').boundingBox());
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  report('map: the swamp named under the mouse', ((await page.textContent('.map-spot-name')) ?? '') === 'The swamp');
  await page.screenshot({ path: 'dist/verify/map-wide.png' });
  await page.keyboard.press('Escape');
  report('map: Escape closes it', !(await page.isVisible('#mapPopup')));
  await page.click('#map');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(300);
  report('map: a click goes there', (await logText(page)).includes('You move to the swamp.'));
});

await check('the content editor (7.5)', DESKTOP, null, async (page) => {
  const fork = await readFile('content/items/bent-fork.json', 'utf8');
  const frog = await readFile('content/events/frog.md', 'utf8');
  // The browser's own private folder stands in for the picker: a content folder with two files.
  await page.goto(`http://localhost:${PORT}/editor.html`);
  await page.evaluate(async ({ fork, frog }) => {
    const opfs = await navigator.storage.getDirectory();
    const content = await opfs.getDirectoryHandle('content', { create: true });
    const put = async (/** @type {string} */ dir, /** @type {string} */ name, /** @type {string} */ text) => {
      const w = await (await (await content.getDirectoryHandle(dir, { create: true })).getFileHandle(name, { create: true })).createWritable();
      await w.write(text);
      await w.close();
    };
    await put('items', 'bent-fork.json', fork);
    await put('events', 'frog.md', frog);
    /** @type {any} */ (window).showDirectoryPicker = async () => opfs;
  }, { fork, frog });
  await page.click('#openFolder');
  await page.click('nav button:has-text("items")');
  await page.click('#files button:has-text("bent-fork")');
  // The form draws once the schemas have loaded.
  await page.waitForSelector('.field > label', { timeout: 5000 });
  await page.screenshot({ path: 'dist/verify/editor-item.png' });
  const label = await page.locator('.field > label').allTextContents();
  report('editor: a form from the item schema', label.includes('name') && label.includes('rarity'), label.join(', '));
  await page.fill('.field:has(> label:text-is("name")) input', 'Bent fork, edited');
  await page.dispatchEvent('.field:has(> label:text-is("name")) input', 'change');
  report('editor: a field typed in marks the file changed', ((await page.textContent('#status')) ?? '').includes('changed, not saved'));
  await page.click('#save');
  // ": saved." exactly: "changed, not saved" holds the word too.
  await page.waitForSelector('#status:has-text(": saved.")', { timeout: 3000 });
  const saved = await page.evaluate(async () => {
    const opfs = await navigator.storage.getDirectory();
    const file = await (await (await (await opfs.getDirectoryHandle('content')).getDirectoryHandle('items')).getFileHandle('bent-fork.json')).getFile();
    return file.text();
  });
  const data = JSON.parse(saved);
  report('editor: saved into the file, the rest kept', data.name === 'Bent fork, edited' && data.id === 'bent-fork' && saved.endsWith('}\n'), JSON.stringify([data.name, data.id, saved.slice(-3)]));
  report('editor: its keys in their order', Object.keys(data).join() === Object.keys(JSON.parse(fork)).join());
  await page.click('nav button:has-text("events")');
  await page.click('#files button:has-text("frog")');
  report('editor: an event as text', ((await page.inputValue('textarea.event')) ?? '').startsWith('---\nid: frog'));
  await page.screenshot({ path: 'dist/verify/editor.png' });
});

await check('each spot looks different until painted (4.2); the open water by default (D171)', PHONE, '?dev&seed=1', async (page) => {
  /** @type {string[]} */
  const looks = [];
  /** @type {string[]} */
  const paintings = [];
  for (const [location, spot] of [['lake', 'reedy-shore'], ['lake', 'swamp'], ['lake', 'rocky-shore'], ['lake', 'deep-water'], ['river', 'upper-river'], ['river', 'river-mouth'], ['mage-tower', 'the-first-pool']]) {
    await openBench(page);
    await page.selectOption('#dev-location', location);
    await page.selectOption('#dev-spot', spot);
    await page.waitForTimeout(300);
    // The look painted, to compare (the water moves, so two pictures of one spot differ too).
    looks.push((await page.getAttribute('body', 'data-spot-look')) ?? 'null');
    paintings.push(`${spot}:${(await page.getAttribute('canvas', 'data-painting')) ?? ''}`);
    // The swamp's ghost greets every arrival (owner's item 24): its dialog is
    // passed after the look is read, since backing away leaves the swamp.
    if (await page.isVisible('#event[open]')) {
      await page.waitForTimeout(450);
      await page.click('#eventChoices button:last-child');
    } else {
      await closePane(page);
      await page.waitForTimeout(300);
      // The scene alone, to look at.
      await page.locator('canvas').first().screenshot({ path: `dist/verify/spot-${spot}.png` });
    }
  }
  report(
    'each spot looks different until painted: seven spots, seven looks',
    // Reedy Shore is the plain scene: no look is its look, so null may come once.
    new Set(looks).size === looks.length,
    `${new Set(looks).size} different`,
  );
  report(
    'a spot without a painting of its own shows the open water',
    paintings.join(' ') === 'reedy-shore:reedy swamp:swamp rocky-shore:open deep-water:open upper-river:open river-mouth:river the-first-pool:open',
    paintings.join(' '),
  );
});

await check('strike after the splash', PHONE, '?seed=1&wait=700', async (page, tap) => {
  await tap();
  await page.waitForSelector('body[data-phase="waiting"]', { timeout: 2000 });
  await page.waitForSelector('body[data-phase="bite"]', { timeout: 3000 });
  await page.screenshot({ path: 'dist/verify/bite.png' });
  await tap();
  await page.waitForSelector('body[data-phase="done"]', { timeout: 2000 });
  const floated = (await page.textContent('.floater')) ?? '';
  await page.waitForTimeout(250);
  await page.screenshot({ path: 'dist/verify/strike-floater.png' });
  await page.waitForSelector('body:not([data-dice])', { timeout: 3000 });
  const log = await logText(page);
  const detail = await page.textContent('#log .roll');
  report('strike after the splash: an outcome with a roll', /You caught: \[.*\]|got away!/.test(log), log);
  report('strike after the splash: the d20 roll is shown', /d20: \d+/.test(detail ?? ''), detail);
  racy('strike after the splash: "Fast strike!" floats over the bobber', floated === 'Fast strike!', floated);
  report('strike after the splash: no milliseconds anywhere', !/ ms\b/.test(log + floated), log);
  const gone = await page.waitForFunction(() => document.querySelectorAll('.floater').length === 0, null, { timeout: 4000 }).then(() => true, () => false);
  report('strike after the splash: the words fade and go', gone);
  report("strike after the splash: the fish's roll stays hidden", /needed \?/.test(detail ?? ''), detail);
});

await check("the fish's roll from level 1", PHONE, '?dev&seed=1&wait=600', async (page, tap) => {
  await openBench(page);
  await page.fill('#dev-xp', '10');
  await page.press('#dev-xp', 'Enter');
  await page.fill('#dev-fishFind', '100');
  await page.press('#dev-fishFind', 'Enter');
  await closePane(page);
  await tap();
  await page.waitForSelector('body[data-phase="bite"]', { timeout: 3000 });
  await tap();
  await page.waitForSelector('body[data-phase="done"]', { timeout: 2000 });
  await page.waitForSelector('body:not([data-dice])', { timeout: 3000 });
  const detail = (await page.textContent('#log .roll')) ?? '';
  report("the fish's roll from level 1: the number it needed is shown", /needed \d+\./.test(detail), detail);
});

await check('advantage shows both dice', PHONE, '?dev&seed=1&wait=600', async (page, tap) => {
  await openBench(page);
  for (const [name, value] of [['fishFind', '100'], ['playerVantage', '1']]) {
    await page.fill(`#dev-${name}`, value);
    await page.press(`#dev-${name}`, 'Enter');
  }
  await closePane(page);
  await tap();
  await page.waitForSelector('body[data-phase="bite"]', { timeout: 3000 });
  await tap();
  await page.waitForSelector('body[data-phase="done"]', { timeout: 2000 });
  await page.waitForSelector('body:not([data-dice])', { timeout: 3000 });
  const detail = (await page.textContent('#log .roll')) ?? '';
  const dropped = Number(await page.textContent('#log .roll s'));
  const kept = Number(/d20: \d+ (\d+)/.exec(detail)?.[1]);
  report('advantage: the die that did not count is struck through, before the one that did', dropped >= 1 && kept >= dropped, detail);
});

await check('dice roll over the scene, then the catch flies (D99)', PHONE, '?dev&seed=1&wait=600', async (page, tap) => {
  await openBench(page);
  for (const [name, value] of [['fishFind', '100'], ['playerVantage', '1']]) {
    await page.fill(`#dev-${name}`, value);
    await page.press(`#dev-${name}`, 'Enter');
  }
  await closePane(page);
  await tap();
  await page.waitForSelector('body[data-phase="bite"]', { timeout: 3000 });
  await tap();
  await page.waitForSelector('body[data-phase="done"]', { timeout: 2000 });
  report('dice: out while they roll', (await page.locator('body[data-dice]').count()) === 1);
  racy('dice: the roll waits for them to land', (await page.locator('#log .roll').count()) === 0);
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'dist/verify/dice-rolling.png' });
  await page.waitForSelector('#log .roll', { timeout: 2000 });
  await page.waitForTimeout(150);
  await page.screenshot({ path: 'dist/verify/dice-landed.png' });
  const detail = (await page.textContent('#log .roll')) ?? '';
  const total = /= (\d+)/.exec(detail)?.[1];
  const floated = await page.locator('.floater.roll, .floater.crit').allTextContents();
  racy('dice: the total floats up over the die', total !== undefined && floated.includes(total), `${floated} vs ${detail}`);
  racy('dice: no catch flies before they go', (await page.locator('.flying-icon').count()) === 0);
  await page.waitForSelector('body:not([data-dice])', { timeout: 3000 });
  racy('dice: then the catch flies', (await page.locator('.flying-icon').count()) === 1 || !/You caught/.test(await logText(page)));
});

await check("the fish's dice, once its roll shows (6.8)", PHONE, '?dev&seed=1&wait=600', async (page, tap) => {
  await openBench(page);
  for (const [name, value] of [['xp', '10'], ['fishFind', '100'], ['fishVantage', '1']]) {
    await page.fill(`#dev-${name}`, value);
    await page.press(`#dev-${name}`, 'Enter');
  }
  await closePane(page);
  await tap();
  await page.waitForSelector('body[data-phase="bite"]', { timeout: 3000 });
  await tap();
  await page.waitForSelector('#log .roll', { timeout: 3000 });
  await page.waitForTimeout(150);
  await page.screenshot({ path: 'dist/verify/fish-dice.png' });
  const detail = (await page.textContent('#log .roll')) ?? '';
  const needed = /needed (\d+)/.exec(detail)?.[1];
  const floated = await page.locator('.floater.fish').allTextContents();
  racy("the fish's dice: its total floats over its die", needed !== undefined && floated.includes(needed), `${floated} vs ${detail}`);
});

await check('everything waits for the dice (D202)', DESKTOP, '?dev&seed=1&wait=600', async (page) => {
  await openBench(page);
  // A catch for sure: every roll lands it.
  for (const [name, value] of [['fishFind', '100'], ['naturalCatch', '1'], ['fishingSkill', '99']]) {
    await page.fill(`#dev-${name}`, value);
    await page.press(`#dev-${name}`, 'Enter');
  }
  await page.click('#bucket');
  const count = () => page.textContent('#paneBody .muted');
  const xp = () => page.evaluate(() => /** @type {HTMLElement} */ (document.getElementById('xpFill')).style.width);
  const before = { count: await count(), xp: await xp() };
  // The pane covers the scene's left: the water at its right.
  const box = await page.locator('#scene').boundingBox();
  const water = () => page.mouse.click(box.x + box.width - 60, box.y + box.height * 0.6);
  await water();
  await page.waitForSelector('body[data-phase="bite"]', { timeout: 3000 });
  await water();
  await page.waitForSelector('body[data-phase="done"]', { timeout: 2000 });
  const rolling = { dice: await page.getAttribute('body', 'data-dice'), count: await count(), xp: await xp() };
  report('waits for the dice: the bucket and the XP bar hold while they roll', rolling.dice === '' && rolling.count === before.count && rolling.xp === before.xp, JSON.stringify({ before, rolling }));
  await page.waitForSelector('body:not([data-dice])', { timeout: 3000 });
  const after = { count: await count(), xp: await xp() };
  report('waits for the dice: then they change', /You caught/.test(await logText(page)) && after.count !== before.count && after.xp !== before.xp, JSON.stringify({ before, after }));
});

await check("the dive's dice (D202)", PHONE, '?dev&seed=1&wait=600', async (page, tap) => {
  // The dive is Deep Dive's, at level 5 (D218).
  await warriorAtLevel5(page);
  await openBench(page);
  for (const [name, value] of [['fishFind', '100'], ['fishDifficulty', '99']]) {
    await page.fill(`#dev-${name}`, value);
    await page.press(`#dev-${name}`, 'Enter');
  }
  await closePane(page);
  for (let i = 0; i < 6; i++) {
    await tap();
    await page.waitForSelector('body[data-phase="bite"]', { timeout: 3000 });
    await tap();
    await page.waitForSelector('body[data-phase="done"]', { timeout: 2000 });
    await page.waitForSelector('body:not([data-dice])', { timeout: 3000 });
    if (/got away/.test(await logText(page))) break;
    await page.waitForTimeout(600);
  }
  await page.keyboard.press('1');
  await page.waitForSelector('body[data-dive-fish]', { timeout: 2000 });
  const fish = JSON.parse((await page.getAttribute('body', 'data-dive-fish')) ?? '[]').filter(Boolean);
  // The fish swims on: tapped where it is now.
  const at = fish[0];
  await page.touchscreen.tap(at.x, at.y);
  await page.waitForSelector('body[data-dice]', { timeout: 1000 });
  report("the dive's dice: thrown over the scene, not squares on the page", (await page.locator('.dive-die').count()) === 0);
  report("the dive's dice: the log waits for them to land", !/Underwater:/.test(await logText(page)));
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'dist/verify/dive-dice-rolling.png' });
  await page.waitForSelector('body[data-dice="landed"]', { timeout: 2000 });
  await page.waitForTimeout(100);
  await page.screenshot({ path: 'dist/verify/dive-dice.png' });
  const log = await logText(page);
  const line = /Underwater: d20 \d+, (\d+) against (\d+)/.exec(log);
  const floated = await page.locator('.floater').allTextContents();
  racy("the dive's dice: then the log, and both totals float", line !== null && floated.includes(line[1]) && floated.includes(line[2]), `${floated} | ${log.slice(-120)}`);
  // The losing die greys as they land (D208): its grey face in the screenshot, whole pixels so the colour is exact.
  const shot = decodePng(await readFile('dist/verify/dive-dice.png'));
  const greys = new Set(['c9c4ba', 'aca69b', '8c867c', '6a655d']);
  let grey = 0;
  for (let i = 0; i < shot.rgba.length; i += 4) {
    if (greys.has([0, 1, 2].map((k) => shot.rgba[i + k].toString(16).padStart(2, '0')).join(''))) grey++;
  }
  racy("the dive's dice: the losing die greys", grey > 20, `${grey} grey pixels`);
});

await check('perks: a badge, then a choice in the character pane', PHONE, '?dev&seed=1', async (page) => {
  await openBench(page);
  await page.selectOption('#dev-class', 'fish-fighter');
  await page.fill('#dev-xp', '50');
  await page.press('#dev-xp', 'Enter');
  await closePane(page);
  report('perks: the character button shows a badge for a perk to choose', await page.locator('#player.badge').isVisible());
  await page.click('#player');
  const heading = (await page.textContent('#perkChoice h3')) ?? '';
  report('perks: level 1 gave its perk; the choice is for level 2', /level 2/.test(heading), heading);
  report('perks: Learn waits for a pick', await page.isDisabled('#learnPerk'));
  await page.click('#perkChoice .perk >> nth=0');
  await page.click('#learnPerk');
  await page.click('#perkChoice [data-perk="heavy-hand"]');
  await page.screenshot({ path: 'dist/verify/perk-choice.png' });
  await page.click('#learnPerk');
  report('perks: every level chosen, the choice goes', (await page.locator('#perkChoice').count()) === 0);
  report('perks: three perks taken', (await page.locator('#perksTaken li').count()) === 3);
  report('perks: the badge goes', (await page.locator('#player.badge').count()) === 0);
  const log = await logText(page);
  report('perks: the log says what was learnt', /You learn Jump In..*You learn Heavy Hand./s.test(log), log);
  await page.screenshot({ path: 'dist/verify/perks-taken.png' });
});

/** From the bench: a warrior at level 5, with Battle Focus at 3 and Deep Dive at 5, so Jump In dives (D218). */
async function warriorAtLevel5(page) {
  await openBench(page);
  await page.selectOption('#dev-class', 'fish-fighter');
  await page.fill('#dev-xp', '250');
  await page.press('#dev-xp', 'Enter');
  await closePane(page);
  await page.click('#player');
  for (const pick of ['nth=0', '[data-perk="battle-focus"]', 'nth=0', '[data-perk="deep-dive"]']) {
    await page.click(pick.startsWith('nth') ? `#perkChoice .perk >> ${pick}` : `#perkChoice ${pick}`);
    await page.click('#learnPerk');
  }
  await closePane(page);
}

/** From the bench: a warrior at level 3, with Battle Focus as the level-3 pick. */
async function warriorAtLevel3(page) {
  await openBench(page);
  await page.selectOption('#dev-class', 'fish-fighter');
  await page.fill('#dev-xp', '50');
  await page.press('#dev-xp', 'Enter');
  await closePane(page);
  await page.click('#player');
  await page.click('#perkChoice .perk >> nth=0');
  await page.click('#learnPerk');
  await page.click('#perkChoice [data-perk="battle-focus"]');
  await page.click('#learnPerk');
  await closePane(page);
}

await check('action bar: on the scene, a next-cast ability and its cooldown', PHONE, '?dev&seed=1&wait=600', async (page, tap) => {
  report('action bar: hidden before any ability', await page.isHidden('#actions'));
  const sceneBefore = await page.locator('#scene').boundingBox();
  await warriorAtLevel3(page);
  report('action bar: two abilities', (await page.locator('#actions .action').count()) === 2);
  const actions = await page.locator('#actions').boundingBox();
  const wrap = await page.locator('#sceneWrap').boundingBox();
  // D120: drawn on the scene's bottom left, inside it with a margin.
  report(
    'action bar: on the scene, bottom left',
    actions.x > wrap.x && actions.x < wrap.x + 20 && actions.y + actions.height < wrap.y + wrap.height && actions.y + actions.height > wrap.y + wrap.height - 20,
    `${JSON.stringify(actions)} in ${JSON.stringify(wrap)}`,
  );
  const sceneAfter = await page.locator('#scene').boundingBox();
  report('action bar: the scene keeps its size', sceneAfter.width === sceneBefore.width && sceneAfter.height === sceneBefore.height);
  report('action bar: Jump In is greyed out until something lights it', await page.locator('[data-ability="jump-in"].unusable').isVisible());
  await page.tap('[data-ability="battle-focus"]');
  report('action bar: a used next-cast ability is armed and on the buff bar', await page.locator('[data-ability="battle-focus"].armed').isVisible() && (await page.locator('#buffBar .buff[data-id="battle-focus"]').count()) === 1);
  await page.screenshot({ path: 'dist/verify/action-bar.png' });
  await tap();
  await page.waitForSelector('body[data-phase="bite"]', { timeout: 3000 });
  await tap();
  await page.waitForSelector('body[data-phase="done"]', { timeout: 2000 });
  await page.waitForSelector('body:not([data-dice])', { timeout: 3000 });
  const detail = (await page.textContent('#log .roll')) ?? '';
  const left = (await page.textContent('[data-ability="battle-focus"] .action-cd')) ?? '';
  report('action bar: after an attempt, the cooldown shows the casts left', left === '12', left);
  report('action bar: the buff did its job', /Battle Focus/.test(detail) || !/d20/.test(detail), detail);
});

await check('the title after a game: nothing of the game left over the water (13.23)', PHONE, '?dev&seed=1&wait=600', async (page, tap) => {
  // A warrior's bar, a cooldown and a buff: all drawn over the scene, outside the HUD the title hides.
  await warriorAtLevel3(page);
  await page.tap('[data-ability="battle-focus"]');
  await tap();
  await page.waitForSelector('body[data-phase="bite"]', { timeout: 3000 });
  await tap();
  await page.waitForSelector('body[data-phase="done"]', { timeout: 2000 });
  await page.waitForSelector('body:not([data-dice])', { timeout: 3000 });
  report('title after a game: a cooldown showing before leaving', ((await page.textContent('[data-ability="battle-focus"] .action-cd')) ?? '') !== '');
  await page.click('#menu');
  await page.click('#mainMenu');
  await page.waitForSelector('#title[open]', { timeout: 2000 });
  // Whatever over the scene still shows something: only the canvas should.
  const left = await page.evaluate(() =>
    [...(/** @type {HTMLElement} */ (document.getElementById('sceneWrap'))).children]
      .filter((el) => el.id !== 'scene' && el.checkVisibility() && (el.textContent?.trim() || el.children.length))
      .map((el) => el.id || el.className),
  );
  await page.screenshot({ path: 'dist/verify/title-after-game.png' });
  report('title after a game: nothing left over the water', left.length === 0, left.join());
  report('title after a game: no dice out', await page.evaluate(() => document.body.dataset.dice === undefined));
});

await check('action bar: Jump In lights up when a fish gets away', PHONE, '?dev&seed=1&wait=600', async (page, tap) => {
  await warriorAtLevel3(page);
  await openBench(page);
  for (const [name, value] of [['fishFind', '100'], ['fishDifficulty', '99']]) {
    await page.fill(`#dev-${name}`, value);
    await page.press(`#dev-${name}`, 'Enter');
  }
  await closePane(page);
  // A strike against an impossible fish, until one gets away (a natural 20 still lands it).
  for (let i = 0; i < 4; i++) {
    await tap();
    await page.waitForSelector('body[data-phase="bite"]', { timeout: 3000 });
    await tap();
    await page.waitForSelector('body[data-phase="done"]', { timeout: 2000 });
    await page.waitForSelector('body:not([data-dice])', { timeout: 3000 });
    if (/got away/.test(await logText(page))) break;
    await page.waitForTimeout(600);
  }
  report('action bar: Jump In glows', await page.locator('[data-ability="jump-in"].lit').isVisible());
  await page.screenshot({ path: 'dist/verify/action-lit.png' });
  const bucket = await page.getAttribute('#bucket', 'aria-label');
  // How many fish the bucket holds before (a natural 20 may have landed one).
  const inBucket = async () => {
    await page.click('#bucket');
    const n = Number(/(\d+) of \d+/.exec((await page.textContent('#paneBody')) ?? '')?.[1] ?? -1);
    await closePane(page);
    return n;
  };
  const held = await inBucket();
  await page.keyboard.press('1');
  const log = await logText(page);
  // Jump In as first meant (D218): under the water, the target flying in onto the fish that got away.
  report('action bar: key 1 uses it, and the Fighter jumps in', /You use Jump In\.You jump in after it!/.test(log), log.slice(-160));
  await page.waitForSelector('body[data-place="jump"]', { timeout: 1000 });
  report('jump in: no dive, no timer', await page.isHidden('#diveTimer'));
  await page.waitForTimeout(120);
  await page.screenshot({ path: 'dist/verify/jump-in-flying.png' });
  await page.waitForSelector('body[data-jump-locked]', { timeout: 2000 });
  await page.screenshot({ path: 'dist/verify/jump-in.png' });
  report('action bar: then it cools down', (await page.textContent('[data-ability="jump-in"] .action-cd')) === '10');
  report('action bar: no longer lit', (await page.locator('[data-ability="jump-in"].lit').count()) === 0, bucket ?? '');
  // A tap away from the cross does nothing: the other fish can't be taken.
  const box = await page.locator('#scene').boundingBox();
  const fish = JSON.parse((await page.getAttribute('body', 'data-jump')) ?? 'null');
  const away = { x: fish.x < box.x + box.width / 2 ? box.x + box.width - 6 : box.x + 6, y: box.y + 6 };
  await page.touchscreen.tap(away.x, away.y);
  await page.waitForTimeout(100);
  report('jump in: a tap away from the cross does nothing', (await page.getAttribute('body', 'data-place')) === 'jump');
  // The fish swims on: tapped where it is now, inside the cross.
  const at = JSON.parse((await page.getAttribute('body', 'data-jump')) ?? 'null');
  await page.touchscreen.tap(at.x, at.y);
  await page.waitForSelector('body[data-place="water"]', { timeout: 1000 });
  const landed = await logText(page);
  report('jump in: one tap in the cross lands it, no roll, back on the shore', /into submission. Into the bucket it goes./.test(landed) && !/Underwater/.test(landed), landed.slice(-160));
  await page.screenshot({ path: 'dist/verify/jump-in-landed.png' });
  const now = await inBucket();
  report('jump in: the fish is in the bucket', held >= 0 && now === held + 1, `${held} -> ${now}`);
});

await check('junk is landed without a roll', PHONE, '?seed=4&wait=600', async (page, tap) => {
  await tap();
  await page.waitForSelector('body[data-phase="bite"]', { timeout: 3000 });
  await tap();
  await page.waitForSelector('body[data-phase="done"]', { timeout: 2000 });
  await page.waitForSelector('body:not([data-dice])', { timeout: 3000 });
  const log = await logText(page);
  report('junk: no d20', !/d20/.test(log), log);
  // Whichever junk this seed brings up: the check doesn't change when the junk list does.
  const junk = /You caught: \[([^\]]+)\]/.exec(log)?.[1] ?? '';
  report('junk: in the log as a link', junk !== '', log);
  report('junk: its icon flies to the bag', (await page.locator('.flying-icon').count()) === 1);
  await page.waitForTimeout(150);
  await page.screenshot({ path: 'dist/verify/catch-flight.png' });
  await page.waitForTimeout(1200);
  report('junk: and disappears', (await page.locator('.flying-icon').count()) === 0);
  // The last link: the welcome may have given something before it (R17.3).
  await page.click('#log .link >> nth=-1');
  const tip = (await page.textContent('.tip')) ?? '';
  report('junk: a tap on the link shows its tooltip', junk !== '' && tip.startsWith(junk), tip);
  await page.click('#bag');
  // Junk, or a white find (Loot Find makes them likelier, D213): under its own tab either way.
  /** @type {string[]} */
  let slots = [];
  for (const tab of ['junk', 'stuff']) {
    await page.click(`#tab-${tab}`);
    slots = /** @type {string[]} */ (await page.locator('#bagBody .slot:not(.empty)').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label'))));
    if (slots.some((l) => l?.startsWith(junk))) break;
  }
  report('junk: in the bag, under Junk or Stuff', slots.some((l) => l?.startsWith(junk)), slots.join(', '));
  await page.screenshot({ path: 'dist/verify/bag.png' });
  await page.click('#player');
  const rod = await page.getAttribute('[data-slot="rod"]', 'aria-label');
  report('junk: the stick is equipped', rod === 'A stick with some string tied to it', rod ?? '');
});

await check('strike too early', DESKTOP, '?seed=1&wait=6000', async (page, tap) => {
  await tap();
  await page.waitForSelector('body[data-phase="waiting"]');
  await page.waitForTimeout(300);
  await tap();
  await page.waitForSelector('body[data-phase="done"]', { timeout: 2000 });
  await page.waitForSelector('body:not([data-dice])', { timeout: 3000 });
  report('strike too early: pulled out', (await logText(page)).includes('Too early!'));
  report('strike too early: says so over the bobber', (await page.textContent('.floater')) === 'Too early!');
});

await check('no strike: the fish is gone after 3 s', DESKTOP, '?seed=1&wait=500', async (page, tap) => {
  await tap();
  await page.waitForSelector('body[data-phase="bite"]', { timeout: 3000 });
  await page.waitForSelector('body[data-phase="done"]', { timeout: 4000 });
  report('no strike: too slow', (await logText(page)).includes('Too slow'));
  report('no strike: the pause', (await page.textContent('#status')) === 'The bobber bobs back up…');
});

await check('a missed splash: pause, cast again, then reel in', DESKTOP, '?seed=1&wait=500', async (page, tap) => {
  await tap();
  await page.waitForSelector('body[data-phase="done"]', { timeout: 5000 });
  await page.waitForSelector('body[data-phase="waiting"]', { timeout: 7000 });
  report('missed splash: the line counts as cast again after the pause', true);
  await page.waitForSelector('body[data-phase="done"]', { timeout: 5000 });
  // Reeled in: the pause ends with the line out of the water, not cast again.
  const ready = await page
    .waitForFunction(() => document.getElementById('status')?.textContent === 'Tap to cast again.', null, { timeout: 9000 })
    .then(() => true, () => false);
  report('missed splash: a second miss reels in', ready && (await page.getAttribute('body', 'data-phase')) === 'done');
  report('missed splash: ready to cast', (await page.textContent('#status')) === 'Tap to cast again.');
});

await check('saving', PHONE, '?seed=1&wait=600', async (page, tap) => {
  await page.click('#player');
  const who = await page.textContent('#paneBody');
  report('saving: the character is shown', /Level 0/.test(who ?? ''), who);
  await closePane(page);
  // A new game starts on a random morning (D85).
  const [h, m] = ((await clockShown(page)) ?? '').split(':').map(Number);
  const later = `${String(h + (m === 30 ? 1 : 0)).padStart(2, '0')}:${m === 30 ? '00' : '30'}`;
  await tap();
  await page.waitForSelector('body[data-phase="bite"]', { timeout: 3000 });
  await tap();
  await page.waitForSelector('body[data-phase="done"]', { timeout: 2000 });
  await page.waitForSelector('body:not([data-dice])', { timeout: 3000 });
  report('saving: a cast takes 30 minutes', (await clockShown(page)) === later, `${h}:${m} -> ${await clockShown(page)}`);
  await page.reload();
  await page.waitForSelector('#title[open]', { timeout: 15000 });
  await page.screenshot({ path: 'dist/verify/title.png' });
  report('saving: a reload opens the title screen', !(await page.isVisible('#create')));
  report('saving: Continue is offered for the game played last', await page.isVisible('#titleContinue'));
  await page.click('#titleLoad');
  report('saving: empty slots can\'t be loaded', await page.isDisabled('#slot-2'));
  report('saving: the slot says who is in it', /Level 0|level 0/.test((await page.textContent('#slot-1')) ?? ''), (await page.textContent('#slot-1')) ?? '');
  await page.screenshot({ path: 'dist/verify/title-load.png' });
  await page.click('#slot-1');
  report('saving: the game is back', (await clockShown(page)) === later);

  await tap();
  await page.waitForSelector('body[data-phase="waiting"]', { timeout: 2000 });
  await page.reload();
  await loadFrom(page, 1);
  report('saving: leaving mid-cast voids the cast, no time passes', (await clockShown(page)) === later);
});

await check('new game', DESKTOP, '?seed=5', async (page) => {
  page.on('dialog', (d) => d.accept());
  await page.click('#menu');
  await page.click('#mainMenu');
  await page.waitForSelector('#title[open]', { timeout: 2000 });
  await page.click('#titleNew');
  await page.click('#slot-2');
  await page.waitForSelector('#create[open]', { timeout: 2000 });
  await page.click('#createGender label:nth-child(2)');
  await page.click('#createClass label:nth-child(3)');
  const name = await page.inputValue('#createName');
  await page.screenshot({ path: 'dist/verify/character-creation.png' });
  await page.click('#createStart');
  await passWelcome(page);
  await page.click('#player');
  const who = (await page.textContent('#pane')) ?? '';
  report('new game: back to character creation, and the choices stick', who.includes('Rogue Fisherwoman') && who.includes(name), who);
  await closePane(page);
  await page.click('#menu');
  await page.click('#mainMenu');
  await page.click('#titleLoad');
  const filled = [await page.isDisabled('#slot-1'), await page.isDisabled('#slot-2'), await page.isDisabled('#slot-3')];
  report('new game: in its own slot, the first game kept', filled.join() === 'false,false,true', filled.join());
});

await check('the creator: a people, the face part by part, then the face on the character (8.13, D188)', PHONE, '?seed=5', async (page) => {
  page.on('dialog', (d) => d.accept());
  await page.click('#menu');
  await page.click('#mainMenu');
  await page.waitForSelector('#title[open]', { timeout: 2000 });
  await page.click('#titleNew');
  await page.click('#slot-2');
  await page.waitForSelector('#create[open]', { timeout: 2000 });
  const face = () => page.evaluate(() => /** @type {HTMLCanvasElement} */ (document.querySelector('#createFace canvas')).toDataURL());
  const faceSize = () => page.evaluate(() => /** @type {HTMLElement} */ (document.querySelector('#createFace canvas')).getBoundingClientRect().width);
  const untouched = await page.textContent('#createTitle');
  await page.click('#createRerollName');
  const heading = [untouched, await page.textContent('#createTitle'), await page.inputValue('#createName')];
  report("the creator: the heading becomes the character's name once it is rolled (D189)", heading[0] === 'A new fisher' && heading[1] === heading[2], heading.join(' / '));
  await page.click('#createPeople label:has-text("Dwarf")');
  const small = await faceSize();
  await page.click('#createTabLook');
  const big = await faceSize();
  report('the creator: the face at least 30% bigger on the appearance page (D189)', big >= small * 1.3, `${small} -> ${big}`);
  const pages = [await page.isVisible('#createLook'), await page.isVisible('#createWho')];
  report('the creator: the appearance on a page of its own', pages.join() === 'true,false', pages.join());
  const rows = await page.evaluate(() => [...document.querySelectorAll('.look-part')].map((r) => /** @type {HTMLElement} */ (r).dataset.part));
  report('the creator: a dwarf has beards to pick and no tusks', rows.includes('beard') && !rows.includes('tusks'), rows.join(', '));
  report('the creator: no hat to pick and no roll per part (D189)', !rows.includes('hat') && (await page.locator('.look-part .roll').count()) === 0, rows.join(', '));
  // Scrolled to the last part, the face and Go fishing are still in sight.
  await page.locator('.look-part').last().scrollIntoViewIfNeeded();
  const inSight = await page.evaluate(() => {
    const box = /** @type {HTMLElement} */ (document.querySelector('#create')).getBoundingClientRect();
    const at = (/** @type {string} */ sel) => /** @type {HTMLElement} */ (document.querySelector(sel)).getBoundingClientRect();
    const face = at('#createFace');
    const go = at('#createStart');
    return face.top >= box.top && face.bottom <= box.bottom && go.top >= box.top && go.bottom <= box.bottom;
  });
  report('the creator: the face and Go fishing stay put while the parts scroll (D189)', inSight);
  const before = await face();
  const which = await page.textContent('.look-part[data-part="skin"] .which');
  await page.click('.look-part[data-part="skin"] button:nth-of-type(2)');
  report('the creator: an arrow changes the part and the face', (await page.textContent('.look-part[data-part="skin"] .which')) !== which && (await face()) !== before);
  const once = await face();
  await page.click('#createRollLook');
  report('the creator: the roll gives another face', (await face()) !== once);
  await page.screenshot({ path: 'dist/verify/creator-look.png' });
  report('the creator: Go fishing in reach on a phone', await page.isVisible('#createStart'));
  await page.click('#createStart');
  await passWelcome(page);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('roll-for-fishing:save:2') ?? '{}').character?.look);
  report('the creator: the look saved with the character', saved?.people === 'dwarf' && saved.beard !== 'none', JSON.stringify(saved));
  const button = await page.getAttribute('#player canvas', 'width');
  await page.click('#player');
  const pane = await page.getAttribute('#playerFace canvas', 'width');
  report("the creator: the face on the character's button and in its pane", button === '32' && pane === '64', `${button}, ${pane}`);
  await page.screenshot({ path: 'dist/verify/creator-pane.png' });
});

await check('new game over a slot: the old game stays until the character is made', DESKTOP, '?seed=5', async (page) => {
  page.on('dialog', (d) => d.accept());
  const before = await page.evaluate(() => localStorage.getItem('roll-for-fishing:save:1'));
  await page.click('#menu');
  await page.click('#mainMenu');
  await page.waitForSelector('#title[open]', { timeout: 2000 });
  await page.click('#titleNew');
  await page.click('#slot-1');
  await page.waitForSelector('#create[open]', { timeout: 2000 });
  report('new game over a slot: kept during creation', (await page.evaluate(() => localStorage.getItem('roll-for-fishing:save:1'))) === before);
  // Left by the X, then by the browser's Back: the title screen each time, the game still there (D189).
  await page.click('#createClose');
  const byX = [await page.isVisible('#create'), await page.isVisible('#titleContinue'), await page.evaluate(() => location.hash)];
  report('the creator: the X leaves for the title screen', byX.join() === 'false,true,', byX.join());
  await page.click('#titleNew');
  await page.click('#slot-1');
  await page.waitForSelector('#create[open]', { timeout: 2000 });
  await page.goBack();
  await page.waitForSelector('#title[open]', { timeout: 2000 });
  const byBack = [await page.isVisible('#create'), await page.isVisible('#titleContinue')];
  report("the creator: the browser's Back leaves for the title screen", byBack.join() === 'false,true', byBack.join());
  await page.click('#titleNew');
  await page.click('#slot-1');
  await page.waitForSelector('#create[open]', { timeout: 2000 });
  // The tab closed during creation: the game is still there to continue.
  await page.reload();
  await page.waitForSelector('#title[open]', { timeout: 15000 });
  report('new game over a slot: Continue after leaving creation', await page.isVisible('#titleContinue'));
});

await check('two tabs on one slot: the one behind stops (C7)', DESKTOP, '?seed=5', async (page) => {
  /** @type {string[]} */
  const said = [];
  page.on('dialog', (d) => {
    said.push(d.message());
    d.accept();
  });
  // Another tab plays on: its save lands in the slot.
  const other = await page.context().newPage();
  await other.goto(BASE + '?seed=5');
  const written = await other.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('roll-for-fishing:save:1') ?? '{}');
    save.time += 60_000;
    const text = JSON.stringify(save);
    localStorage.setItem('roll-for-fishing:save:1', text);
    return text;
  });
  await page.waitForSelector('#title[open]', { timeout: 15000 });
  report('two tabs: the tab behind says so', said.some((m) => /another tab/.test(m)), said.join(' | '));
  report('two tabs: the other tab\'s game is kept', (await page.evaluate(() => localStorage.getItem('roll-for-fishing:save:1'))) === written);
  await other.close();
});

await check('storage blocked: the game still starts and plays (C1)', DESKTOP, null, async (page) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('The operation is insecure.', 'SecurityError');
      },
    });
  });
  await page.goto(BASE + '?seed=1');
  await page.waitForSelector('#title[open]', { timeout: 15000 });
  await newGameIn(page, 1);
  await page.waitForSelector('body[data-phase="idle"]', { timeout: 5000 });
  report('storage blocked: a new game starts', !(await page.isVisible('#title')));
  report('storage blocked: the player is told it isn\'t saved', /can't be saved/.test((await page.textContent('#errors')) ?? ''), (await page.textContent('#errors')) ?? '');
});

await check('the collection (9.4)', PHONE, '?dev&seed=1&wait=600', async (page, tap) => {
  await openBench(page);
  await page.fill('#dev-fishFind', '100');
  await page.press('#dev-fishFind', 'Enter');
  await closePane(page);
  await tap();
  await page.waitForSelector('body[data-phase="bite"]', { timeout: 3000 });
  await tap();
  await page.waitForSelector('body[data-phase="done"]', { timeout: 2000 });
  await page.waitForSelector('body:not([data-dice])', { timeout: 3000 });
  const caught = /You caught: \[([^\]]+)\]/.exec(await logText(page));
  await page.click('#journal');
  const shown = await page.locator('#paneBody .collection .slot').count();
  report('the collection: the fish caught is in it', !caught || shown === 1, `${caught?.[1] ?? 'nothing caught'}, ${shown} shown`);
  if (shown) await page.click('#paneBody .collection .slot');
  report('the collection: a tap shows its records', !caught || !shown || /caught,/.test((await page.textContent('.tip')) ?? ''), (await page.textContent('.tip')) ?? '');
  await page.screenshot({ path: 'dist/verify/collection.png' });
});

await check('a save to a file and back (9.3)', DESKTOP, '?seed=7', async (page) => {
  page.on('dialog', (d) => d.accept());
  await page.click('#menu');
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#exportSave')]);
  const file = await download.path();
  report('save to a file: downloaded, named for the character', /^roll-for-fishing-.+-\d{4}-\d\d-\d\d\.json$/.test(download.suggestedFilename()), download.suggestedFilename());
  await page.click('#mainMenu');
  await page.waitForSelector('#title[open]', { timeout: 2000 });
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.click('#titleImport')]);
  await chooser.setFiles(file);
  await page.waitForSelector('#slot-3', { timeout: 2000 });
  report('load from a file: asks which slot', /Which slot for/.test((await page.textContent('#titlePrompt')) ?? ''));
  await page.click('#slot-3');
  await page.click('#menu');
  await page.click('#mainMenu');
  await page.click('#titleLoad');
  const filled = [await page.isDisabled('#slot-1'), await page.isDisabled('#slot-3')];
  report('load from a file: the game is in slot 3 too', filled.join() === 'false,false', filled.join());
});

await check('sound (9.2)', PHONE, '?seed=1&wait=600', async (page, tap) => {
  await page.click('#menu');
  await page.click('#openSettings');
  report('sound: a volume in the settings, at 60', (await page.inputValue('#sound-volume')) === '60');
  await page.fill('#sound-volume', '30');
  await page.dispatchEvent('#sound-volume', 'change');
  const kept = await page.evaluate(() => JSON.parse(localStorage.getItem('roll-for-fishing:settings') ?? '{}').sound);
  report('sound: the volume is kept', kept === 30, String(kept));
  await closePane(page);
  // A whole cast with sound on: the cast, the splash, the dice, the outcome.
  await tap();
  await page.waitForSelector('body[data-phase="bite"]', { timeout: 3000 });
  await tap();
  await page.waitForSelector('body[data-phase="done"]', { timeout: 2000 });
  await page.waitForSelector('body:not([data-dice])', { timeout: 3000 });
});

await check('settings: the light theme', PHONE, '?seed=6', async (page) => {
  await page.click('#menu');
  await page.click('#openSettings');
  await page.click('#theme-light');
  report('settings: the page turns light', (await page.getAttribute('html', 'data-theme')) === 'light');
  await closePane(page);
  await page.click('#bag');
  await page.screenshot({ path: 'dist/verify/light-theme.png' });
  await page.reload();
  await page.waitForSelector('#title[open]', { timeout: 15000 });
  report('settings: kept after a reload', (await page.getAttribute('html', 'data-theme')) === 'light');
  await page.screenshot({ path: 'dist/verify/light-title.png' });
});

await check('settings: the background, plain or the pattern (D144)', DESKTOP, '?seed=6', async (page) => {
  const layer = () => page.evaluate(() => getComputedStyle(document.body, '::before').backgroundImage);
  await page.click('#menu');
  await page.click('#openSettings');
  await page.click('#theme-light');
  report('settings: the light theme has its tabletop by default', (await layer()).includes('data:image/png'));
  await page.click('#background-plain');
  report('settings: a plain background leaves only the colour', !(await layer()).includes('data:image/png'));
  await page.reload();
  await page.waitForSelector('#title[open], body[data-phase="idle"]', { timeout: 15000 });
  report('settings: the plain background is kept after a reload', (await page.getAttribute('html', 'data-background')) === 'plain');
});

await check('settings: the font', DESKTOP, '?seed=6', async (page) => {
  const font = () => page.evaluate(() => getComputedStyle(document.body).fontFamily);
  report('settings: Alegreya Sans by default (D132)', (await font()).startsWith('"Alegreya Sans"'), await font());
  await page.click('#menu');
  await page.click('#openSettings');
  report('settings: Clear is chosen', await page.isChecked('#font-clear'));
  await page.click('#font-pixel');
  report('settings: Pixel turns the page to Pixelify Sans', (await font()).startsWith('"Pixelify Sans"'), await font());
  await page.reload();
  await page.waitForSelector('#title[open]', { timeout: 15000 });
  report('settings: the font is kept after a reload', (await font()).startsWith('"Pixelify Sans"'), await font());
});

await check('settings: no dice (D99)', PHONE, '?seed=1&wait=700', async (page, tap) => {
  await page.click('#menu');
  await page.click('#openSettings');
  report('settings: dice are shown at first', await page.isChecked('#show-dice'));
  await page.click('#show-dice');
  await page.screenshot({ path: 'dist/verify/settings.png' });
  await closePane(page);
  await tap();
  await page.waitForSelector('body[data-phase="bite"]', { timeout: 3000 });
  await tap();
  await page.waitForSelector('body[data-phase="done"]', { timeout: 2000 });
  report('settings: with no dice, the roll is in the log at once', (await page.locator('body[data-dice]').count()) === 0 && (await page.locator('#log .roll').count()) === 1);
  await page.reload();
  await page.waitForSelector('#title[open]', { timeout: 15000 });
  const kept = await page.evaluate(() => JSON.parse(localStorage.getItem('roll-for-fishing:settings') ?? '{}').dice);
  report('settings: no dice, kept after a reload', kept === false, String(kept));
});

await check('the close-up at the water (17.2, D270, behind ?closeup since D271)', PIXEL, '?closeup&seed=2&wait=1500', async (page) => {
  report('close-up: a new game opens on the overview', (await page.getAttribute('body', 'data-close')) === '' && Boolean(await page.getAttribute('body', 'data-water')));
  await toCloseUp(page, true);
  const box = await page.locator('#scene').boundingBox();
  const at = (/** @type {number} */ x, /** @type {number} */ y) => page.touchscreen.tap(box.x + (box.width * x) / 256, box.y + (box.height * y) / 256);
  await at(128, 100);
  await page.waitForSelector('body[data-phase="waiting"]', { timeout: 2000 });
  await page.waitForSelector('body[data-phase="bite"]', { timeout: 3000 });
  await page.screenshot({ path: 'dist/verify/close-up.png' });
  // Beside the bobber, far off: nothing.
  const bob = JSON.parse((await page.getAttribute('body', 'data-bobber')) || '{}');
  const off = { x: bob.x > box.x + box.width / 2 ? box.x + 20 : box.x + box.width - 20, y: box.y + box.height * 0.1 };
  await page.touchscreen.tap(off.x, off.y);
  await page.waitForTimeout(150);
  report('close-up: a tap away from the bobber strikes nothing', (await page.getAttribute('body', 'data-phase')) === 'bite');
  // The bank: the line is given up, and back to the overview.
  await at(128, 248);
  await page.waitForSelector('body[data-close=""]', { timeout: 2000 });
  report('close-up: the bank goes back, the line given up', (await page.getAttribute('body', 'data-phase')) === 'done' && Boolean(await page.getAttribute('body', 'data-water')));
});

await check('keyboard: space casts and strikes', DESKTOP, '?seed=2&wait=600', async (page) => {
  await page.keyboard.press(' ');
  await page.waitForSelector('body[data-phase="bite"]', { timeout: 3000 });
  await page.keyboard.press(' ');
  await page.waitForSelector('body[data-phase="done"]', { timeout: 2000 });
  await page.waitForSelector('body:not([data-dice])', { timeout: 3000 });
  report('keyboard: a full cast with the space bar', true);
});

await check('?dev shows the bench', DESKTOP, '?dev&seed=3', async (page) => {
  await page.click('#menu');
  report('?dev: the bench is in the menu', await page.isVisible('#openBench'));
  await page.click('#openBench');
  report('?dev: seed shown for replay', /seed=3/.test((await page.textContent('#devBench')) ?? ''));
  report('?dev: game values shown', (await page.inputValue('#dev-strikeLimit')) === '3000');
  await page.fill('#dev-strikeLimit', '4000');
  await page.press('#dev-strikeLimit', 'Enter');
  await page.click('#paneTitle');
  report('?dev: a value can be changed', (await page.inputValue('#dev-strikeLimit')) === '4000');
  report('?dev: an empty bucket button', await page.isVisible('text=Empty bucket'));
  await page.screenshot({ path: 'dist/verify/dev-bench.png' });
});

await check('the buff bar', DESKTOP, '?dev&seed=3', async (page) => {
  await openBench(page);
  await page.click('text=+ Fish Find buff, 3 casts');
  await page.click('text=+ Fish Find buff, 2 min');
  await page.click('text=+ debuff, 90 s');
  report('buff bar: two buffs, one debuff', (await page.locator('.buffs .buff').count()) === 2 && (await page.locator('.debuffs .buff').count()) === 1);
  const corners = await page.locator('.buff-left').allTextContents();
  // The 90 s debuff rounds to 2m, or to 1m once a slow run has ticked it below 90 s.
  report('buff bar: casts and time in the corner', /^3 2m [12]m$/.test(corners.join(' ')), corners.join(' '));
  await page.hover('.buffs .buff >> nth=0');
  report('buff bar: hovering describes it', /\+4 Fish Find/.test((await page.textContent('.buff-tip')) ?? ''));
  await page.screenshot({ path: 'dist/verify/buff-bar.png' });
  await page.click('.debuffs .buff', { button: 'right' });
  report("buff bar: a debuff can't be cancelled", (await page.locator('.debuffs .buff').count()) === 1);
  await page.click('.buffs .buff >> nth=0', { button: 'right' });
  report('buff bar: right-click cancels a buff', (await page.locator('.buffs .buff').count()) === 1);
  await page.click('.buffs .buff >> nth=0');
  report('buff bar: a click on it is not a cast', (await page.getAttribute('body', 'data-phase')) === 'idle');
});

await check('surface features', PHONE, '?dev&seed=1&wait=600', async (page) => {
  await openBench(page);
  // The old schools are retired and off the bench (D203): schools form in the pool now (D157).
  const offered = await page.locator('#dev-feature option').allTextContents();
  report('surface features: the bench offers no schools', offered.length > 0 && !offered.some((o) => o.startsWith('school:')), offered.join(', '));
  // A glint is small (radius 8): seed 1's cast lands inside it, where seed 3's scatters past.
  await page.selectOption('#dev-feature', 'glint');
  await page.click('text=Spawn in the middle');
  await closePane(page);
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'dist/verify/surface-feature.png' });
  const box = await page.locator('#scene').boundingBox();
  // The middle of the reedy shore's water (x 40-216, y 118-180, D117), where the bench spawned it.
  await page.touchscreen.tap(box.x + (box.width * 128) / 256, box.y + (box.height * 149) / 256);
  await page.waitForSelector('body[data-phase="waiting"]', { timeout: 2000 });
  const log = await logText(page);
  report('surface features: landing in one says so', log.includes('Your bobber lands in something glinting in the water.'), log);
});

await check('class fish (D114)', PHONE, '?dev&seed=3', async (page) => {
  await openBench(page);
  await page.selectOption('#dev-champion', 'witch');
  await page.click('#dev-champion-spawn');
  await closePane(page);
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'dist/verify/class-fish.png' });
  const debuff = page.locator('.debuffs .buff');
  report('class fish: a debuff while the witch is on the spot', (await debuff.count()) === 1);
  await debuff.first().click();
  const tip = (await page.textContent('.buff-tip')) ?? '';
  report('class fish: its tooltip names the witch and her spell', tip.startsWith('Witch: '), tip);
});

await check('the sky', PHONE, '?dev&seed=3', async (page) => {
  await openBench(page);
  const bench = page.locator('#devBench');
  /** @param {string} season @param {string} cell */
  const weather = async (season, cell) => {
    await bench.locator('select').nth(2).selectOption(season);
    await bench.locator('select').nth(3).selectOption(cell);
    await page.click('text=Set weather');
  };
  // Heavy rain at dusk (spring, 20:00).
  for (let i = 0; i < 2; i++) await page.click('text=+6 hours');
  await weather('spring', '8');
  await closePane(page);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'dist/verify/sky-rain-dusk.png' });
  // A winter blizzard at night (02:00).
  await openBench(page);
  for (let i = 0; i < 3; i++) await page.click('text=+1 season');
  await page.click('text=+6 hours');
  await weather('winter', '16');
  await closePane(page);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'dist/verify/sky-blizzard-night.png' });
  const shown = [await page.textContent('#timeOfDay'), await page.textContent('#seasonDay'), await page.getAttribute('#weather', 'data-icon')].join(' ');
  // The date without a weekday (D202): "Winter 5".
  report('the sky: the time and weather are shown, no weekday', /^Night \w+ \d+ weather\/snow$/.test(shown) && !/Mon|Tue|Wed|Thu|Fri|Sat|Sun/.test(shown), shown);
  await page.click('#weather');
  report('the sky: a tap on the weather names it', (await page.textContent('.tip .tip-title')) === 'Blizzard', (await page.textContent('.tip')) ?? '');
  // And the moon's phase under it (D168).
  report('the sky: the weather tip names the moon', /^The moon: .+/.test((await page.textContent('.tip p:nth-child(2)')) ?? ''), (await page.textContent('.tip')) ?? '');
  await page.screenshot({ path: 'dist/verify/weather-name.png' });
});

// The sky as its own layer (12.4, D169), behind the reedy shore (facing east):
// the scene notes what it drew on the canvas (data-sky), since a WebGL canvas
// can't be read back.
await check('the sky layer', PHONE, '?seed=1', async (page) => {
  /** Puts the save at a game minute, under a clear sky, the moon full at `full`; then loads it. */
  const at = async (time, full) => {
    await page.evaluate(([time, full]) => {
      const save = JSON.parse(localStorage.getItem('roll-for-fishing:save:1') ?? '{}');
      save.time = time;
      save.fullMoonAt = full;
      save.weather = { ...save.weather, clouds: 0, precipitation: 0 };
      localStorage.setItem('roll-for-fishing:save:1', JSON.stringify(save));
    }, [time, full]);
    await page.reload();
    await loadFrom(page, 1);
    await page.waitForSelector('body[data-phase="idle"]', { timeout: 15000 });
    await closePane(page);
    await page.waitForTimeout(2500);
    return JSON.parse((await page.getAttribute('#scene', 'data-sky')) ?? 'null');
  };
  const day = 6 * 1440; // the seventh day of spring, near the equinox: the sun rises in the east
  const dawn = await at(day + 390, day - 7 * 1440);
  report('the sky layer: a spring sunrise shows the sun in front, low, with glitter on the water', Boolean(dawn?.sun && dawn.glitter && !dawn.moon), JSON.stringify(dawn));
  report('the sky layer: the sun stands over the horizon (row 110)', Boolean(dawn?.sun) && Number(dawn.sun.split(',')[1]) < dawn.horizon, JSON.stringify(dawn));
  await page.locator('#scene').screenshot({ path: 'dist/verify/sky-layer-dawn.png' });
  const night = await at(day + 1170, day + 1170);
  report('the sky layer: a full moon rising in the evening, stars, its glitter', Boolean(night?.moon && night.stars && night.glitter && !night.sun), JSON.stringify(night));
  await page.locator('#scene').screenshot({ path: 'dist/verify/sky-layer-moon.png' });
});

// Clouds that follow the weather (12.5, D170), behind the reedy shore: what the
// sky layer drew (data-sky's clouds), and a screenshot of each.
await check('the clouds', PHONE, '?seed=1', async (page) => {
  /** Puts the save at spring noon in a weather; then loads it and reads what the sky drew. */
  const under = async (weather) => {
    await page.evaluate((weather) => {
      const save = JSON.parse(localStorage.getItem('roll-for-fishing:save:1') ?? '{}');
      save.time = 6 * 1440 + 720;
      save.weather = { ...save.weather, season: 'spring', temperature: 12, wind: 2, precipitation: 0, ...weather };
      localStorage.setItem('roll-for-fishing:save:1', JSON.stringify(save));
    }, weather);
    await page.reload();
    await loadFrom(page, 1);
    await page.waitForSelector('body[data-phase="idle"]', { timeout: 15000 });
    await closePane(page);
    await page.waitForTimeout(2500);
    return JSON.parse((await page.getAttribute('#scene', 'data-sky')) ?? 'null');
  };
  const scattered = await under({ cell: 5, clouds: 2, description: 'weather.spring.weathers.5.descriptions.0' });
  // How many heaps comes from the scenery stream, whose position depends on how many frames drew before the sky did:
  // on the laptop it drew 2 (my reading of why; racy in laptop mode).
  racy('the clouds: "Scattered clouds rush through the sky" draws its own heaps', scattered?.clouds?.from === 'description' && scattered.clouds.count >= 3 && !scattered.clouds.backdrop, JSON.stringify(scattered));
  await page.locator('#scene').screenshot({ path: 'dist/verify/clouds-scattered.png' });
  const black = await under({ cell: 2, clouds: 5, precipitation: 4, description: 'weather.spring.weathers.2.descriptions.0' });
  report('the clouds: Hail is black, a storm overcast over the whole sky, no sun', black?.clouds?.level === 5 && /^storm-/.test(black.clouds.backdrop ?? '') && !black.sun, JSON.stringify(black));
  await page.locator('#scene').screenshot({ path: 'dist/verify/clouds-black.png' });
  const fog = await under({ cell: 3, clouds: 0, precipitation: 2, description: 'weather.spring.weathers.3.descriptions.0' });
  report('the clouds: mist hides the sky', fog?.clouds?.from === 'fog' && /^fog-/.test(fog.clouds.backdrop ?? ''), JSON.stringify(fog));
  await page.locator('#scene').screenshot({ path: 'dist/verify/clouds-mist.png' });
});

await check('a full bucket', PHONE, '?dev&seed=1&wait=600', async (page, tap) => {
  await openBench(page);
  for (const [name, value] of [['fishingSkill', '100'], ['fishFind', '100']]) {
    await page.fill(`#dev-${name}`, value);
    await page.press(`#dev-${name}`, 'Enter');
  }
  await page.click('text=Fill bucket');
  await closePane(page);
  await tap();
  await page.waitForSelector('body[data-phase="bite"]', { timeout: 3000 });
  await tap();
  await page.waitForSelector('#release[open]', { timeout: 2000 });
  await page.screenshot({ path: 'dist/verify/full-bucket.png' });
  const options = await page.locator('#releaseList button').count();
  report('a full bucket: the new fish and the bucket to choose from', options >= 2, `${options} options`);
  // On a phone the strike's own click lands on the dialog as it opens: ignored.
  if (!skipOnLaptop('a full bucket: a click as it opens lets nothing go')) {
    await page.click('#releaseList button >> nth=0', { delay: 0 });
    report('a full bucket: a click as it opens lets nothing go', await page.isVisible('#release'));
  }
  await page.waitForTimeout(450);
  await page.click('#releaseList button >> nth=1');
  report('a full bucket: the choice closes it', !(await page.isVisible('#release')));
  report('a full bucket: the log says so', /You let the .* go\./.test(await logText(page)));
  await page.click('#bucket');
  const full = (await page.textContent('#paneBody')) ?? '';
  report('a full bucket: 16 of 16 in the bucket pane', full.includes('16 of 16 fish'), full);
  await page.screenshot({ path: 'dist/verify/bucket.png' });
});

await check('two treasures (Fence)', PHONE, '?dev&seed=1&wait=600', async (page, tap) => {
  await openBench(page);
  for (const [name, value] of [['biteCertain', '-1'], ['treasureFind', '1000'], ['findChoice', '1']]) {
    await page.fill(`#dev-${name}`, value);
    await page.press(`#dev-${name}`, 'Enter');
  }
  await closePane(page);
  await tap();
  await page.waitForSelector('body[data-phase="bite"]', { timeout: 3000 });
  await tap();
  await page.waitForSelector('#release[open]', { timeout: 4000 });
  await page.screenshot({ path: 'dist/verify/two-treasures.png' });
  const title = await page.textContent('#releaseTitle');
  const options = await page.locator('#releaseList button').count();
  report('two treasures: a dialog with both to choose from', title === 'Two finds' && options === 2, `${title}, ${options} options`);
  await page.waitForTimeout(450);
  await page.click('#releaseList button >> nth=1');
  report('two treasures: the choice closes it', !(await page.isVisible('#release')));
  report('two treasures: the log says which was kept', /You keep .*\. The other sinks back/.test(await logText(page)));
});

await check("a white item's XP in the log (the Rogue's, D214)", PHONE, '?dev&seed=1&wait=600', async (page, tap) => {
  await openBench(page);
  for (const [name, value] of [['biteCertain', '-1'], ['treasureFind', '-1000'], ['stuffFind', '1000'], ['whiteItemXp', '50']]) {
    await page.fill(`#dev-${name}`, value);
    await page.press(`#dev-${name}`, 'Enter');
  }
  await closePane(page);
  await tap();
  await page.waitForSelector('body[data-phase="bite"]', { timeout: 3000 });
  await tap();
  await page.waitForTimeout(300);
  const log = await logText(page);
  report('white item XP: the find says what it gave', /You caught: [^.]*\. \+\d+ XP\./.test(log), log.slice(-200));
});

await check('the town: the inn, the innkeeper, the room (R17)', DESKTOP, '?dev&seed=1', async (page) => {
  await openBench(page);
  await page.selectOption('#dev-event', 'nightfall');
  await page.click('#devBench button:text-is("Start")');
  await page.waitForSelector('#event[open]', { timeout: 2000 });
  await page.waitForTimeout(450);
  await page.click('#eventChoices button:has-text("Go straight to the inn")');
  await page.waitForSelector('#event[open]', { timeout: 2000 });
  await page.waitForFunction(() => document.querySelector('#eventTitle')?.textContent === 'The innkeeper', null, { timeout: 2000 }).catch(() => {});
  report('the town: the innkeeper greets the player', (await page.textContent('#eventTitle')) === 'The innkeeper');
  report('the town: no fishing here', (await page.getAttribute('body', 'data-place')) === 'town');
  // The innkeeper's own face in the portrait, and their name under the title (8.13, D188).
  const who = await page.evaluate(() => ({ text: document.querySelector('#eventWho')?.textContent ?? '', width: document.querySelector('#eventArt canvas')?.getAttribute('width') }));
  report("the town: the innkeeper's face and name", / the Innkeeper°?$/.test(who.text) && who.width === '64', JSON.stringify(who));
  await page.screenshot({ path: 'dist/verify/town-innkeeper.png' });
  await page.waitForTimeout(450);
  await page.click("text=Thank you. I'll go up.");
  await page.waitForSelector('#event[open]', { timeout: 2000 });
  report('the town: up in the room', (await page.textContent('#eventTitle')) === 'Your room');
  await page.waitForTimeout(450);
  await page.click('#eventChoices button:has-text("Go back down")');
  // Back down, the inn is drawn inside, and nothing opens until the innkeeper is tapped (8.19, D194).
  await page.waitForFunction(() => !document.querySelector('#event[open]'), null, { timeout: 2000 });
  // The bench's pane, still open over the scene, out of the way.
  await page.keyboard.press('Escape');
  /** Where the tappable hotspots are on the page, as the game notes them (src/ui/places.js). */
  const hotspots = async () => /** @type {Record<string, { x: number, y: number }>} */ (JSON.parse((await page.getAttribute('body', 'data-hotspots')) ?? '{}'));
  const inside = await hotspots();
  report('the town: back down, the inn drawn inside with the innkeeper and the door', Boolean(inside.innkeeper && inside.door), Object.keys(inside).join());
  await page.screenshot({ path: 'dist/verify/town-inn-inside.png' });
  await page.mouse.move(inside.innkeeper.x, inside.innkeeper.y);
  report('the town: a hand over the innkeeper', (await page.evaluate(() => document.getElementById('scene')?.style.cursor)) === 'pointer');
  await page.mouse.click(inside.innkeeper.x, inside.innkeeper.y);
  await page.waitForSelector('#event[open]', { timeout: 2000 });
  report('the town: tapping the innkeeper, the inn has its choices', (await page.textContent('#eventTitle')) === 'The inn');
  await page.waitForTimeout(450);
  await page.click('#eventChoices button:has-text("The perpetual stew")');
  report('the town: the stew opens in a pane', ((await page.textContent('#paneTitle')) ?? '') === 'The perpetual stew');
  await page.screenshot({ path: 'dist/verify/town-stew.png' });
  await page.keyboard.press('Escape');
  // Up the stairs beside the door to the room, and back down (8.21).
  report('the town: stairs up to the room, beside the door', Boolean(inside.stairs), Object.keys(inside).join());
  await page.mouse.click(inside.stairs.x, inside.stairs.y);
  await page.waitForSelector('#event[open]', { timeout: 2000 });
  report('the town: up the stairs, the room', (await page.textContent('#eventTitle')) === 'Your room');
  await page.waitForTimeout(450);
  await page.click('#eventChoices button:has-text("Go back down")');
  await page.waitForFunction(() => !document.querySelector('#event[open]'), null, { timeout: 2000 });
  // Out of the door, onto the street: its fence is silent scenery, nothing to tap (8.21).
  const door = (await hotspots()).door;
  await page.mouse.click(door.x, door.y);
  await page.waitForFunction(() => !('door' in JSON.parse(document.body.dataset.hotspots ?? '{}')), null, { timeout: 2000 }).catch(() => {});
  const street = await hotspots();
  report('the town: out of the door, the street, its fence silent', !street.door && !street.innkeeper && !street.fence, Object.keys(street).join());
  await page.screenshot({ path: 'dist/verify/town-street.png' });
});

await check("the stew's second part: help out at the inn, a job, the pot's picture (8.37)", DESKTOP, '?seed=1', async (page) => {
  // The saved game at the inn, the innkeeper met, a bream just put in the pot (in prep: filleting is open) and the pot
  // otherwise as the game had it.
  await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('roll-for-fishing:save:1') ?? '{}');
    const bream = { species: 'common-bream', subname: -1, band: 2, size: 45, difficulty: 1, xp: 1, rarity: 'common' };
    save.location = 'town';
    save.spot = 'inn';
    save.flags = { ...save.flags, 'met-innkeeper': true };
    save.eventsSeen = { ...save.eventsSeen, welcome: 1, 'innkeeper-first': 1 };
    save.stew = { ...save.stew, pot: [...save.stew.pot, { id: 'fish', fish: bream, by: 'player', added: save.time, portions: 4 }], gave: save.time };
    localStorage.setItem('roll-for-fishing:save:1', JSON.stringify(save));
  });
  await page.reload();
  await loadFrom(page, 1);
  await page.waitForSelector('body[data-phase="idle"]', { timeout: 15000 });
  if (await page.isVisible('#event[open]')) await page.keyboard.press('Escape');
  const innkeeper = /** @type {Record<string, { x: number, y: number }>} */ (JSON.parse((await page.getAttribute('body', 'data-hotspots')) ?? '{}')).innkeeper;
  report('the inn jobs: the innkeeper is there to ask', Boolean(innkeeper));
  if (!innkeeper) return;
  /** Tap the innkeeper and pick a choice on the inn's page. @param {string} choice */
  const ask = async (choice) => {
    await page.mouse.click(innkeeper.x, innkeeper.y);
    await page.waitForSelector('#event[open]', { timeout: 2000 });
    await page.waitForTimeout(450);
    await page.click(`#eventChoices button:has-text("${choice}")`);
  };
  await ask('Help out');
  await page.waitForSelector('#paneBody [data-job]', { timeout: 2000 });
  report('the inn jobs: "Help out" opens the jobs window', ((await page.textContent('#paneTitle')) ?? '').startsWith('Helping out'));
  const jobs = await page.evaluate(() => [...document.querySelectorAll('#paneBody [data-job]')].map((b) => `${/** @type {HTMLElement} */ (b).dataset.job}${/** @type {HTMLButtonElement} */ (b).disabled ? '-' : '+'}`));
  report('the inn jobs: filleting and the dishes open, a people\'s job only on its days', jobs[0] === 'fillet+' && jobs[1] === 'dishes+' && jobs.length <= 3, jobs.join());
  await page.screenshot({ path: 'dist/verify/inn-jobs.png' });
  await page.click('#paneBody [data-job="fillet"]');
  await page.waitForFunction(() => document.querySelector('#log')?.textContent?.includes('You fillet your fish'), null, { timeout: 2000 }).catch(() => {});
  report('the inn jobs: filleting is told, half an hour passing', /You fillet your fish for the pot\. Half an hour passes/.test(await logText(page)));
  await page.click('#paneBody [data-job="dishes"]');
  await page.waitForFunction(() => document.querySelector('#log')?.textContent?.includes('You wash the dishes'), null, { timeout: 2000 }).catch(() => {});
  const after = await page.evaluate(() => [...document.querySelectorAll('#paneBody [data-job]')].map((b) => `${/** @type {HTMLElement} */ (b).dataset.job}${/** @type {HTMLButtonElement} */ (b).disabled ? '-' : '+'}`));
  report('the inn jobs: the dishes done, and done for today', (await logText(page)).includes('You wash the dishes') && after[0] === 'fillet-' && after[1] === 'dishes-', after.join());
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('roll-for-fishing:save:1') ?? '{}').stew);
  report('the inn jobs: the fish filleted, the pork coming', saved?.pot?.some((/** @type {any} */ i) => i.fish && i.skip > 0) && saved?.pork?.length === 1, JSON.stringify(saved?.pork));
  await page.screenshot({ path: 'dist/verify/inn-jobs-done.png' });
  await page.keyboard.press('Escape');
  await ask('The perpetual stew');
  await page.waitForSelector('#potPicture', { timeout: 2000 });
  const picture = await page.evaluate(() => {
    const c = /** @type {HTMLCanvasElement} */ (document.querySelector('#potPicture'));
    const ctx = c.getContext('2d');
    const at = (/** @type {number} */ x, /** @type {number} */ y) => [...(ctx?.getImageData(x, y, 1, 1).data ?? [])];
    const list = document.querySelector('#paneBody .stew-list, #paneBody p.muted:nth-of-type(3)');
    return { width: c.width, shown: c.getBoundingClientRect().width, corner: at(0, 0)[3], middle: at(c.width >> 1, c.height >> 1)[3], above: Boolean(list && c.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING) };
  });
  report("the stew: the pot's picture above the list, a circle on whole pixels", picture.width === 48 && picture.shown === 144 && picture.corner === 0 && picture.middle === 255 && picture.above, JSON.stringify(picture));
  await page.screenshot({ path: 'dist/verify/stew-pot-picture.png' });
});

await check("the Tinker's trade window: hand scrap in, buy from his stock with the credit (8.47)", DESKTOP, '?seed=1', async (page) => {
  // The saved game at his workshop on a day and hour he is in (worked out here from the save's seed, as the page
  // would), his event open, some scrap and plain junk in the bags and a little credit already with him.
  const { vendorStatus } = await import('../src/engine/schedule.js');
  const before = await page.evaluate(() => JSON.parse(localStorage.getItem('roll-for-fishing:save:1') ?? '{}'));
  const DAY = 24 * 60;
  let time = (Math.floor(before.time / DAY) + 1) * DAY + 12 * 60;
  while (vendorStatus({ ...before, time }, 'tinker') !== 'open') time += DAY;
  await page.evaluate((t) => {
    const save = JSON.parse(localStorage.getItem('roll-for-fishing:save:1') ?? '{}');
    save.location = 'town';
    save.spot = 'tinker';
    save.time = t;
    save.known = { ...save.known, 'town:spot:tinker': 'told' };
    save.eventsSeen = { ...save.eventsSeen, welcome: 1 };
    save.bags = [{ id: 'bent-fork', count: 2 }, { id: 'candle-stump', count: 1 }];
    save.tinker = { credit: 9, standing: 0, stock: [], until: 0 };
    save.event = { id: 'tinker', slide: 'start' };
    localStorage.setItem('roll-for-fishing:save:1', JSON.stringify(save));
  }, time);
  await page.reload();
  await loadFrom(page, 1);
  await page.waitForSelector('#event[open]', { timeout: 15000 });
  report("the Tinker: his workshop's page opens", (await page.textContent('#eventTitle')) === "The Tinker's workshop");
  await page.waitForTimeout(450);
  await page.click(`#eventChoices button:has-text("Let's trade")`);
  await page.waitForSelector('#paneBody [data-buy]', { timeout: 2000 });
  report('the Tinker: "Let\'s trade" opens his window', (await page.textContent('#paneTitle')) === 'The Tinker');
  const stock = await page.evaluate(() => [...document.querySelectorAll('#paneBody [data-buy]')].map((b) => /** @type {HTMLElement} */ (b).dataset.buy));
  report('the Tinker: his stock set out, the mystery contraption last', stock.length === 4 && stock[3] === 'mystery-contraption', stock.join());
  const takes = await page.evaluate(() => [...document.querySelectorAll('#tinkerTakes [data-hand-in]')].map((b) => /** @type {HTMLElement} */ (b).dataset.handIn));
  report('the Tinker: he would take the scrap, not the plain junk', takes.join() === 'bent-fork', takes.join());
  report('the Tinker: the credit shown at the foot', (await page.textContent('#tinkerCredit')) === 'Your scrap credit: 9');
  await page.screenshot({ path: 'dist/verify/tinker.png' });
  await page.click('#tinkerTakes [data-hand-in="bent-fork"]');
  await page.waitForFunction(() => document.querySelector('#tinkerCredit')?.textContent === 'Your scrap credit: 10', null, { timeout: 2000 }).catch(() => {});
  report('the Tinker: a fork handed in, a credit more, told in the log', (await page.textContent('#tinkerCredit')) === 'Your scrap credit: 10' && (await logText(page)).includes('You hand'));
  const buyable = await page.evaluate(() => [...document.querySelectorAll('#paneBody [data-buy]')].find((b) => !(/** @type {HTMLButtonElement} */ (b).disabled))?.getAttribute('data-buy'));
  report('the Tinker: something he has is within the credit', Boolean(buyable));
  if (!buyable) return;
  await page.click(`#paneBody [data-buy="${buyable}"]`);
  await page.waitForFunction(() => document.querySelector('#log')?.textContent?.includes('You buy'), null, { timeout: 2000 }).catch(() => {});
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('roll-for-fishing:save:1') ?? '{}'));
  report('the Tinker: bought, in the bags, the credit spent and saved, sold out', saved.bags.some((/** @type {any} */ b) => b.id === buyable) && saved.tinker.credit < 10 && saved.tinker.stock.find((/** @type {any} */ s) => s.id === buyable)?.left === 0, JSON.stringify(saved.tinker));
  await page.screenshot({ path: 'dist/verify/tinker-bought.png' });
});

await check("the harvest: the innkeeper's words over the stew follow the farms' grades (8.35)", DESKTOP, '?seed=1', async (page) => {
  // The saved game at the inn, the innkeeper met, the potatoes' ring graded bad and the gardens' exceptional.
  await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('roll-for-fishing:save:1') ?? '{}');
    save.location = 'town';
    save.spot = 'inn';
    save.flags = { ...save.flags, 'met-innkeeper': true };
    save.eventsSeen = { ...save.eventsSeen, welcome: 1, 'innkeeper-first': 1 };
    save.harvest = { ...save.harvest, grades: { 1: 'exceptional', 2: 'bad', 3: 'good', 4: 'good' }, graded: save.time - 60 };
    localStorage.setItem('roll-for-fishing:save:1', JSON.stringify(save));
  });
  await page.reload();
  await loadFrom(page, 1);
  await page.waitForSelector('body[data-phase="idle"]', { timeout: 15000 });
  if (await page.isVisible('#event[open]')) await page.keyboard.press('Escape');
  const innkeeper = /** @type {Record<string, { x: number, y: number }>} */ (JSON.parse((await page.getAttribute('body', 'data-hotspots')) ?? '{}')).innkeeper;
  report('the harvest: the innkeeper is there to ask', Boolean(innkeeper));
  if (!innkeeper) return;
  await page.mouse.click(innkeeper.x, innkeeper.y);
  await page.waitForSelector('#event[open]', { timeout: 2000 });
  await page.waitForTimeout(450);
  await page.click('#eventChoices button:has-text("The perpetual stew")');
  await page.waitForSelector('#potWords', { timeout: 2000 });
  const words = await page.$$eval('#potWords p', (ps) => ps.map((p) => p.textContent ?? ''));
  report("the harvest: the bad potatoes first, then the gardens' good year, no numbers", words.length === 2 && /potatoes/.test(words[0]) && /gardens/.test(words[1]) && !/\d/.test(words.join()), JSON.stringify(words));
  await page.screenshot({ path: 'dist/verify/stew-harvest.png' });
});

await check("the City's mood: the dev bench shows the true mood and what the inn has heard, which lags (8.38)", DESKTOP, '?dev&seed=1', async (page) => {
  // The saved game: the City grieving a plague since this morning, the inn still with the start's Calm.
  await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('roll-for-fishing:save:1') ?? '{}');
    save.city = { ...save.city, history: [...save.city.history, { mood: 'grieving', reason: 'capital-plague', from: save.time }] };
    localStorage.setItem('roll-for-fishing:save:1', JSON.stringify(save));
  });
  await page.reload();
  await loadFrom(page, 1);
  await page.waitForSelector('body[data-phase="idle"]', { timeout: 15000 });
  if (await page.isVisible('#event[open]')) await page.keyboard.press('Escape');
  await openBench(page);
  const text = (await page.textContent('#devBench')) ?? '';
  report("the City's mood: grieving, the plague, on the bench", /City: grieving \(A plague in the capital\)/.test(text), text.match(/City:[^.]*\./)?.[0] ?? 'no City line');
  report("the City's mood: the inn has heard only the start's Calm", /the inn has heard: calm \(The taxes collected without trouble\)/.test(text), text.match(/the inn has heard:[^.]*\./)?.[0] ?? 'no heard line');
});

await check('the reputation pane: the groups met, each a bar through its step, no numbers (8.39)', PHONE, '?seed=1', async (page) => {
  // The saved game: three groups met, the Wildlands a quarter into Liked, the Kingdom most of the way through Wary.
  await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('roll-for-fishing:save:1') ?? '{}');
    save.standings = { ...save.standings, met: ['wildlands', 'kingdom', 'villagers'], points: { wildlands: 300, kingdom: -60 } };
    localStorage.setItem('roll-for-fishing:save:1', JSON.stringify(save));
  });
  await page.reload();
  await loadFrom(page, 1);
  await page.waitForSelector('body[data-phase="idle"]', { timeout: 15000 });
  if (await page.isVisible('#event[open]')) await page.keyboard.press('Escape');
  await page.click('#journal');
  report('the reputation pane: the journal opens on its catches', (await page.getAttribute('#journal-tab-catches', 'aria-selected')) === 'true');
  await page.click('#journal-tab-reputation');
  const rows = await page.$$eval('#reputation .rep-row', (els) =>
    els.map((el) => ({ group: /** @type {HTMLElement} */ (el).dataset.group, step: el.querySelector('.rep-step')?.textContent, fill: /** @type {HTMLElement} */ (el.querySelector('.rep-fill'))?.style.width, colour: getComputedStyle(/** @type {Element} */ (el.querySelector('.rep-fill'))).backgroundColor })),
  );
  report('the reputation pane: the groups met, in the rules\' order', rows.map((r) => r.group).join() === 'villagers,kingdom,wildlands', JSON.stringify(rows));
  report('the reputation pane: each step named on its bar', rows.map((r) => r.step).join() === 'Neutral,Wary,Liked', JSON.stringify(rows));
  report('the reputation pane: the bar how far through the step', rows.map((r) => r.fill).join() === '0%,70%,25%', JSON.stringify(rows));
  report('the reputation pane: coloured by the step', new Set(rows.map((r) => r.colour)).size === 3, JSON.stringify(rows));
  const text = (await page.textContent('#reputation')) ?? '';
  report('the reputation pane: no numbers', !/\d/.test(text), text);
  const box = await page.locator('#reputation').boundingBox();
  const pane = await page.locator('#paneBody').boundingBox();
  report('the reputation pane: fits the phone\'s pane', Boolean(box && pane && box.width <= pane.width + 1), JSON.stringify({ box, pane }));
  await page.screenshot({ path: 'dist/verify/reputation.png' });
});

await check('the aquarium: Feed takes live bait, then the smallest fish a hunter could eat, then is refused (13.14)', DESKTOP, '?seed=1', async (page) => {
  // The saved game, in the room with the aquarium, a pike in the tank, worms in the bags and two fish in the bucket.
  await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('roll-for-fishing:save:1') ?? '{}');
    const fish = (/** @type {string} */ species, /** @type {number} */ size) => ({ species, subname: -1, band: 2, size, difficulty: 1, xp: 1, rarity: 'common' });
    save.location = 'town';
    save.spot = 'room';
    save.character = { ...save.character, xp: 25, perks: { ...save.character.perks, 2: 'aquarium' } };
    save.aquarium = [fish('northern-pike', 90)];
    save.bags = [{ id: 'worms', count: 1 }];
    save.bucket = [{ fish: fish('roach', 20), count: 1 }, { fish: fish('common-bream', 60), count: 1 }];
    localStorage.setItem('roll-for-fishing:save:1', JSON.stringify(save));
  });
  await page.reload();
  await loadFrom(page, 1);
  await page.waitForSelector('body[data-phase="idle"]', { timeout: 15000 });
  // A tap anywhere in the room opens its dialog.
  if (!(await page.isVisible('#event[open]'))) {
    const box = await page.locator('#scene').boundingBox();
    if (box) await page.mouse.click(box.x + box.width * 0.3, box.y + box.height * 0.2);
    await page.waitForSelector('#event[open]', { timeout: 2000 });
  }
  await page.waitForTimeout(450);
  await page.click('#eventChoices button:has-text("Look at the aquarium")');
  await page.waitForSelector('#feedTank', { timeout: 2000 });
  await page.click('#feedTank');
  await page.waitForFunction(() => document.querySelector('#log')?.textContent?.includes('You feed the aquarium some'), null, { timeout: 2000 }).catch(() => {});
  report('the aquarium: fed the worms first', /You feed the aquarium some \[?Worms/.test(await logText(page)));
  await page.click('#feedTank');
  await page.waitForFunction(() => /You feed the .* to the aquarium/.test(document.querySelector('#log')?.textContent ?? ''), null, { timeout: 2000 }).catch(() => {});
  const fed = await page.evaluate(() => JSON.parse(localStorage.getItem('roll-for-fishing:save:1') ?? '{}').bucket?.map((/** @type {any} */ b) => b.fish.species));
  report('the aquarium: then the roach from the bucket, not the bream', /You feed the .* to the aquarium/.test(await logText(page)) && JSON.stringify(fed) === '["common-bream"]', JSON.stringify(fed));
  await page.screenshot({ path: 'dist/verify/aquarium-fed.png' });
  await page.click('#feedTank');
  await page.waitForFunction(() => document.querySelector('#log')?.textContent?.includes('The hunters want live food'), null, { timeout: 2000 }).catch(() => {});
  report('the aquarium: nothing to feed, refused with what it needs', (await logText(page)).includes('The hunters want live food'));
});

await check("Bend Reality: the log names the fish as it is now (D208)", DESKTOP, '?seed=1', async (page) => {
  // The saved game: a wizard at level 5 with Bend Reality, lit by a pike just caught and in the bucket.
  await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('roll-for-fishing:save:1') ?? '{}');
    const pike = { species: 'northern-pike', subname: -1, band: 2, size: 70, difficulty: 2, xp: 5, rarity: 'common' };
    save.character = { ...save.character, classId: 'fishing-wizard', xp: 100, perks: { 1: 'summon-fish', 3: 'recall', 5: 'bend-reality' } };
    save.bucket = [{ fish: pike, count: 1 }];
    save.lit = { 'bend-reality': { fish: pike } };
    save.cooldowns = {};
    localStorage.setItem('roll-for-fishing:save:1', JSON.stringify(save));
  });
  await page.reload();
  await loadFrom(page, 1);
  await page.waitForSelector('body[data-phase="idle"]', { timeout: 15000 });
  await page.click('#actions [data-ability="bend-reality"]');
  await page.waitForFunction(() => /You bend reality around/.test(document.querySelector('#log')?.textContent ?? ''), null, { timeout: 2000 }).catch(() => {});
  const line = /You bend reality around \[?([^\].]+)\]?\. It grows to (\d+) cm/.exec(await logText(page));
  report('Bend Reality: the log names the new band, not the old', line !== null && line[1] === 'Large Northern pike', line?.[0] ?? (await logText(page)).slice(-160));
});

await check('chatter: the innkeeper says a line over their head, pale and outlined, not in the log (8.23)', DESKTOP, '?dev&seed=1', async (page) => {
  await openBench(page);
  await page.selectOption('#dev-event', 'nightfall');
  await page.click('#devBench button:text-is("Start")');
  await page.waitForSelector('#event[open]', { timeout: 2000 });
  await page.waitForTimeout(450);
  await page.click('#eventChoices button:has-text("Go straight to the inn")');
  await page.waitForFunction(() => document.querySelector('#eventTitle')?.textContent === 'The innkeeper', null, { timeout: 2000 }).catch(() => {});
  await page.waitForTimeout(450);
  await page.click("text=Thank you. I'll go up.");
  await page.waitForFunction(() => document.querySelector('#eventTitle')?.textContent === 'Your room', null, { timeout: 2000 }).catch(() => {});
  await page.waitForTimeout(450);
  await page.click('#eventChoices button:has-text("Go back down")');
  await page.waitForFunction(() => !document.querySelector('#event[open]'), null, { timeout: 2000 });
  await page.keyboard.press('Escape');
  // The first line comes a moment after arriving (FIRST in src/engine/chatter.js), and stays six seconds.
  await page.waitForSelector('.chatter', { timeout: 6000 });
  const line = await page.evaluate(() => {
    const el = /** @type {HTMLElement} */ (document.querySelector('.chatter'));
    const style = getComputedStyle(el);
    const box = el.getBoundingClientRect();
    return { text: el.textContent ?? '', speaker: el.dataset.speaker, colour: style.color, background: style.backgroundColor, left: el.style.left, top: el.style.top, bottom: box.bottom, middle: box.left + box.width / 2 };
  });
  const keeper = JSON.parse((await page.getAttribute('body', 'data-hotspots')) ?? '{}').innkeeper;
  const lines = ['I wish I had some dwarven mead.', 'Quiet times in the City, the travellers say.', 'Another log on the fire, then.', 'Some odd sorts about at night, lately.', 'That Alchemist owes me for three bowls of stew.', "There's a rat in my larder, under the stairs. Big as a boot.", "That rat's been at the cheese again."];
  report('chatter: an innkeeper line', lines.includes(line.text) && /innkeeper$/.test(line.speaker ?? ''), JSON.stringify(line));
  report('chatter: over their head', Boolean(keeper) && line.bottom < keeper.y && Math.abs(line.middle - keeper.x) < 4, JSON.stringify({ line, keeper }));
  report('chatter: pale, no box, on whole pixels', line.colour === 'rgb(243, 234, 210)' && line.background === 'rgba(0, 0, 0, 0)' && /^-?\d+px$/.test(line.left) && /^-?\d+px$/.test(line.top), JSON.stringify(line));
  report('chatter: not written to the log', !(await logText(page)).includes(line.text));
  await page.locator('#sceneWrap').screenshot({ path: 'dist/verify/chatter.png' });
  // Gone after six seconds.
  await page.waitForFunction(() => !document.querySelector('.chatter'), null, { timeout: 8000 }).catch(() => {});
  report('chatter: gone after a few seconds', (await page.locator('.chatter').count()) === 0);
});

await check('chatter: the bird calls, a tap quiets its call, life goes on after a reload (8.25)', DESKTOP, '?seed=1', async (page) => {
  // The saved game, by day on the street with the bird's first order under way, and loaded again.
  await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('roll-for-fishing:save:1') ?? '{}');
    save.location = 'town';
    save.spot = 'square';
    save.time = Math.floor(save.time / 1440) * 1440 + 11 * 60;
    save.flags = { ...save.flags, 'bird-on-fence': true, 'bird-order': 3, 'bird-epic': 1 };
    localStorage.setItem('roll-for-fishing:save:1', JSON.stringify(save));
  });
  await page.reload();
  await loadFrom(page, 1);
  await page.waitForSelector('body[data-phase="idle"]', { timeout: 15000 });
  if (await page.isVisible('#event[open]')) {
    await page.waitForTimeout(450);
    await page.click('#eventChoices button:last-child');
  }
  const bird = '.chatter[data-speaker$="hotspot/bird"]';
  // The call, said first though ORDER IN PROGRESS is met too.
  await page.waitForSelector(bird, { timeout: 6000 });
  report('chatter: the bird calls first', (await page.textContent(bird)) === 'CUSTOMER! APPROACH ME!', (await page.textContent(bird)) ?? '');
  const at = JSON.parse((await page.getAttribute('body', 'data-hotspots')) ?? '{}').bird;
  await page.mouse.click(at.x, at.y);
  await page.waitForSelector('#event[open]', { timeout: 2000 });
  await page.waitForFunction((sel) => !document.querySelector(sel), bird, { timeout: 2000 }).catch(() => {});
  report('chatter: tapped, the call stops at once', (await page.locator(bird).count()) === 0);
  report('chatter: the quiet is in the save', await page.evaluate(() => Boolean(JSON.parse(localStorage.getItem('roll-for-fishing:save:1') ?? '{}').quiet?.bird)));
  await page.waitForTimeout(450);
  await page.click('#eventChoices button:has-text("Walk on")');
  // A reload starts the clocks afresh: the bird speaks again soon, and says its life line, not the call.
  await page.reload();
  await loadFrom(page, 1);
  await page.waitForSelector('body[data-phase="idle"]', { timeout: 15000 });
  await page.waitForSelector(bird, { timeout: 6000 });
  const life = (await page.textContent(bird)) ?? '';
  report('chatter: quiet after a reload, its other line still said', life === 'ORDER IN PROGRESS. TICK. TICK.', life);
  await page.locator('#sceneWrap').screenshot({ path: 'dist/verify/chatter-quiet.png' });
});

await check("the scholar: at the inn's round table with the pages, calling; tapped, the hand-in, and he leaves (13.12)", DESKTOP, '?seed=1', async (page) => {
  // The saved game, by day in the inn with all three lorebook pages, and loaded again.
  await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('roll-for-fishing:save:1') ?? '{}');
    save.location = 'town';
    save.spot = 'inn';
    save.time = Math.floor(save.time / 1440) * 1440 + 11 * 60;
    save.flags = { ...save.flags, 'met-innkeeper': true };
    save.bags = [...save.bags, { id: 'lorebook-page-1', count: 1 }, { id: 'lorebook-page-2', count: 1 }, { id: 'lorebook-page-3', count: 1 }];
    localStorage.setItem('roll-for-fishing:save:1', JSON.stringify(save));
  });
  await page.reload();
  await loadFrom(page, 1);
  await page.waitForSelector('body[data-phase="idle"]', { timeout: 15000 });
  if (await page.isVisible('#event[open]')) {
    await page.waitForTimeout(450);
    await page.click('#eventChoices button:last-child');
    await page.waitForFunction(() => !document.querySelector('#event[open]'), null, { timeout: 2000 });
  }
  /** Where the tappable hotspots are on the page, as the game notes them (src/ui/places.js). */
  const hotspots = async () => /** @type {Record<string, { x: number, y: number }>} */ (JSON.parse((await page.getAttribute('body', 'data-hotspots')) ?? '{}'));
  const here = await hotspots();
  report('the scholar: at the round table', Boolean(here.scholar), Object.keys(here).join());
  const voice = '.chatter[data-speaker$="hotspot/scholar"]';
  await page.waitForSelector(voice, { timeout: 6000 }).catch(() => {});
  const said = (await page.locator(voice).count()) ? ((await page.textContent(voice)) ?? '') : '';
  report('the scholar: calls the player over', ['Those pages... may I?', 'All three? Bring them here!'].includes(said), said);
  await page.locator('#sceneWrap').screenshot({ path: 'dist/verify/scholar-inn.png' });
  await page.mouse.click(here.scholar.x, here.scholar.y);
  await page.waitForSelector('#event[open]', { timeout: 2000 });
  report('the scholar: tapped, his talk', (await page.textContent('#eventTitle')) === 'A scholar at the inn', (await page.textContent('#eventTitle')) ?? '');
  await page.waitForTimeout(450);
  await page.click('#eventChoices button:has-text("Hand over all three pages")');
  await page.waitForFunction(() => document.querySelector('#eventText')?.textContent?.includes('At last'), null, { timeout: 2000 }).catch(() => {});
  await page.waitForTimeout(450);
  await page.click('#eventChoices button:has-text("Farewell")');
  await page.waitForFunction(() => !document.querySelector('#event[open]'), null, { timeout: 2000 });
  await page.waitForFunction(() => !('scholar' in JSON.parse(document.body.dataset.hotspots ?? '{}')), null, { timeout: 2000 }).catch(() => {});
  const after = await hotspots();
  report('the scholar: gone after the hand-in', !after.scholar && Boolean(after.innkeeper), Object.keys(after).join());
});

await check("who is in the inn: the big table opens the list of names and roles, the day named as the panel names it; standing up closes it (D248, D253)", DESKTOP, '?seed=1', async (page) => {
  // The saved game, in the inn at the moment the day's first guest walks in, and loaded again: the day is the
  // save's own, so nothing is rolled on loading.
  const first = await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('roll-for-fishing:save:1') ?? '{}');
    const visit = save.inn?.day?.visits?.[0];
    if (!visit) return 0;
    save.location = 'town';
    save.spot = 'inn';
    save.time = visit.arrive;
    // The town on the map, as it is once the player has been sent there: travel inside it needs that.
    save.places = { ...save.places, town: 'open' };
    save.flags = { ...save.flags, 'met-innkeeper': true };
    localStorage.setItem('roll-for-fishing:save:1', JSON.stringify(save));
    return save.inn.day.visits.filter((/** @type {{ arrive: number, leave: number }} */ v) => v.arrive <= visit.arrive && visit.arrive < v.leave).length;
  });
  report('who is in the inn: the save holds the day', first > 0, String(first));
  if (!first) return;
  await page.reload();
  await loadFrom(page, 1);
  await page.waitForSelector('body[data-phase="idle"]', { timeout: 15000 });
  if (await page.isVisible('#event[open]')) {
    await page.waitForTimeout(450);
    await page.click('#eventChoices button:last-child');
    await page.waitForFunction(() => !document.querySelector('#event[open]'), null, { timeout: 2000 });
  }
  const here = /** @type {Record<string, { x: number, y: number }>} */ (JSON.parse((await page.getAttribute('body', 'data-hotspots')) ?? '{}'));
  report('who is in the inn: no slate on the wall, the big table to sit at', !here.slate && Boolean(here.table), Object.keys(here).join());
  if (!here.table) return;
  const table = here.table;
  await page.mouse.move(table.x, table.y);
  report('who is in the inn: a hand over the table', (await page.evaluate(() => document.getElementById('scene')?.style.cursor)) === 'pointer');
  await page.mouse.click(table.x, table.y);
  await page.waitForFunction(() => 'stand-up' in JSON.parse(document.body.dataset.hotspots ?? '{}'), null, { timeout: 3000 }).catch(() => {});
  if (await page.isVisible('#event[open]')) {
    await page.waitForTimeout(450);
    await page.click('#eventChoices button:last-child');
    await page.waitForFunction(() => !document.querySelector('#event[open]'), null, { timeout: 2000 });
  }
  await page.waitForSelector('#guestList', { timeout: 2000 }).catch(() => {});
  await page.screenshot({ path: 'dist/verify/inn-table.png' });
  const list = await page.evaluate(() => ({
    title: document.getElementById('paneTitle')?.textContent ?? '',
    rows: [...document.querySelectorAll('#guestList tbody tr')].map((r) => [...r.querySelectorAll('td')].map((d) => d.textContent ?? '')),
    head: document.querySelector('#paneBody p')?.textContent ?? '',
  }));
  report('who is in the inn: the pane, titled', /^Who is in the inn°?$/.test(list.title), list.title);
  // The dwarf gourmet too, whose own event keeps him at his corner table: on the list while he stands (8.34, D256).
  report('who is in the inn: a row per guest in now, each with a name, a role and when they came', list.rows.length === first + 1 && list.rows.every((r) => r.length === 3 && r.every(Boolean)), JSON.stringify(list.rows));
  report('who is in the inn: the day and time in the panel\'s words (D244)', /^[A-Z][a-z]+ \d+, [A-Z][a-z]+$/.test(list.head), list.head);
  await page.keyboard.press('Escape');
  await page.waitForSelector('#pane', { state: 'hidden', timeout: 2000 }).catch(() => {});
  report('who is in the inn: Escape closes the list', await page.isHidden('#pane'));
  // A guest at the table tapped (8.34, D256): their name and <job> over their head, and a line under it.
  const seated = Object.entries(/** @type {Record<string, { x: number, y: number }>} */ (JSON.parse((await page.getAttribute('body', 'data-hotspots')) ?? '{}'))).find(([id]) => id.startsWith('crowd-'));
  if (seated) {
    // Hovered with the mouse first (8.41): their name and <job> in a tooltip, as WoW's mouseover.
    await page.mouse.move(seated[1].x, seated[1].y);
    await page.waitForSelector('.tip', { timeout: 2000 }).catch(() => {});
    const tip = await page.evaluate(() => [...document.querySelectorAll('.tip p')].map((p) => p.textContent ?? ''));
    report('who is in the inn: a guest hovered shows their name and <job> in a tooltip', tip.length === 2 && tip[0].length > 0 && /^<.+>$/.test(tip[1]), JSON.stringify(tip));
    // In the scene's bottom right corner, as WoW's, clear of the line over their head.
    const corner = await page.evaluate(() => {
      const t = document.querySelector('.tip')?.getBoundingClientRect();
      const f = document.getElementById('sceneWrap')?.getBoundingClientRect();
      return t && f ? { right: f.right - t.right, bottom: f.bottom - t.bottom } : null;
    });
    report('who is in the inn: the tooltip sits in the scene\'s bottom right corner', Boolean(corner && corner.right >= 0 && corner.right < 20 && corner.bottom >= 0 && corner.bottom < 20), JSON.stringify(corner));
    await page.locator('#sceneWrap').screenshot({ path: 'dist/verify/inn-table-hover.png' });
    await page.mouse.click(seated[1].x, seated[1].y);
    await page.waitForSelector('.chatter .chatter-who', { timeout: 2000 }).catch(() => {});
    const said = await page.evaluate(() => ({ who: document.querySelector('.chatter .chatter-who')?.textContent ?? '', line: document.querySelector('.chatter')?.lastChild?.textContent ?? '' }));
    report('who is in the inn: the click takes the name tooltip down, clear of what it opened', !(await page.isVisible('.tip')));
    report('who is in the inn: a guest tapped at the table says who they are, <job> and all, and a line', /^\S.* <.+>$/.test(said.who) && said.line.length > 0 && !(await page.isVisible('#event[open]')), JSON.stringify(said));
    await page.locator('#sceneWrap').screenshot({ path: 'dist/verify/inn-table-guest.png' });
    // The tooltip goes when the pointer leaves them.
    await page.mouse.move(2, 2);
    await page.waitForSelector('.tip', { state: 'detached', timeout: 2000 }).catch(() => {});
    report('who is in the inn: the tooltip goes when the pointer leaves the guest', !(await page.isVisible('.tip')));
  } else report('who is in the inn: a guest at the table to hover and tap (seed 1 seats one; none sat there this time)', false);
  // Standing up along the bottom edge, back in the main room.
  const up = /** @type {Record<string, { x: number, y: number }>} */ (JSON.parse((await page.getAttribute('body', 'data-hotspots')) ?? '{}'))['stand-up'];
  report('who is in the inn: the bottom edge to stand up', Boolean(up));
  if (!up) return;
  await page.mouse.click(up.x, up.y);
  await page.waitForFunction(() => 'table' in JSON.parse(document.body.dataset.hotspots ?? '{}'), null, { timeout: 3000 }).catch(() => {});
  const back = JSON.parse((await page.getAttribute('body', 'data-hotspots')) ?? '{}');
  report('who is in the inn: back in the main room, the list closed', 'table' in back && (await page.isHidden('#pane')), Object.keys(back).join());
});

await check('the player record: a new character finds the cat by the fire; the one written over goes into the guest book (8.40)', DESKTOP, '?seed=1', async (page) => {
  page.on('dialog', (d) => d.accept());
  // Slot 1's character at level 1, and the cat by the inn's fire, named, in the player record.
  await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('roll-for-fishing:save:1') ?? '{}');
    save.character.xp = 10;
    localStorage.setItem('roll-for-fishing:save:1', JSON.stringify(save));
    localStorage.setItem('roll-for-fishing:player', JSON.stringify({ version: 1, flags: { 'cat-met': true, 'cat-trust': 14, 'cat-named': true, 'cat-at-inn': true }, names: { cat: 'Smudge' }, achievements: {}, book: [] }));
  });
  await page.reload();
  await page.waitForSelector('#title[open]', { timeout: 15000 });
  const name = await page.evaluate(() => JSON.parse(localStorage.getItem('roll-for-fishing:save:1') ?? '{}').character.name);
  // A new game over slot 1.
  await newGameIn(page, 1);
  const after = await page.evaluate(() => ({ record: JSON.parse(localStorage.getItem('roll-for-fishing:player') ?? '{}'), slot: JSON.parse(localStorage.getItem('roll-for-fishing:save:1') ?? '{}') }));
  const line = after.record.book?.[0];
  report('the player record: the character written over is in the guest book, never heard from again', after.record.book?.length === 1 && line.name === name && line.ending === 'gone' && line.level >= 1, JSON.stringify(after.record.book));
  report('the player record: the cat kept in the record', after.record.flags?.['cat-at-inn'] === true && after.record.names?.cat === 'Smudge', JSON.stringify(after.record));
  report("the player record: none of the cat's in the new slot's save", !['cat-met', 'cat-trust', 'cat-named', 'cat-at-inn'].some((f) => f in (after.slot.flags ?? {})) && !after.slot.names?.cat, JSON.stringify({ flags: after.slot.flags, names: after.slot.names }));
  report('the player record: no first meeting to play again', !after.slot.eventsSeen?.['old-cat-meets']);
  // The new character in the inn: the cat asleep by the fire, by its name.
  await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('roll-for-fishing:save:1') ?? '{}');
    save.location = 'town';
    save.spot = 'inn';
    save.time = Math.floor(save.time / 1440) * 1440 + 11 * 60;
    save.places = { ...save.places, town: 'open' };
    save.flags = { ...save.flags, 'town-open': true, 'met-innkeeper': true };
    save.eventsSeen = { ...save.eventsSeen, 'innkeeper-first': 1, 'innkeeper-herb': 1 };
    save.event = null;
    localStorage.setItem('roll-for-fishing:save:1', JSON.stringify(save));
  });
  await page.reload();
  await loadFrom(page, 1);
  await page.waitForSelector('body[data-phase="idle"]', { timeout: 15000 });
  if (await page.isVisible('#event[open]')) await passWelcome(page);
  const here = /** @type {Record<string, { x: number, y: number }>} */ (JSON.parse((await page.getAttribute('body', 'data-hotspots')) ?? '{}'));
  report('the player record: the new character finds the cat asleep by the fire', Boolean(here['cat-asleep']), Object.keys(here).join());
  if (!here['cat-asleep']) return;
  await page.mouse.click(here['cat-asleep'].x, here['cat-asleep'].y);
  await page.waitForSelector('#event[open]', { timeout: 2000 });
  report('the player record: by its name', ((await page.textContent('#eventTitle')) ?? '').startsWith('Smudge by the fire'));
  await page.screenshot({ path: 'dist/verify/player-record.png' });
});

for (const [name, device] of [
  ['desktop', DESKTOP],
  ['Pixel 9 Pro', PIXEL],
]) {
  await check(`deleting a save on ${name}: asks first, Cancel keeps it, DELETE typed empties it into the guest book, the cat stays (8.43)`, device, '?seed=1', async (page) => {
    // The confirmation is the title's own window, never the browser's (D264).
    let browserDialogs = 0;
    page.on('dialog', (d) => {
      browserDialogs++;
      d.dismiss();
    });
    // Slot 1's character at level 1, and the cat by the inn's fire in the player record.
    await page.evaluate(() => {
      const save = JSON.parse(localStorage.getItem('roll-for-fishing:save:1') ?? '{}');
      save.character.xp = 10;
      localStorage.setItem('roll-for-fishing:save:1', JSON.stringify(save));
      localStorage.setItem('roll-for-fishing:player', JSON.stringify({ version: 1, flags: { 'cat-met': true, 'cat-trust': 14, 'cat-named': true, 'cat-at-inn': true }, names: { cat: 'Smudge' }, achievements: {}, book: [] }));
    });
    await page.reload();
    await page.waitForSelector('#title[open]', { timeout: 15000 });
    const who = await page.evaluate(() => JSON.parse(localStorage.getItem('roll-for-fishing:save:1') ?? '{}').character.name);
    const stored = () =>
      page.evaluate(() => ({ slot: localStorage.getItem('roll-for-fishing:save:1'), record: JSON.parse(localStorage.getItem('roll-for-fishing:player') ?? '{}') }));
    /** Every button and the field inside the title window, inside the screen, at least 44 tall (R8.7). */
    const fits = () =>
      page.evaluate(() => {
        const w = /** @type {Element} */ (document.getElementById('title')).getBoundingClientRect();
        const bad = [...document.querySelectorAll('#titleMenu button, #deleteWord')]
          .map((e) => ({ id: e.id || e.textContent, r: e.getBoundingClientRect() }))
          .filter(({ r }) => r.left < w.left - 0.5 || r.right > w.right + 0.5 || r.height < 43.5);
        return { ok: !bad.length && w.right <= innerWidth && w.left >= 0, detail: bad.map((b) => b.id).join() };
      });
    await page.click('#titleLoad');
    const row = await fits();
    report(`deleting a save on ${name}: a Delete beside each slot, greyed on an empty one, inside the window`, (await page.isEnabled('#delete-1')) && (await page.isDisabled('#delete-2')) && row.ok, row.detail);
    await page.screenshot({ path: `dist/verify/delete-slots-${name.replace(/ /g, '-')}.png` });

    await page.click('#delete-1');
    const ask = (await page.textContent('#titlePrompt')) ?? '';
    const asking = await fits();
    report(
      `deleting a save on ${name}: Delete asks first, naming the character, its button asleep until the word is typed`,
      ask.includes(who) && (await page.isVisible('#deleteWord')) && (await page.isDisabled('#deleteYes')) && browserDialogs === 0 && asking.ok,
      `${ask} ${asking.detail}`,
    );
    await page.screenshot({ path: `dist/verify/delete-ask-${name.replace(/ /g, '-')}.png` });
    await page.click('#deleteNo');
    const kept = await stored();
    report(`deleting a save on ${name}: Cancel keeps the slot, back on the Load page`, kept.slot !== null && !kept.record.book?.length && (await page.isEnabled('#slot-1')));

    await page.click('#delete-1');
    await page.fill('#deleteWord', 'delet');
    const half = await page.isDisabled('#deleteYes');
    await page.fill('#deleteWord', 'delete');
    report(`deleting a save on ${name}: the word wakes the button, in any case`, half && (await page.isEnabled('#deleteYes')));
    await page.click('#deleteYes');
    const gone = await stored();
    const line = gone.record.book?.[0];
    report(`deleting a save on ${name}: the slot empty`, gone.slot === null && (await page.isDisabled('#slot-1')) && (await page.isDisabled('#delete-1')));
    report(`deleting a save on ${name}: the guest book's line, never heard from again`, gone.record.book?.length === 1 && line.name === who && line.ending === 'gone' && line.level >= 1, JSON.stringify(gone.record.book));
    report(`deleting a save on ${name}: the page says so`, ((await page.textContent('#titlePrompt')) ?? '').includes(who));
    report(`deleting a save on ${name}: the cat stays in the player record`, gone.record.flags?.['cat-at-inn'] === true && gone.record.names?.cat === 'Smudge', JSON.stringify(gone.record));
    report(`deleting a save on ${name}: never the browser's confirm`, browserDialogs === 0);
    await page.click('#titleBack');
    report(`deleting a save on ${name}: no Continue to the game deleted`, !(await page.isVisible('#titleContinue')));
  });
}

await check("the old cat: on the square by its stage, fed from a tap; asleep by the inn's fire, the petting opens, Leave ends it (8.9)", DESKTOP, '?seed=1', async (page) => {
  /**
   * The saved game, changed and loaded again: in town by day, the old cat met, with these flags and names (the player
   * record's, D262).
   * @param {string} spot @param {Record<string, any>} flags @param {Record<string, string>} names
   */
  const loadWith = async (spot, flags, names) => {
    await page.evaluate(([spot, flags, names]) => {
      const save = JSON.parse(localStorage.getItem('roll-for-fishing:save:1') ?? '{}');
      save.location = 'town';
      save.spot = spot;
      save.time = Math.floor(save.time / 1440) * 1440 + 11 * 60;
      save.places = { ...save.places, town: 'open' };
      save.flags = { ...save.flags, 'town-open': true, 'met-innkeeper': true };
      save.eventsSeen = { ...save.eventsSeen, 'old-cat-meets': 1 };
      save.event = null;
      localStorage.setItem('roll-for-fishing:save:1', JSON.stringify(save));
      // The cat's flags and name are the player's, in the player record beside the slots (D262).
      localStorage.setItem('roll-for-fishing:player', JSON.stringify({ version: 1, flags: { 'cat-met': true, ...flags }, names, achievements: {}, book: [] }));
    }, /** @type {const} */ ([spot, flags, names]));
    await page.reload();
    await loadFrom(page, 1);
    await page.waitForSelector('body[data-phase="idle"]', { timeout: 15000 });
    if (await page.isVisible('#event[open]')) {
      await page.waitForTimeout(450);
      await page.click('#eventChoices button:last-child');
      await page.waitForFunction(() => !document.querySelector('#event[open]'), null, { timeout: 2000 });
    }
    return /** @type {Record<string, { x: number, y: number }>} */ (JSON.parse((await page.getAttribute('body', 'data-hotspots')) ?? '{}'));
  };

  // Curious (6 to 9): nearer the inn, waiting; a tap opens its event, with nothing to give it.
  let here = await loadWith('square', { 'cat-trust': 7 }, {});
  report('the old cat: on the square, at its Curious place', Boolean(here['cat-curious']) && !here['cat-stranger'] && !here['cat-friend'], Object.keys(here).join());
  if (!here['cat-curious']) return;
  await page.mouse.click(here['cat-curious'].x, here['cat-curious'].y);
  await page.waitForSelector('#event[open]', { timeout: 2000 });
  const square = await page.evaluate(() => ({ title: document.getElementById('eventTitle')?.textContent ?? '', text: document.getElementById('eventText')?.textContent ?? '' }));
  report('the old cat: a tap opens it, waiting for you nearer the inn and meowing', /^The old cat/.test(square.title) && /meows once/.test(square.text), JSON.stringify(square));
  await page.screenshot({ path: 'dist/verify/old-cat-square.png' });
  await page.waitForTimeout(450);
  await page.click('#eventChoices button:has-text("Leave it be")');
  await page.waitForFunction(() => !document.querySelector('#event[open]'), null, { timeout: 2000 });

  // Trusted (14): by the inn's door, and the naming asks for a name.
  here = await loadWith('square', { 'cat-trust': 14 }, {});
  report('the old cat: trusted, by the inn\'s door', Boolean(here['cat-trusted']), Object.keys(here).join());
  if (here['cat-trusted']) {
    await page.mouse.click(here['cat-trusted'].x, here['cat-trusted'].y);
    await page.waitForSelector('#event[open]', { timeout: 2000 });
    const naming = await page.evaluate(() => ({
      text: document.getElementById('eventText')?.textContent ?? '',
      field: Boolean(document.querySelector('#eventChoices input.event-name')),
      greyed: /** @type {HTMLButtonElement | null} */ (document.querySelector('.event-naming button'))?.disabled,
    }));
    report('the old cat: the naming, in the owner\'s words, a field for the name and its button greyed until one is typed', /Name me, /.test(naming.text) && naming.field && naming.greyed === true, JSON.stringify(naming));
    await page.waitForTimeout(450);
    await page.fill('#eventChoices input.event-name', 'Smudge');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => /Smudge/.test(document.getElementById('eventText')?.textContent ?? ''), null, { timeout: 2000 }).catch(() => {});
    report('the old cat: Enter names it, and the next slide says its name', /^"Smudge\./.test((await page.textContent('#eventText')) ?? ''));
    await page.screenshot({ path: 'dist/verify/old-cat-named.png' });
  }

  // At the inn: asleep by the fire; a tap opens the petting, Leave ends it before the meter fills.
  here = await loadWith('inn', { 'cat-trust': 14, 'cat-named': true, 'cat-at-inn': true }, { cat: 'Smudge' });
  report('the old cat: asleep by the inn\'s fire', Boolean(here['cat-asleep']), Object.keys(here).join());
  if (!here['cat-asleep']) return;
  await page.mouse.click(here['cat-asleep'].x, here['cat-asleep'].y);
  await page.waitForSelector('#event[open]', { timeout: 2000 });
  report('the old cat: its event, by its name', ((await page.textContent('#eventTitle')) ?? '').startsWith('Smudge by the fire'));
  await page.waitForTimeout(450);
  await page.click('#eventChoices button:has-text("Pet Smudge")');
  await page.waitForSelector('body[data-minigame="waiting"]', { timeout: 2000 });
  report(
    'the old cat: the petting opens, the hint and Leave showing',
    !(await page.isVisible('#event')) && (await page.isVisible('#minigameHint')) && (await page.isVisible('#minigameLeave')) && Boolean(await page.getAttribute('body', 'data-cat-pose')),
    String(await page.getAttribute('body', 'data-cat-pose')),
  );
  // A drag across the middle of the picture: the first press starts it.
  const box = /** @type {{ x: number, y: number, width: number, height: number }} */ (await page.locator('#scene').boundingBox());
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  for (let i = 0; i < 10; i++) await page.mouse.move(box.x + box.width / 2 + (i % 2 ? 12 : -12), box.y + box.height / 2);
  await page.mouse.up();
  await page.waitForSelector('body[data-minigame="playing"]', { timeout: 2000 }).catch(() => {});
  report('the old cat: a press starts the visit, the hint goes', (await page.getAttribute('body', 'data-minigame')) === 'playing' && !(await page.isVisible('#minigameHint')));
  await page.screenshot({ path: 'dist/verify/old-cat-petting.png' });
  await page.click('#minigameLeave');
  await page.waitForSelector('#event[open]', { timeout: 4000 }).catch(() => {});
  report('the old cat: Leave before the meter fills ends it, no buff, the event goes on', ((await page.textContent('#eventText')) ?? '') === 'You leave Smudge to its dreams.' && (await page.isHidden('#minigameLeave')));
  await page.click('#eventChoices button:has-text("Get up quietly")');
  await page.waitForFunction(() => !document.querySelector('#event[open]'), null, { timeout: 2000 });
});

/** A made-up event with a roll that can't miss (D192), put into the content as the page loads it. */
const DIE_EVENT = `
content.events['verify-die'] = { id: 'verify-die', title: ['A die'], once: false, trigger: 'meter', needs: [], first: 'a', slides: {
  a: { text: ['Try your luck.'], choices: [{ text: ['Roll it'], to: 'b', needs: [], effects: [{ kind: 'roll', die: 'd20', luck: false, add: 0, target: 1, else: 'b' }] }] },
  b: { text: ['After the roll.'], choices: [{ text: ['Bye'], to: 'end', needs: [], effects: [] }] },
} };
`;

await check('the sewers: a sack, the painting, the Guild man and the ladder up to the square (8.20)', DESKTOP, '?dev&seed=1', async (page) => {
  await openBench(page);
  await page.selectOption('#dev-event', 'guild-offer');
  await page.click('#devBench button:text-is("Start")');
  await page.waitForSelector('#event[open]', { timeout: 2000 });
  report('the sewers: the offer', ((await page.textContent('#eventText')) ?? '').includes('Will you come with me?'));
  await page.waitForTimeout(450);
  await page.click('#eventChoices button:has-text("Yes")');
  await page.waitForFunction(() => document.querySelector('#eventText')?.textContent?.includes('sack'), null, { timeout: 2000 });
  await page.waitForTimeout(450);
  await page.click('#eventChoices button:has-text("Get to work")');
  await page.waitForFunction(() => !document.querySelector('#event[open]'), null, { timeout: 2000 });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  report('the sewers: at the water, painted', (await page.getAttribute('body', 'data-place')) === 'water' && (await page.getAttribute('canvas', 'data-painting')) === 'sewers');
  /** Where the tappable hotspots are on the page, as the game notes them (src/ui/places.js). */
  const hotspots = async () => /** @type {Record<string, { x: number, y: number }>} */ (JSON.parse((await page.getAttribute('body', 'data-hotspots')) ?? '{}'));
  const here = await hotspots();
  report('the sewers: the ladder and the Guild man to tap', Boolean(here.ladder && here['guild-man']), Object.keys(here).join());
  await page.locator('canvas').first().screenshot({ path: 'dist/verify/sewers.png' });
  await page.mouse.move(here.ladder.x, here.ladder.y);
  report('the sewers: a hand over the ladder', (await page.evaluate(() => document.getElementById('scene')?.style.cursor)) === 'pointer');
  await page.mouse.click(here['guild-man'].x, here['guild-man'].y);
  await page.waitForSelector('#event[open]', { timeout: 2000 });
  report('the sewers: tapping the Guild man, his count', ((await page.textContent('#eventText')) ?? '').includes('0 of 20'));
  report('the sewers: no cast for the tap', (await page.getAttribute('body', 'data-phase')) === 'idle');
  await page.waitForTimeout(450);
  await page.click('#eventChoices button:has-text("Back to it")');
  await page.waitForFunction(() => !document.querySelector('#event[open]'), null, { timeout: 2000 });
  await page.mouse.click(here.ladder.x, here.ladder.y);
  await page.waitForSelector('#event[open]', { timeout: 2000 });
  report('the sewers: the ladder', (await page.textContent('#eventTitle')) === 'The ladder');
  await page.waitForTimeout(450);
  await page.click('#eventChoices button:has-text("Climb up")');
  await page.waitForFunction(() => document.body.dataset.place === 'town', null, { timeout: 2000 }).catch(() => {});
  report('the sewers: up the ladder, in town', (await page.getAttribute('body', 'data-place')) === 'town');
});

await check('the event die: it rolls in the pop-up, lands gold, then the next slide (8.19)', DESKTOP, '?dev&seed=1', async (page) => {
  await page.route('**/src/generated/content.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()) + DIE_EVENT });
  });
  await page.reload();
  await loadFrom(page, 1);
  await page.waitForSelector('body[data-phase="idle"]', { timeout: 15000 });
  await openBench(page);
  await page.selectOption('#dev-event', 'verify-die');
  await page.click('#devBench button:text-is("Start")');
  await page.waitForSelector('#event[open]', { timeout: 2000 });
  await page.waitForTimeout(450);
  await page.click('#eventChoices button:has-text("Roll it")');
  await page.waitForSelector('.event-die canvas', { timeout: 1000 });
  report('the event die: a die in the pop-up, where the choices were', (await page.locator('#eventChoices button').count()) === 0);
  report('the event die: the log waits for it to land', !/You roll a d20/.test(await logText(page)));
  await page.waitForSelector('.event-die.made', { timeout: 2000 });
  await page.screenshot({ path: 'dist/verify/event-die.png' });
  await page.waitForFunction(() => document.querySelector('#eventText')?.textContent?.includes('After the roll'), null, { timeout: 3000 });
  report('the event die: then the next slide', true);
  const log = await logText(page);
  report('the event die: the log has the die and that it was enough, no total', /You roll a d20: \d+\. It is enough\./.test(log), log.slice(-120));
  report('the event die: in the log the choice comes before its roll (13.2)', log.indexOf('> Roll it') >= 0 && log.indexOf('> Roll it') < log.indexOf('You roll a d20') && log.indexOf('You roll a d20') < log.indexOf('After the roll'), log.slice(-200));
});

/** The same, rolling a d6 (8.21): the drawn d6, with pips. */
const DIE_EVENT_D6 = DIE_EVENT.replaceAll("'verify-die'", "'verify-d6'").replace("die: 'd20'", "die: 'd6'");

await check('the event die: a d6 rolls in the pop-up, drawn with pips, and lands gold (8.21)', DESKTOP, '?dev&seed=1', async (page) => {
  await page.route('**/src/generated/content.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()) + DIE_EVENT_D6 });
  });
  await page.reload();
  await loadFrom(page, 1);
  await page.waitForSelector('body[data-phase="idle"]', { timeout: 15000 });
  await openBench(page);
  await page.selectOption('#dev-event', 'verify-d6');
  await page.click('#devBench button:text-is("Start")');
  await page.waitForSelector('#event[open]', { timeout: 2000 });
  await page.waitForTimeout(450);
  await page.click('#eventChoices button:has-text("Roll it")');
  await page.waitForSelector('.event-die[data-die="d6"] canvas', { timeout: 1000 });
  report('the event die: a d6 drawn, not a plain square', (await page.locator('.event-die-face').count()) === 0);
  await page.waitForSelector('.event-die.made', { timeout: 2000 });
  // The landed die: its face pale, its pips outlined gold, all in whole pixels.
  const colours = await page.evaluate(() => {
    const canvas = /** @type {HTMLCanvasElement} */ (document.querySelector('.event-die canvas'));
    const data = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d')).getImageData(0, 0, canvas.width, canvas.height).data;
    const seen = new Set();
    for (let i = 0; i < data.length; i += 4) if (data[i + 3]) seen.add(`#${[0, 1, 2].map((k) => data[i + k].toString(16).padStart(2, '0')).join('')}`);
    return [...seen];
  });
  report('the event die: the d6 landed gold', colours.includes('#ffd36b') && colours.includes('#fbf1d3'), colours.join());
  await page.screenshot({ path: 'dist/verify/event-die-d6.png' });
  await page.waitForFunction(() => document.querySelector('#eventText')?.textContent?.includes('After the roll'), null, { timeout: 3000 });
  const log = await logText(page);
  report('the event die: the log has the d6 and that it was enough', /You roll a d6: [1-6]\. It is enough\./.test(log), log.slice(-120));
});

await check('taste: a fish eaten raw (D138)', DESKTOP, '?seed=1', async (page) => {
  // The saved game, given the Sushi enjoyer perk and two roach, and loaded again.
  await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('roll-for-fishing:save:1') ?? '{}');
    save.character.xp = 100;
    save.character.perks = { 2: 'sushi-enjoyer' };
    save.bucket = [{ fish: { species: 'roach', subname: -1, band: 2, size: 20, difficulty: 1, xp: 1, rarity: 'common' }, count: 2 }];
    localStorage.setItem('roll-for-fishing:save:1', JSON.stringify(save));
  });
  await page.reload();
  await loadFrom(page, 1);
  await page.waitForSelector('body[data-phase="idle"]', { timeout: 15000 });
  await page.click('#bucket');
  await page.hover('[data-fish="0"]');
  const before = (await page.textContent('.tip')) ?? '';
  report('taste: the tooltip keeps quiet before the fish is eaten', before.includes('Roach') && !before.includes('Taste'), before);
  await page.click('[data-fish="0"]', { button: 'right' });
  await page.click('.context-menu button:has-text("Eat")');
  const log = await logText(page);
  report('taste: the log says how it eats', /You eat \[?Roach\]? raw\. Bony and bland/.test(log), log);
  await page.hover('[data-fish="0"]');
  const after = (await page.textContent('.tip')) ?? '';
  report('taste: the tooltip tells a Sushi enjoyer, once eaten', after.includes('Taste: Poor') && after.includes('Bony and bland'), after);
  await page.screenshot({ path: 'dist/verify/taste.png' });
});

await check('look underwater: the wizard sees the pool (D139)', DESKTOP, '?seed=1', async (page, tap) => {
  // The saved game, made a wizard with Look Underwater, and loaded again.
  await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('roll-for-fishing:save:1') ?? '{}');
    save.character.classId = 'fishing-wizard';
    save.character.xp = 10;
    save.character.perks = { 1: 'summon-fish', 3: 'look-underwater' };
    localStorage.setItem('roll-for-fishing:save:1', JSON.stringify(save));
  });
  await page.reload();
  await loadFrom(page, 1);
  await page.waitForSelector('body[data-phase="idle"]', { timeout: 15000 });
  const pool = () => page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('roll-for-fishing:save:1') ?? '{}');
    return (save.escaped[`${save.location}/${save.spot}`] ?? []).map((/** @type {{ looks?: number }} */ f) => f.looks ?? 0);
  });
  const stocked = await pool();
  report('look underwater: the pool is stocked as soon as the spot shows', stocked.length >= 5 && stocked.length <= 15 && stocked.every((n) => n === 0), String(stocked.length));
  await page.click('[data-ability="look-underwater"]');
  report('look underwater: the scene goes under the water', (await page.getAttribute('body', 'data-place')) === 'look');
  const log = await logText(page);
  report('look underwater: the log counts the fish', log.includes(`You look under the water: ${stocked.length} fish.`), log);
  report('look underwater: every fish has been looked at once', (await pool()).every((n) => n === 1));
  // Long enough for a shoal to gather behind its leader (D151).
  await page.waitForTimeout(3000);
  await page.screenshot({ path: 'dist/verify/look-underwater.png' });
  await tap();
  report('look underwater: a tap is back on the bank, and casts nothing', (await page.getAttribute('body', 'data-place')) === 'water' && (await page.getAttribute('body', 'data-phase')) === 'idle');
  await page.screenshot({ path: 'dist/verify/pool-shadows.png' });
});

await check('look underwater: a fish known by name adds +3 on the roll (D217)', PHONE, '?dev&seed=1&wait=600', async (page, tap) => {
  // A wizard with Look Underwater, loaded once so the pool is stocked, then every fish in it met and named.
  await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('roll-for-fishing:save:1') ?? '{}');
    save.character.classId = 'fishing-wizard';
    save.character.xp = 10;
    save.character.perks = { 1: 'summon-fish', 3: 'look-underwater' };
    localStorage.setItem('roll-for-fishing:save:1', JSON.stringify(save));
  });
  await page.reload();
  await loadFrom(page, 1);
  await page.waitForSelector('body[data-phase="idle"]', { timeout: 15000 });
  await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('roll-for-fishing:save:1') ?? '{}');
    const key = `${save.location}/${save.spot}`;
    save.escaped[key] = (save.escaped[key] ?? []).map((/** @type {any} */ f) => {
      const { wild, ...met } = f;
      return { ...met, looks: 3 };
    });
    localStorage.setItem('roll-for-fishing:save:1', JSON.stringify(save));
  });
  await page.reload();
  await loadFrom(page, 1);
  await page.waitForSelector('body[data-phase="idle"]', { timeout: 15000 });
  // A bite for certain, from the pool (Recall's value).
  await openBench(page);
  for (const [name, value] of [['fishFind', '100'], ['fromPool', '1']]) {
    await page.fill(`#dev-${name}`, value);
    await page.press(`#dev-${name}`, 'Enter');
  }
  await closePane(page);
  await tap();
  await page.waitForSelector('body[data-phase="bite"]', { timeout: 3000 });
  await tap();
  await page.waitForSelector('body[data-phase="done"]', { timeout: 2000 });
  await page.waitForSelector('body:not([data-dice])', { timeout: 3000 });
  const detail = (await page.textContent('#log .roll')) ?? '';
  report('look underwater: the roll shows +3 Look Underwater', detail.includes('+ 3 Look Underwater'), detail);
});

await check('look underwater at the swamp: its own picture (D159)', DESKTOP, '?seed=1', async (page) => {
  // A wizard with Look Underwater, saved at the swamp, and loaded again.
  await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('roll-for-fishing:save:1') ?? '{}');
    save.character.classId = 'fishing-wizard';
    save.character.xp = 10;
    save.character.perks = { 1: 'summon-fish', 3: 'look-underwater' };
    save.location = 'lake';
    save.spot = 'swamp';
    localStorage.setItem('roll-for-fishing:save:1', JSON.stringify(save));
  });
  await page.reload();
  await loadFrom(page, 1);
  await page.waitForSelector('body[data-phase="idle"]', { timeout: 15000 });
  if (await page.isVisible('#event[open]')) {
    await page.waitForTimeout(450);
    await page.click('#eventChoices button:last-child');
  }
  await page.click('[data-ability="look-underwater"]');
  report('look underwater at the swamp: under the water', (await page.getAttribute('body', 'data-place')) === 'look');
  report('look underwater at the swamp: the swamp picture', (await page.getAttribute('body', 'data-under')) === 'swamp', (await page.getAttribute('body', 'data-under')) ?? 'none');
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'dist/verify/look-underwater-swamp.png' });
});

await check('the adjustable line: a depth button and its picker (D148)', DESKTOP, '?seed=1', async (page) => {
  await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('roll-for-fishing:save:1') ?? '{}');
    save.equipped.line = { id: 'adjustable-line', count: 1 };
    localStorage.setItem('roll-for-fishing:save:1', JSON.stringify(save));
  });
  await page.reload();
  await loadFrom(page, 1);
  await page.waitForSelector('body[data-phase="idle"]', { timeout: 15000 });
  const button = page.locator('[data-ability="line-depth"]');
  report('the adjustable line: its button is on the bar', (await button.count()) === 1);
  await button.click();
  report('the adjustable line: the picker shows four depths and "Any depth"', (await page.locator('#depthPicker input[type=radio]').count()) === 5);
  report('the adjustable line: unset, "Any depth" is chosen', await page.isChecked('#depth-any'));
  await page.screenshot({ path: 'dist/verify/depth-picker.png' });
  await page.click('#depth-bottom');
  report('the adjustable line: set to the bottom, the picker closes', (await page.locator('#depthPicker').count()) === 0);
  report('the adjustable line: the log says so', (await logText(page)).includes('You set your line for the Bottom.'), await logText(page));
  report('the adjustable line: the button shows the depth', ((await button.textContent()) ?? '').includes('B'), (await button.textContent()) ?? '');
  // The number on the button is its key (C3).
  const key = (await button.locator('.action-key').textContent()) ?? '';
  await page.keyboard.press(key);
  report('the adjustable line: its number key opens the picker', (await page.locator('#depthPicker').count()) === 1, `key ${key}`);
  report('the adjustable line: the bottom is chosen', await page.isChecked('#depth-bottom'));
  await page.screenshot({ path: 'dist/verify/depth-picker-set.png' });
  // "Any depth" clears it (D203).
  await page.click('#depth-any');
  report('the adjustable line: "Any depth" closes the picker', (await page.locator('#depthPicker').count()) === 0);
  report('the adjustable line: "Any depth" is logged', (await logText(page)).includes('Your line is no longer set for a depth.'), await logText(page));
  report('the adjustable line: cleared, the button shows a dash', ((await button.textContent()) ?? '').includes('–'), (await button.textContent()) ?? '');
});

await check('a Tiny fish on the hook', PHONE, '?dev&seed=1', async (page) => {
  await openBench(page);
  await page.click('text=Tiny fish');
  await closePane(page);
  await page.click('#bucket');
  // In the fish's options, on right-click (R21.1).
  await page.click('[data-fish="0"]', { button: 'right' });
  const button = page.locator('.context-menu button:has-text("Hook as bait")');
  report('a Tiny fish on the hook: in its options', (await button.count()) === 1, (await page.textContent('.context-menu')) ?? '');
  report('a Tiny fish on the hook: Release is there too', (await page.locator('.context-menu button:has-text("Release fish")').count()) === 1);
  await page.screenshot({ path: 'dist/verify/tiny-fish.png' });
  await button.click();
  report('a Tiny fish on the hook: the log says so', /You put \[?Tiny Roach\]? on the hook\./.test(await logText(page)), await logText(page));
  report('a Tiny fish on the hook: it left the bucket', (await page.locator('[data-fish]').count()) === 0);
});

// ---------- Equipment and the bag (5.1, 5.2, D83) ----------

/** The middle of an element, on the page. */
const centre = async (page, selector) => {
  // A long bag scrolls: bring the slot into view first.
  await page.locator(selector).scrollIntoViewIfNeeded();
  const box = await page.locator(selector).boundingBox();
  if (!box) throw new Error(`${selector} not visible`);
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};
/** What a slot holds, by its aria-label. */
const slotLabel = (page, key) => page.getAttribute(`[data-slot="${key}"]`, 'aria-label');
/** A bag slot by the item's name. */
const bagSlot = (name) => `#bagBody .slot[aria-label^="${name}"]`;
/** The ?dev bench's button that puts one of every equippable item in the bags. */
const addEquippables = async (page) => {
  await openBench(page);
  await page.click('text=Add every equippable item');
};

// ---------- The consumable slots and chum (8.48, D280) ----------

/** A save in slot 1 with these in the bags, loaded. */
const withBagsLoaded = async (page, bags) => {
  await page.evaluate((list) => {
    const save = JSON.parse(localStorage.getItem('roll-for-fishing:save:1') ?? '{}');
    save.bags = list;
    localStorage.setItem('roll-for-fishing:save:1', JSON.stringify(save));
  }, bags);
  await page.reload();
  await loadFrom(page, 1);
  await page.waitForSelector('body[data-phase="idle"]', { timeout: 15000 });
};

await check('consumable slots: put chum in one, throw it, empty it; chum from the bags; a drag onto a slot (8.48)', DESKTOP, '?seed=1', async (page) => {
  await withBagsLoaded(page, [
    { id: 'greedy-chum', count: 3 },
    { id: 'steady-hand-draught', count: 1 },
  ]);
  const first = page.locator('[data-ability="consumable-0"]');
  const second = page.locator('[data-ability="consumable-1"]');
  report('consumable slots: two on the bar', (await first.count()) === 1 && (await second.count()) === 1);
  await first.click();
  report('consumable slots: an empty one opens its picker', (await page.locator('#consumablePicker').count()) === 1);
  report('consumable slots: the picker lists what can go in', (await page.locator('#consumablePicker .consumable-choice').count()) === 2);
  await page.screenshot({ path: 'dist/verify/consumable-picker.png' });
  await page.click('#consumablePicker .consumable-choice[data-item="greedy-chum"]');
  report('consumable slots: chosen, the picker closes', (await page.locator('#consumablePicker').count()) === 0);
  report('consumable slots: the slot shows the chum', (await first.getAttribute('data-item')) === 'greedy-chum');
  report('consumable slots: and how many', ((await first.locator('.action-count').textContent()) ?? '') === '3', (await first.locator('.action-count').textContent()) ?? '');
  // Its number key throws it, as a click does.
  const key = (await first.locator('.action-key').textContent()) ?? '';
  await page.keyboard.press(key);
  report('consumable slots: its key throws the chum', /You throw \[?Greedy chum\]? in the water/.test(await logText(page)), await logText(page));
  report('consumable slots: one used up', ((await first.locator('.action-count').textContent()) ?? '') === '2');
  report('chum: on the buff bar while here', (await page.locator('.buff[data-id="chum-greedy-chum"]').count()) === 1);
  const saved = await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('roll-for-fishing:save:1') ?? '{}');
    const key = save.spot ? `${save.location}/${save.spot}` : save.location;
    return { chum: save.pools?.[key]?.chum ?? [], slots: save.consumables ?? [] };
  });
  report('chum: kept in the pool, not on the player', saved.chum.length === 1 && saved.chum[0].id === 'greedy-chum', JSON.stringify(saved));
  report('consumable slots: saved', saved.slots[0] === 'greedy-chum', JSON.stringify(saved.slots));
  await page.screenshot({ path: 'dist/verify/consumable-slot.png' });
  // A right-click opens the picker, to empty it.
  await first.click({ button: 'right' });
  report('consumable slots: a right-click opens the picker', (await page.locator('#consumablePicker').count()) === 1);
  await page.click('#consumablePicker .consumable-clear');
  report('consumable slots: emptied', (await first.getAttribute('data-item')) === null && (await first.locator('.action-count').textContent()) === '');
  // Chum is thrown from the bags too.
  await page.click('#bag');
  await page.click('#tab-consumables');
  await page.click(bagSlot('Greedy chum'), { button: 'right' });
  // Two were left; one shows no count.
  report('chum: thrown from the bags with a right-click', ((await page.locator(bagSlot('Greedy chum')).getAttribute('aria-label')) ?? '') === 'Greedy chum', (await page.locator(bagSlot('Greedy chum')).getAttribute('aria-label')) ?? '');
  // A mouse drags a potion from the bags onto a slot, as in WoW.
  const from = await centre(page, bagSlot('Steady-hand draught'));
  const to = await centre(page, '[data-ability="consumable-1"]');
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + 20, from.y, { steps: 3 });
  report('consumable slots: dragging a potion lights them up', (await page.locator('[data-ability="consumable-1"].drop-ok').count()) === 1);
  await page.mouse.move(to.x, to.y, { steps: 8 });
  await page.mouse.up();
  report('consumable slots: dragged onto a slot', (await second.getAttribute('data-item')) === 'steady-hand-draught');
  report('consumable slots: the potion stays in the bags', (await page.locator(bagSlot('Steady-hand draught')).count()) === 1);
});

await check('consumable slots on a phone: a tap fills one, a tap uses it (8.48)', PHONE, '?seed=1', async (page) => {
  await withBagsLoaded(page, [{ id: 'drowsy-chum', count: 1 }]);
  await page.tap('[data-ability="consumable-0"]');
  await page.tap('#consumablePicker .consumable-choice[data-item="drowsy-chum"]');
  const slot = page.locator('[data-ability="consumable-0"]');
  report('consumable slots on a phone: filled with a tap', (await slot.getAttribute('data-item')) === 'drowsy-chum');
  await page.screenshot({ path: 'dist/verify/consumable-slot-phone.png' });
  await slot.tap();
  report('consumable slots on a phone: a tap throws it', /You throw \[?Drowsy chum\]? in the water/.test(await logText(page)), await logText(page));
  report('consumable slots on a phone: none left, greyed', ((await slot.getAttribute('class')) ?? '').includes('unusable'), (await slot.getAttribute('class')) ?? '');
});

await check('equipment: drag, right-click, no rod', DESKTOP, '?dev&seed=1', async (page, tap) => {
  await addEquippables(page);
  await page.click('#player');
  await page.click('#bag');
  report('equipment: the character and the bag open together', (await page.isVisible('#pane')) && (await page.isVisible('#bagPane')));
  const shown = await page.locator('#doll .slot').count();
  report('equipment: seven slots on the paper doll', shown === 7, `${shown}`);

  // A mouse drag from the bag onto the hat slot.
  const from = await centre(page, bagSlot('Straw hat'));
  const to = await centre(page, '[data-slot="hat"]');
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + 20, from.y, { steps: 3 });
  report('equipment: dragging lights up the slot it fits', await page.locator('[data-slot="hat"].drop-ok').count() === 1);
  await page.mouse.move(to.x, to.y, { steps: 8 });
  await page.mouse.up();
  report('equipment: dragged into the hat slot', (await slotLabel(page, 'hat')) === 'Straw hat', await slotLabel(page, 'hat'));
  report('equipment: and out of the bag', (await page.locator(bagSlot('Straw hat')).count()) === 0);
  // The pointer rests on the hat slot, so its tooltip may show on hover (D119);
  // nothing else may be left over from the drag.
  const after = (await page.isVisible('.tip')) ? ((await page.textContent('.tip')) ?? '') : '';
  report('equipment: no tooltip left over from the drag', after === '' || after.startsWith('Straw hat'), after);

  // The wrong slot is refused, in red.
  const crumbs = await centre(page, bagSlot('Bread crumbs'));
  const rod = await centre(page, '[data-slot="rod"]');
  await page.mouse.move(crumbs.x, crumbs.y);
  await page.mouse.down();
  await page.mouse.move(rod.x, rod.y, { steps: 8 });
  await page.mouse.up();
  report('equipment: the wrong slot says so', ((await page.textContent('#errors')) ?? '').includes("doesn't go in that slot"));

  // An item in the bags says how to equip it, by the pointer (D163).
  await page.hover(bagSlot('Willow rod'));
  const hint = await page.locator('.tip .tip-hint').allTextContents();
  report('equipment: the tooltip says "Right-click to equip"', hint.join() === 'Right-click to equip', hint.join());

  // Right-click equips, and swaps with what was there.
  await page.click(bagSlot('Willow rod'), { button: 'right' });
  report('equipment: right-click equips', (await slotLabel(page, 'rod')) === 'Willow rod', await slotLabel(page, 'rod'));
  report('equipment: the old rod goes to the bag', (await page.locator(bagSlot('A stick with some string tied to it')).count()) === 1);
  await page.click(bagSlot('Bread crumbs'), { button: 'right' });
  report('equipment: bait goes in as the whole stack', (await slotLabel(page, 'bait')) === 'Bread crumbs ×10', await slotLabel(page, 'bait'));
  await page.click(bagSlot('Fish and where to find them'), { button: 'right' });
  await page.click(bagSlot('Heavy bait'), { button: 'right' });
  report('equipment: two trinkets', (await slotLabel(page, 'trinket1')) === 'Fish and where to find them - waterproof compendium' && (await slotLabel(page, 'trinket2')) === 'Heavy bait');
  await page.click(bagSlot('Bluejay-feather bobber'), { button: 'right' });
  await page.screenshot({ path: 'dist/verify/equipment.png' });

  // Right-click on the rod takes it off; a cast then needs one.
  await page.click('[data-slot="rod"]', { button: 'right' });
  report('equipment: right-click on a slot takes it off', ((await slotLabel(page, 'rod')) ?? '').startsWith('Rod'), await slotLabel(page, 'rod'));
  await closePane(page);
  await tap();
  await page.waitForTimeout(100);
  report('equipment: no rod, no cast', (await page.getAttribute('body', 'data-phase')) === 'idle');
  const error = (await page.textContent('#errors')) ?? '';
  report('equipment: "Must have a fishing pole equipped."', error.includes('Must have a fishing pole equipped.'), error);
  await page.screenshot({ path: 'dist/verify/no-rod.png' });

  // It all survives a reload.
  await page.reload();
  await loadFrom(page, 1);
  await page.click('#player');
  report('equipment: saved', (await slotLabel(page, 'hat')) === 'Straw hat' && (await slotLabel(page, 'trinket2')) === 'Heavy bait');
});

await check('equipment: the bobber, and nothing changes while the line is out', DESKTOP, '?dev&seed=1&wait=6000', async (page, tap) => {
  await addEquippables(page);
  await closePane(page);
  await page.click('#bag');
  await page.click(bagSlot('Bluejay-feather bobber'), { button: 'right' });
  await page.click('#bag');
  await tap();
  await page.waitForSelector('body[data-phase="waiting"]');
  await page.waitForTimeout(1500);
  // The canvas can't be read back (WebGL), so the check reads what the scene
  // was told to draw; the screenshot shows it.
  const look = await page.getAttribute('#scene', 'data-bobber');
  report('equipment: the bobber drawn in the bluejay blue', (look ?? '').includes('#3a6fd8'), look ?? '');
  await page.screenshot({ path: 'dist/verify/bobber.png' });
  await page.click('#player');
  await page.click('[data-slot="rod"]', { button: 'right' });
  report('equipment: not while the line is out', (await slotLabel(page, 'rod')) === 'A stick with some string tied to it');
  report('equipment: and says so', ((await page.textContent('#errors')) ?? '').includes("can't change equipment"));
});

await check('equipment by touch: a long press equips (D163)', PHONE, '?dev&seed=1', async (page) => {
  await addEquippables(page);
  await page.click('#player');
  await page.click('#bag');
  report('equipment by touch: the bag over the log, the character over the scene', (await page.isVisible('#pane')) && (await page.isVisible('#bagPane')));
  await page.screenshot({ path: 'dist/verify/equipment-phone.png' });
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p.x, y: p.y }] : [] });
  const longPress = async (p) => {
    await touch('touchStart', p);
    await page.waitForTimeout(900);
    await touch('touchEnd');
    await page.waitForTimeout(100);
  };
  const lines = () => page.locator(bagSlot('Horsehair line')).count();

  // A tap on an item in the bags shows its tooltip, ending with how to equip it.
  await page.tap(bagSlot('Horsehair line'));
  const hint = await page.locator('.tip .tip-hint').allTextContents();
  report('equipment by touch: the tooltip says "Long press to equip"', hint.join() === 'Long press to equip', hint.join());
  await page.screenshot({ path: 'dist/verify/equip-hint-phone.png' });
  await page.tap(bagSlot('Horsehair line'));

  // A quick swipe is a scroll, not a long press.
  const from = await centre(page, bagSlot('Horsehair line'));
  await touch('touchStart', from);
  await touch('touchMove', { x: from.x, y: from.y - 40 });
  await page.waitForTimeout(900);
  await touch('touchEnd');
  report('equipment by touch: a swipe does not equip', (await slotLabel(page, 'line')) === 'Line: Empty', await slotLabel(page, 'line'));

  // A long press on an item in the bags puts it in its slot, once.
  const bagged = await page.locator('#bagBody .slot[data-drag]').count();
  await longPress(await centre(page, bagSlot('Horsehair line')));
  report('equipment by touch: a long press equips', (await slotLabel(page, 'line')) === 'Horsehair line', await slotLabel(page, 'line'));
  report('equipment by touch: once', (await page.locator('#bagBody .slot[data-drag]').count()) === bagged - 1 && (await lines()) === 0);
  report('equipment by touch: no tooltip left from the long press', !(await page.isVisible('.tip')));

  // A long press on an equipped item takes it off, into the bags.
  await longPress(await centre(page, '[data-slot="line"]'));
  report('equipment by touch: a long press on a slot takes it off', (await slotLabel(page, 'line')) === 'Line: Empty', await slotLabel(page, 'line'));
  report('equipment by touch: back in the bags, once', (await lines()) === 1 && !((await page.textContent('#errors')) ?? '').trim(), `${await lines()}`);
  await longPress(await centre(page, bagSlot('Horsehair line')));
  report('equipment by touch: and on again', (await slotLabel(page, 'line')) === 'Horsehair line', await slotLabel(page, 'line'));

  // A tap still shows the tooltip.
  await page.tap('[data-slot="line"]');
  report('equipment by touch: a tap shows the tooltip', ((await page.textContent('.tip')) ?? '').startsWith('Horsehair line'));
  // Its effects, made from the item (5.4): the upside green, the downside red.
  const good = await page.locator('.tip .tip-good').allTextContents();
  const bad = await page.locator('.tip .tip-bad').allTextContents();
  report('tooltips: no sell price, there is no money (D85)', !((await page.textContent('.tip')) ?? '').includes('Sells'));
  report('tooltips: effects in green and red', good.join() === '+0.5 s time to strike' && bad.join() === '−0.05 s time for a fast strike', `${good} / ${bad}`);
  await page.screenshot({ path: 'dist/verify/tooltip-effects.png' });
});

// ---------- Reading windows, WoW's book frame (13.8, D202) ----------

/** The three lorebook pages' names, in the bags' order. */
const PAGES = ['A sodden page (1 of 3)', 'A sodden page (2 of 3)', 'A sodden page (3 of 3)'];
/**
 * The saved game with the three lorebook pages in its bags, loaded again; the
 * third page's text made long enough to turn pages, by serving a changed
 * content file (the real pages each fit on one).
 */
const withPages = async (page) => {
  await page.route('**/src/generated/content.js', async (route) => {
    const body = await (await route.fetch()).text();
    const filler = "The scribe's hand runs on, line after line, about the valley and its elves. ".repeat(30);
    await route.fulfill({ body: body.replace('A hundred years later the dragons came back', `${filler}\\n\\n${filler}\\n\\nA hundred years later the dragons came back`), contentType: 'text/javascript' });
  });
  await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('roll-for-fishing:save:1') ?? '{}');
    save.bags = [...save.bags, { id: 'lorebook-page-1', count: 1 }, { id: 'lorebook-page-2', count: 1 }, { id: 'lorebook-page-3', count: 1 }];
    localStorage.setItem('roll-for-fishing:save:1', JSON.stringify(save));
  });
  await page.reload();
  await loadFrom(page, 1);
  await page.waitForSelector('body[data-phase="idle"]', { timeout: 15000 });
  if (await page.isVisible('#event[open]')) {
    await page.waitForTimeout(450);
    await page.click('#eventChoices button:last-child');
    await page.waitForFunction(() => !document.querySelector('#event[open]'), null, { timeout: 2000 });
  }
  await closePane(page);
  await page.click('#bag');
  await page.click('#tab-stuff');
};
/** The open page's paragraphs, a space between. */
const bookText = (page) => page.$$eval('#bookPage p', (ps) => ps.map((p) => p.textContent).join(' '));

await check('reading: a page from the bags by right-click, in its own window (13.8)', DESKTOP, '?dev&seed=1', async (page) => {
  await withPages(page);
  // The tooltip no longer holds the text, and says how to read it.
  await page.hover(bagSlot(PAGES[0]));
  const tip = (await page.textContent('.tip')) ?? '';
  report('reading: the tooltip holds no page text', tip.startsWith(PAGES[0]) && !tip.includes('Long ago'), tip);
  const hint = await page.locator('.tip .tip-hint').allTextContents();
  report('reading: the tooltip says "Right-click to read"', hint.join() === 'Right-click to read', hint.join());
  await page.screenshot({ path: 'dist/verify/read-hint-desktop.png' });

  await page.click(bagSlot(PAGES[0]), { button: 'right' });
  await page.waitForSelector('#book[open]', { timeout: 2000 });
  report('reading: a right-click opens the window', true);
  report('reading: the item\'s name as its title', (await page.textContent('#bookTitle')) === PAGES[0], (await page.textContent('#bookTitle')) ?? '');
  report('reading: the page\'s text on it', (await bookText(page)).startsWith('Long ago, before the lake'), await bookText(page));
  report('reading: one page, no page turns', !(await page.isVisible('#bookFoot')));
  report('reading: no tooltip left over it', !(await page.isVisible('.tip')));
  report('reading: the item stays in the bags', (await page.locator(bagSlot(PAGES[0])).count()) === 1);
  await page.screenshot({ path: 'dist/verify/read-dark.png' });
  await page.click('#bookClose');
  report('reading: the close button closes it', !(await page.isVisible('#book')));

  // The light theme: the page stays parchment, the window follows the theme.
  await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
  await page.click(bagSlot(PAGES[1]), { button: 'right' });
  await page.waitForSelector('#book[open]', { timeout: 2000 });
  report('reading: the second page', (await bookText(page)).startsWith('The treasures drew dragons'), await bookText(page));
  await page.screenshot({ path: 'dist/verify/read-light.png' });
  await page.keyboard.press('Escape');
  report('reading: Escape closes it', !(await page.isVisible('#book')));
  await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));

  // A text longer than a page turns pages, as WoW's book does.
  await page.click(bagSlot(PAGES[2]), { button: 'right' });
  await page.waitForSelector('#book[open]', { timeout: 2000 });
  report('reading: a long text has page turns', await page.isVisible('#bookFoot'));
  report('reading: it opens on page 1', (await page.textContent('#bookNumber')) === 'Page 1' && (await page.isDisabled('#bookPrev')), (await page.textContent('#bookNumber')) ?? '');
  const fits = await page.evaluate(() => {
    const p = /** @type {HTMLElement} */ (document.getElementById('bookPage'));
    return p.scrollHeight <= p.clientHeight + 1;
  });
  report('reading: the page holds what it shows', fits);
  await page.screenshot({ path: 'dist/verify/read-pages.png' });
  const first = await bookText(page);
  const seen = [first];
  for (let i = 0; i < 20 && !(await page.isDisabled('#bookNext')); i++) {
    await page.click('#bookNext');
    seen.push(await bookText(page));
  }
  report('reading: Next turns the page', seen.length > 1 && seen[1] !== first && (await page.textContent('#bookNumber')) === `Page ${seen.length}`, `${seen.length} pages`);
  report('reading: the last page ends the text', seen.at(-1)?.trim().endsWith('A lake took its place.') ?? false, seen.at(-1)?.slice(-60));
  const words = (s) => s.split(/\s+/).filter(Boolean).length;
  report('reading: no word lost between pages', seen.reduce((n, s) => n + words(s), 0) === words("The scribe's hand runs on, line after line, about the valley and its elves. ".repeat(60)) + words('A hundred years later the dragons came back, breathing water, ice and steam, and a great storm with them. When they were done, the valley was gone. A lake took its place.'));
  await page.click('#bookPrev');
  report('reading: Prev turns back', (await bookText(page)) === seen.at(-2), (await page.textContent('#bookNumber')) ?? '');
  await page.click('#bookClose');
});

await check('reading: a long press reads a page on a phone (13.8)', PHONE, '?dev&seed=1', async (page) => {
  await withPages(page);
  await page.tap(bagSlot(PAGES[0]));
  const tip = (await page.textContent('.tip')) ?? '';
  report('reading by touch: the tooltip holds no page text', tip.startsWith(PAGES[0]) && !tip.includes('Long ago'), tip);
  const hint = await page.locator('.tip .tip-hint').allTextContents();
  report('reading by touch: the tooltip says "Long press to read"', hint.join() === 'Long press to read', hint.join());
  await page.screenshot({ path: 'dist/verify/read-hint-phone.png' });
  await page.tap(bagSlot(PAGES[0]));

  const cdp = await page.context().newCDPSession(page);
  const touch = (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p.x, y: p.y }] : [] });
  const longPress = async (p) => {
    await touch('touchStart', p);
    await page.waitForTimeout(900);
    await touch('touchEnd');
    await page.waitForTimeout(100);
  };
  await longPress(await centre(page, bagSlot(PAGES[0])));
  report('reading by touch: a long press opens the window', await page.isVisible('#book[open]'));
  report('reading by touch: the page\'s text on it', (await bookText(page)).startsWith('Long ago, before the lake'), await bookText(page));
  report('reading by touch: no tooltip left from the long press', !(await page.isVisible('.tip')));
  const inside = await page.evaluate(() => {
    const r = /** @type {Element} */ (document.getElementById('book')).getBoundingClientRect();
    return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight;
  });
  report('reading by touch: the window fits the screen', inside);
  await page.screenshot({ path: 'dist/verify/read-phone-dark.png' });
  await page.tap('#bookClose');
  report('reading by touch: closed', !(await page.isVisible('#book')));

  await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
  await longPress(await centre(page, bagSlot(PAGES[2])));
  report('reading by touch: a long text has page turns', await page.isVisible('#bookFoot'));
  await page.tap('#bookNext');
  report('reading by touch: a tap turns the page', (await page.textContent('#bookNumber')) === 'Page 2', (await page.textContent('#bookNumber')) ?? '');
  await page.screenshot({ path: 'dist/verify/read-phone-light.png' });
});

// ---------- A slot's list, as WoW's flyout (T.3, D164) ----------

/** An item in the open slot's list, by its name. */
const flyoutSlot = (name) => `.flyout .slot[aria-label^="${name}"]`;

await check('slot list by touch: a tap opens it, a second tap equips (D164)', PHONE, '?dev&seed=1', async (page) => {
  await closePane(page);
  await page.click('#player');
  // A new game's bags hold no hat: the list says so.
  await page.tap('[data-slot="hat"]');
  report('slot list by touch: nothing fits, and it says so', ((await page.textContent('.flyout')) ?? '') === 'Nothing in your bags fits here.', (await page.textContent('.flyout')) ?? '');
  await page.tap('.who');
  report('slot list by touch: a tap elsewhere closes it', (await page.locator('.flyout').count()) === 0);

  await addEquippables(page);
  await page.click('#player');
  await page.tap('[data-slot="line"]');
  report('slot list by touch: a tap on a slot opens its list', await page.isVisible('.flyout'));
  const names = await page.locator('.flyout .slot').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
  report('slot list by touch: every line in the bags, and only lines', names.length > 0 && names.some((n) => n?.startsWith('Horsehair line')) && !names.some((n) => n?.startsWith('Willow rod')), names.join(', '));
  const box = await page.locator('.flyout').boundingBox();
  report('slot list by touch: it fits the phone', Boolean(box && box.x >= 0 && box.x + box.width <= 390), JSON.stringify(box));
  await page.screenshot({ path: 'dist/verify/slot-list-phone.png' });

  await page.tap(flyoutSlot('Horsehair line'));
  report('slot list by touch: the first tap shows the tooltip', ((await page.textContent('.tip')) ?? '').startsWith('Horsehair line'));
  const hint = await page.locator('.tip .tip-hint').allTextContents();
  report('slot list by touch: it says "Tap again to equip"', hint.join() === 'Tap again to equip', hint.join());
  report('slot list by touch: and equips nothing yet', (await slotLabel(page, 'line')) === 'Line: Empty', await slotLabel(page, 'line'));
  await page.tap(flyoutSlot('Horsehair line'));
  report('slot list by touch: the second tap equips', (await slotLabel(page, 'line')) === 'Horsehair line', await slotLabel(page, 'line'));
  report('slot list by touch: and closes the list', (await page.locator('.flyout').count()) === 0);
  report('slot list by touch: out of the bags', (await page.locator('#bagBody .slot[aria-label^="Horsehair line"]').count()) === 0);
});

await check('slot list with a mouse: a click opens it, a click equips (D164)', DESKTOP, '?dev&seed=1&wait=6000', async (page, tap) => {
  await addEquippables(page);
  await page.click('#player');
  await page.click('[data-slot="rod"]');
  report('slot list with a mouse: a click on a slot opens its list', await page.isVisible('.flyout'));
  await page.hover(flyoutSlot('Willow rod'));
  report('slot list with a mouse: hover shows the tooltip', ((await page.textContent('.tip')) ?? '').startsWith('Willow rod'));
  const hint = await page.locator('.tip .tip-hint').allTextContents();
  report('slot list with a mouse: it says "Click to equip"', hint.join() === 'Click to equip', hint.join());
  await page.screenshot({ path: 'dist/verify/slot-list.png' });
  await page.click(flyoutSlot('Willow rod'));
  report('slot list with a mouse: a click equips', (await slotLabel(page, 'rod')) === 'Willow rod', await slotLabel(page, 'rod'));
  report('slot list with a mouse: and the old rod is in the list next time', await (async () => {
    await page.click('[data-slot="rod"]');
    return (await page.locator(flyoutSlot('A stick with some string tied to it')).count()) === 1;
  })());
  await page.click('[data-slot="rod"]');
  report('slot list with a mouse: a second click on the slot closes it', (await page.locator('.flyout').count()) === 0);

  // Not with the line out, as anywhere else.
  await closePane(page);
  await tap();
  await page.waitForSelector('body[data-phase="waiting"]');
  await page.click('#player');
  await page.click('[data-slot="rod"]');
  await page.click(flyoutSlot('A stick with some string tied to it'));
  report('slot list with a mouse: not while the line is out', (await slotLabel(page, 'rod')) === 'Willow rod', await slotLabel(page, 'rod'));
  report('slot list with a mouse: and says so', ((await page.textContent('#errors')) ?? '').includes("can't change equipment"));
});

// ---------- Events (7.1-7.3, D84) ----------

await check('events: the frog, from the event meter', PHONE, '?dev&seed=1&wait=600', async (page, tap) => {
  await openBench(page);
  await page.selectOption('#dev-class', 'rogue-fisher');
  // The rocky shore draws only from the Lake's list, the frog: the reedy shore has its own escaped prisoner (8.18),
  // and the reedy shore, the swamp and still water the junk collector (8.12).
  await page.selectOption('#dev-location', 'lake');
  await page.selectOption('#dev-spot', 'rocky-shore');
  await page.waitForTimeout(300);
  await page.click('text=Fill the meter');
  await closePane(page);
  await tap();
  await page.waitForSelector('body[data-phase="bite"]', { timeout: 3000 });
  await tap();
  await page.waitForSelector('#event[open]', { timeout: 2000 });
  report('events: a full meter brings the frog after the cast', (await page.textContent('#eventTitle')) === 'A toad in the shallows');
  const choices = await page.locator('#eventChoices button').allTextContents();
  report('events: a rogue may try to catch it', choices.join('|') === 'Look back at it|Leave it be|Grab the toad', choices.join('|'));
  const box = await page.locator('#event').boundingBox();
  report('events: the dialog fits a phone', Boolean(box && box.x >= 0 && box.x + box.width <= 390), JSON.stringify(box));
  await page.screenshot({ path: 'dist/verify/event-frog.png' });
  await page.waitForTimeout(450);
  await page.click('#eventChoices button >> nth=2');
  report('events: a choice leads to the next slide', ((await page.textContent('#eventText')) ?? '').startsWith('You lunge. Your hand'));
  await page.waitForTimeout(450);
  await page.click('text=Well, shit.');
  report('events: the last choice closes it', !(await page.isVisible('#event')));
  await openBench(page);
  report('events: Luck went down by 1, unseen', (await page.inputValue('#dev-luck')) === '-1' && !(await logText(page)).includes('Luck'));
  report('events: the frog is seen once', /frog ×1/.test((await page.textContent('#devBench')) ?? ''));
});

await check('events: a fighter only sees two choices, and a quick tap picks nothing', DESKTOP, '?dev&seed=1', async (page) => {
  await openBench(page);
  await page.selectOption('#dev-class', 'fish-fighter');
  await page.selectOption('#dev-event', 'frog');
  await page.click('#devBench button:text-is("Start")');
  await page.waitForSelector('#event[open]', { timeout: 2000 });
  report('events: no rogue choice for a fighter', (await page.locator('#eventChoices button').count()) === 2);
  // Straight after it opens, a click is taken as the end of whatever opened it.
  if (!skipOnLaptop('events: a click as it opens picks nothing')) {
    await page.click('#eventChoices button >> nth=0', { delay: 0 });
    report('events: a click as it opens picks nothing', ((await page.textContent('#eventText')) ?? '').startsWith('A fat toad floats'));
  }
  await page.waitForTimeout(450);
  await page.click('#eventChoices button >> nth=0');
  await page.waitForTimeout(450);
  await page.click('text=Thank you, toad');
  report('events: Thank you, toad closes it', !(await page.isVisible('#event')));
});

await check("events: the slides and the choice in the log, Baldur's Gate style (13.2)", DESKTOP, '?dev&seed=1', async (page) => {
  await openBench(page);
  await page.selectOption('#dev-class', 'fish-fighter');
  await page.selectOption('#dev-event', 'frog');
  await page.click('#devBench button:text-is("Start")');
  await page.waitForSelector('#event[open]', { timeout: 2000 });
  await page.waitForTimeout(450);
  await page.click('#eventChoices button:has-text("Look back at it")');
  await page.waitForFunction(() => (document.querySelector('#eventText')?.textContent ?? '').includes('slow calm'), null, { timeout: 2000 });
  /** The log's event lines, in order, from the frog's title (the welcome is in the log before it). */
  const lines = async () => {
    const all = await page.locator('#log .line.event').allTextContents();
    return all.slice(all.indexOf('A toad in the shallows'));
  };
  const seen = await lines();
  report(
    'event log: the title, the slide, the choice, the next slide, in order',
    seen.length === 4 && seen[0] === 'A toad in the shallows' && seen[1].startsWith('A fat toad floats') && seen[2] === '> Look back at it' && seen[3].startsWith('You hold its gaze'),
    JSON.stringify(seen),
  );
  const colours = await page.evaluate(() => {
    const event = document.querySelector('#log .line.event');
    const plain = document.createElement('p');
    plain.className = 'line';
    document.querySelector('#log')?.append(plain);
    const out = [event && getComputedStyle(event).color, getComputedStyle(plain).color];
    plain.remove();
    return out;
  });
  report('event log: in a colour of its own', Boolean(colours[0]) && colours[0] !== colours[1], JSON.stringify(colours));
  await page.waitForTimeout(450);
  await page.click('#eventChoices button:has-text("Thank you, toad")');
  await page.waitForFunction(() => !document.querySelector('#event[open]'), null, { timeout: 2000 });
  const after = await lines();
  report('event log: the last choice too, nothing written twice', after.length === 5 && after[4] === '> Thank you, toad', JSON.stringify(after));
  // Both themes, the pop-up closed so the log shows.
  await page.screenshot({ path: 'dist/verify/event-log.png' });
  await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
  await page.waitForTimeout(200);
  await page.screenshot({ path: 'dist/verify/event-log-light.png' });
});

await check('events: the junk collector, her face, her junk and a tale (8.12, 13.22)', PHONE, '?dev&seed=1', async (page) => {
  await openBench(page);
  // Junk in the bags, or she only asks for some (13.22).
  await page.selectOption('#devBench select:has(option[value="bent-fork"])', 'bent-fork');
  await page.click('#devBench >> text=Add to bags');
  await page.selectOption('#dev-event', 'junk-collector');
  await page.click('#devBench button:text-is("Start")');
  await page.waitForSelector('#event[open]', { timeout: 2000 });
  const who = await page.evaluate(() => ({ text: document.querySelector('#eventWho')?.textContent ?? '', width: document.querySelector('#eventArt canvas')?.getAttribute('width') }));
  report("events: the junk collector's face and name", / the Ragpicker°?$/.test(who.text) && who.width === '64', JSON.stringify(who));
  report("events: her first words are the owner's", ((await page.textContent('#eventText')) ?? '').includes('Only a fool would fish in these waters!'));
  await page.screenshot({ path: 'dist/verify/event-junk-collector.png' });
  await page.waitForTimeout(450);
  await page.click('text=Hand over your junk');
  await page.waitForFunction(() => (document.querySelector('#eventText')?.textContent ?? '').includes('settles on a stone'), null, { timeout: 2000 }).catch(() => {});
  // A tale at random (13.22): one of her ten, in quotes.
  const tale = (await page.textContent('#eventText')) ?? '';
  report('events: a trade, then one of her tales about the lake', tale.includes('settles on a stone') && (tale.match(/"/g) ?? []).length === 2, tale);
  await page.waitForTimeout(450);
  await page.click('text=Thank her');
  report('events: Thank her closes it', !(await page.isVisible('#event')));
});

await check('minigames: helping the fish switches to fish-swim, and a fish left to sink loses (14.1)', PHONE, '?dev&seed=1', async (page, tap) => {
  await openBench(page);
  await page.selectOption('#dev-event', 'fish-cant-swim');
  await page.click('#devBench button:text-is("Start")');
  await page.waitForSelector('#event[open]', { timeout: 2000 });
  await page.waitForTimeout(450);
  await page.click('#eventChoices button:has-text("Help the fish")');
  await page.waitForSelector('body[data-minigame="waiting"]', { timeout: 2000 });
  if (await page.isVisible('#pane')) await page.click('#paneClose');
  report('minigames: the event gives way to the game, waiting for a tap', !(await page.isVisible('#event')) && (await page.getAttribute('body', 'data-place')) === 'minigame' && (await page.isVisible('#minigameHint')));
  // Nothing else while it is played, as nothing is beside an event's dialog (D210): the bench's pane closed by
  // itself, the map's button and the bar's keys do nothing.
  const paneShut = !(await page.isVisible('#pane'));
  await page.evaluate(() => document.getElementById('map')?.click());
  await page.keyboard.press('1');
  await page.waitForTimeout(200);
  report(
    'minigames: nothing else while it is played: no pane, no map, no ability (D210)',
    paneShut && !(await page.isVisible('#pane')) && (await page.getAttribute('body', 'data-place')) === 'minigame',
  );
  await page.screenshot({ path: 'dist/verify/minigame-waiting.png' });
  // One tap starts it; then the fish sinks to the bottom.
  await tap();
  await page.waitForSelector('body[data-minigame="playing"]', { timeout: 2000 });
  report('minigames: a tap starts it, and the hint goes', !(await page.isVisible('#minigameHint')));
  // Kept up a while, so the first reeds come into sight.
  for (let i = 0; i < 6; i++) {
    await page.waitForTimeout(220);
    await tap();
  }
  await page.screenshot({ path: 'dist/verify/minigame-playing.png' });
  await page.waitForSelector('body[data-minigame="lost"]', { timeout: 5000 });
  await page.waitForSelector('#event[open]', { timeout: 3000 });
  report('minigames: lost, the event goes on to its slide for a loss', ((await page.textContent('#eventText')) ?? '').includes('sinks, sulking'));
  report('minigames: and the scene is the water again', (await page.getAttribute('body', 'data-place')) === 'water');
});

await check('minigames: the water devil, fish-bombs over the spot: a fish thrown back, hearts lost, and lost (14.3)', PHONE, '?dev&seed=1', async (page, tap) => {
  await openBench(page);
  await page.selectOption('#dev-event', 'water-devil');
  await page.click('#devBench button:text-is("Start")');
  await page.waitForSelector('#event[open]', { timeout: 2000 });
  await page.waitForTimeout(450);
  await page.click('#eventChoices button:has-text("Stand your ground")');
  await page.waitForSelector('body[data-minigame="waiting"]', { timeout: 2000 });
  if (await page.isVisible('#pane')) await page.click('#paneClose');
  const painting = await page.getAttribute('#scene', 'data-painting');
  report(
    'fish-bombs: the event gives way to the game over the spot, its painting still showing, waiting for a tap',
    !(await page.isVisible('#event')) && (await page.getAttribute('body', 'data-place')) === 'minigame' && (await page.isVisible('#minigameHint')) && Boolean(painting),
    `painting ${painting}`,
  );
  report('fish-bombs: three hearts each', (await page.getAttribute('body', 'data-hearts')) === '3-3');
  await tap();
  await page.waitForSelector('body[data-minigame="playing"]', { timeout: 2000 });
  report('fish-bombs: a tap starts it, and the hint goes', !(await page.isVisible('#minigameHint')));
  // A tapper in the page, in step with its frames: the first fish to come low enough is tapped where it is.
  await page.evaluate(() => {
    const canvas = /** @type {HTMLCanvasElement} */ (document.getElementById('scene'));
    const watch = () => {
      if (Number(document.body.dataset.bombTosses ?? 0) > 0 || document.body.dataset.minigame !== 'playing') return;
      const list = JSON.parse(document.body.dataset.bombFish ?? '[]');
      const low = list.find((/** @type {{ x: number, y: number, y0: number, red: number }} */ f) => f.y0 > 205 && !f.red);
      if (low) canvas.dispatchEvent(new PointerEvent('pointerdown', { clientX: low.x, clientY: low.y, button: 0, bubbles: true, pointerType: 'touch' }));
      requestAnimationFrame(watch);
    };
    requestAnimationFrame(watch);
  });
  await page.waitForFunction(() => Number(document.body.dataset.bombTosses ?? 0) > 0, null, { timeout: 15000 });
  const words = await page.evaluate(() => [...document.querySelectorAll('.floater')].map((f) => f.textContent));
  report('fish-bombs: a tap on a fish low enough throws it back, the d20 needed floating up', words.some((w) => /^\d+\+/.test(w ?? '')), JSON.stringify(words));
  await page.waitForTimeout(350);
  await page.screenshot({ path: 'dist/verify/fish-bombs-toss.png' });
  const said = await page.waitForFunction(() => [...document.querySelectorAll('.floater')].map((f) => f.textContent ?? '').find((w) => /^\d+ (Hit!|Missed)/.test(w)), null, { timeout: 3000 }).then((h) => h.jsonValue()).catch(() => null);
  report('fish-bombs: then the number, and Hit! or Missed', Boolean(said), String(said));
  // Left alone, the fish land: a heart at a time, the scene shaking, and in the end the game is lost.
  await page.waitForFunction(() => /-2$/.test(document.body.dataset.hearts ?? ''), null, { timeout: 15000 });
  report('fish-bombs: a fish landing costs one of the player\'s hearts', /^[23]-2$/.test((await page.getAttribute('body', 'data-hearts')) ?? ''));
  await page.screenshot({ path: 'dist/verify/fish-bombs-heart.png' });
  await page.waitForSelector('body[data-minigame="lost"]', { timeout: 30000 });
  await page.waitForSelector('#event[open]', { timeout: 3000 });
  report('fish-bombs: lost, the event goes on to its slide for a loss', ((await page.textContent('#eventText')) ?? '').includes('helps himself'));
  report('fish-bombs: and the scene is the water again, unshaken', (await page.getAttribute('body', 'data-place')) === 'water' && !(await page.getAttribute('body', 'data-hearts')));
  await page.waitForTimeout(450);
  await page.click('#eventChoices button:has-text("Curse him")');
  report('fish-bombs: Curse him closes it', !(await page.isVisible('#event')));
});

/** The racing league's way in (14.5), from the ?dev bench: the begging roach let go, then the first race's event
 * open at the reedy shore, where a new game starts. */
const openLeagueRace = async (page) => {
  await openBench(page);
  await page.selectOption('#dev-event', 'league-roach');
  await page.click('#devBench button:text-is("Start")');
  await page.waitForSelector('#event[open]', { timeout: 2000 });
  await page.waitForTimeout(450);
  await page.click('#eventChoices button:has-text("Let it go")');
  await page.waitForTimeout(450);
  await page.click('#eventChoices button:has-text("Good luck, little racer")');
  await page.waitForSelector('#event', { state: 'hidden', timeout: 2000 });
  // The bench stays open behind an event it started.
  if (!(await page.isVisible('#dev-event'))) await openBench(page);
  await page.selectOption('#dev-event', 'league-race-1');
  await page.click('#devBench button:text-is("Start")');
  await page.waitForSelector('#event[open]', { timeout: 2000 });
  await page.waitForTimeout(450);
};

await check('minigames: the league\'s first race, fish-race in a view of its own: a countdown, a held press, and lost (14.4, 14.5)', PHONE, '?dev&seed=1', async (page, tap) => {
  await openLeagueRace(page);
  await page.click('#eventChoices button:has-text("Race")');
  await page.waitForSelector('body[data-minigame="waiting"]', { timeout: 5000 });
  if (await page.isVisible('#pane')) await page.click('#paneClose');
  report(
    'fish-race: the event gives way to the race, waiting for a press, the hint showing',
    !(await page.isVisible('#event')) && (await page.getAttribute('body', 'data-place')) === 'minigame' && (await page.isVisible('#minigameHint')),
  );
  await tap();
  await page.waitForSelector('body[data-minigame="countdown"]', { timeout: 2000 });
  const count = await page.waitForFunction(() => [...document.querySelectorAll('.floater.big')].map((f) => f.textContent).find((w) => /^[123]$/.test(w ?? '')), null, { timeout: 2000 }).then((h) => h.jsonValue()).catch(() => null);
  report('fish-race: the first press starts the countdown, big, and the hint goes', Boolean(count) && !(await page.isVisible('#minigameHint')), String(count));
  await page.screenshot({ path: 'dist/verify/fish-race-countdown.png' });
  await page.waitForSelector('body[data-minigame="playing"]', { timeout: 6000 });
  // Held down: the fish swims on, the press shown as held.
  const box = await page.locator('#scene').boundingBox();
  if (!box) throw new Error('no scene');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 3);
  await page.mouse.down();
  await page.waitForTimeout(2000);
  const held = JSON.parse((await page.getAttribute('body', 'data-race')) ?? '{}');
  report('fish-race: held, the fish swims fast along the course', held.held === true && held.me > 0, JSON.stringify(held));
  await page.screenshot({ path: 'dist/verify/fish-race-held.png' });
  await page.mouse.up();
  await page.waitForTimeout(200);
  report('fish-race: let go, the press is released', JSON.parse((await page.getAttribute('body', 'data-race')) ?? '{}').held === false);
  // Left alone the fish drifts, and the rival gets there first.
  await page.waitForSelector('body[data-minigame="lost"]', { timeout: 120000 });
  await page.waitForSelector('#event[open]', { timeout: 3000 });
  report('fish-race: lost, the event goes on to its slide for a loss, offering the same course again', ((await page.textContent('#eventText')) ?? '').includes('Same course again') && (await page.isVisible('#eventChoices button:has-text("Again!")')));
  report('fish-race: and the scene is the water again', (await page.getAttribute('body', 'data-place')) === 'water' && !(await page.getAttribute('body', 'data-race')));
  await page.waitForTimeout(450);
  await page.click('#eventChoices button:has-text("I give up")');
  await page.waitForTimeout(450);
  report('fish-race: given up, the rival hands over the race-starter (14.5)', ((await page.textContent('#eventText')) ?? '').includes('humiliated again'));
  await page.click('#eventChoices button:has-text("Take it")');
  report('fish-race: Take it closes it', !(await page.isVisible('#event')));
});

await check('the league: the race-starter, tossed in at the reedy shore, calls the race back (14.5)', DESKTOP, '?dev&seed=1', async (page) => {
  await openLeagueRace(page);
  await page.click('#eventChoices button:has-text("Not now")');
  await page.waitForTimeout(450);
  await page.click('#eventChoices button:has-text("Take it")');
  await page.waitForSelector('#event', { state: 'hidden', timeout: 2000 });
  if (await page.isVisible('#pane')) await page.click('#paneClose');
  await page.click('#bag');
  await page.click('#tab-stuff');
  await page.waitForSelector(bagSlot('Race Starter Item PH'), { timeout: 2000 });
  report('the league: the race-starter is in the bags', true);
  await page.click(bagSlot('Race Starter Item PH'), { button: 'right' });
  await page.waitForSelector('#event[open]', { timeout: 2000 });
  report('the league: tossed in, the race is back', ((await page.textContent('#event')) ?? '').includes('Race'));
  report('the league: and the race-starter is used up', (await page.locator(bagSlot('Race Starter Item PH')).count()) === 0);
});

// The scene's modules, taken one by one in the page (the code review's batch B):
// what a painting or a view paints is freed when it goes, every frame of it;
// swimming fish sit on whole pixels, and change their look when told to.
// On the art sheet, folded, where nothing else is painting: the game would make textures of its own meanwhile.
await check('scene: paintings and views free every frame; fish on whole pixels (B1, B2, B4)', DESKTOP, null, async (page) => {
  await page.goto(BASE + 'art.html');
  await page.waitForSelector('body[data-ready="true"]', { timeout: 20000 });
  const out = await page.evaluate(async () => {
    const { Container, Texture } = await import('pixi.js');
    const { paintPond } = await import('/src/scene/pond.js');
    const { paintReedy, paintOpen } = await import('/src/scene/reedy.js');
    const { paintSwamp } = await import('/src/scene/swamp.js');
    const { paintSewers } = await import('/src/scene/sewers.js');
    const { paintRiver } = await import('/src/scene/river.js');
    const { createViews } = await import('/src/scene/views.js');
    const { createShoal, swimSprite } = await import('/src/scene/swim.js');
    const { content } = await import('/src/generated/content.js');
    let seed = 7;
    const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
    /** Every texture made from here on. */
    const made = [];
    const from = Texture.from;
    Texture.from = function (...args) {
      const t = from.apply(this, args);
      made.push(t);
      return t;
    };
    const left = (start, end = made.length) => made.slice(start, end).filter((t) => !t.destroyed).length;
    const result = { paintings: {}, views: {}, offGrid: [], look: '' };
    try {
      for (const [name, paint, season] of [['pond', paintPond, 'autumn'], ['reedy', paintReedy, 'winter'], ['open', paintOpen, 'summer'], ['swamp', paintSwamp, 'autumn'], ['sewers', paintSewers, 'all'], ['river', paintRiver, 'summer']]) {
        const start = made.length;
        const p = paint(rand, season);
        // In the rain, so rings of several sizes are made.
        for (let now = 0; now < 3000; now += 50) p.update(now, 2, 0, true, 1, { across: 1, along: 0.5 });
        p.destroy();
        result.paintings[name] = `${left(start)} of ${made.length - start} left`;
      }
      const views = createViews(new Container(), rand);
      views.setSize(320, 32);
      for (const [name, view] of [
        ['title', { kind: 'title', fish: [] }],
        ['look', { kind: 'look', fish: [], plants: ['hornwort', 'marimo'] }],
        ['swamp', { kind: 'look', fish: [], plants: ['hornwort'], under: 'swamp' }],
        ['dive', { kind: 'dive', fish: [] }],
        ['jump', { kind: 'jump', fish: [] }],
      ]) {
        const start = made.length;
        views.set(view);
        // The title's name waits for its font.
        await new Promise((r) => setTimeout(r, name === 'title' ? 800 : 50));
        const end = made.length;
        views.setSize(300, 22);
        views.set(null);
        result.views[name] = `${left(start, end)} of ${end - start} left`;
      }
      // B1: every species and look, its corner on a whole pixel; B4: a fish crossing the far line changes its look.
      const shoal = createShoal(new Container(), rand);
      const list = Object.keys(content.fish).flatMap((species) => ['own', 'shadow', 'small'].map((look) => ({ key: `${species}-${look}`, species, look })));
      shoal.set(list, { x0: 0, y0: 0, x1: 256, y1: 256 });
      for (let now = 1000; now < 1600; now += 37) shoal.update(now);
      for (const s of shoal.layer.children) {
        const x = s.x - s.anchor.x * s.texture.width;
        const y = s.y - s.anchor.y * s.texture.height;
        if (x % 1 || y % 1) result.offGrid.push(`${x},${y}`);
      }
      const species = Object.keys(content.fish)[0];
      shoal.set([{ key: 'one', species, look: 'shadow' }], { x0: 0, y0: 0, x1: 256, y1: 256 });
      shoal.update(2000);
      shoal.set([{ key: 'one', species, look: 'small' }], { x0: 0, y0: 0, x1: 256, y1: 256 });
      shoal.update(2050);
      result.look = swimSprite(species).small.includes(shoal.layer.children[0].texture) ? 'small' : 'unchanged';
    } finally {
      Texture.from = from;
    }
    return result;
  });
  for (const [name, said] of Object.entries(out.paintings)) report(`scene: the ${name} painting frees its frames`, said.startsWith('0 of'), said);
  for (const [name, said] of Object.entries(out.views)) report(`scene: the ${name} view frees its frames`, said.startsWith('0 of'), said);
  report('scene: swimming fish on whole pixels', out.offGrid.length === 0, out.offGrid.slice(0, 5).join(' '));
  report('scene: a kept fish takes its new look', out.look === 'small', out.look);
});

// The art sheet (art.html, docs/art.md) is its own page, not the game, so it
// skips check()'s title screen. Its screenshot is the one Claude looks at
// after changing art: dist/verify/art.png.
if (!ONLY || 'art sheet'.includes(ONLY)) {
  const context = await browser.newContext(DESKTOP);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  try {
    // Folded at first: no section open, nothing built until one is.
    await page.goto(BASE + 'art.html');
    await page.waitForSelector('body[data-ready="true"]', { timeout: 20000 });
    const folded = await page.evaluate(() => ({
      sections: document.querySelectorAll('details').length,
      open: document.querySelectorAll('details[open]').length,
      canvases: document.querySelectorAll('canvas').length,
    }));
    report('art sheet: folded into sections, none built yet', folded.sections > 5 && folded.open === 0 && folded.canvases === 0, JSON.stringify(folded));
    await page.click(`summary:has-text("The desk's dice")`);
    await page.waitForSelector('details[data-section="the-desk-s-dice"] canvas', { timeout: 20000 });
    report('art sheet: a section builds when opened', true);
    // Opened again next time, and only that one.
    await page.reload();
    await page.waitForSelector('body[data-ready="true"]', { timeout: 20000 });
    const again = await page.evaluate(() => [...document.querySelectorAll('details[open]')].map((d) => /** @type {HTMLElement} */ (d).dataset.section));
    report('art sheet: remembers what was open', again.length === 1 && again[0] === 'the-desk-s-dice', again.join(', '));
    // Everything open, as the screenshot and the checks below need it.
    await page.goto(BASE + 'art.html#open=all');
    await page.waitForSelector('body[data-ready="true"]', { timeout: ART_SHEET_TIMEOUT });
    const counts = await page.evaluate(() => ({
      scenes: document.querySelectorAll('figure:not(.sprite) > canvas').length,
      sprites: document.querySelectorAll('figure.sprite').length,
    }));
    report('art sheet: scenes and sprites drawn', counts.scenes > 0 && counts.sprites > 0, `${counts.scenes} scenes, ${counts.sprites} sprites`);
    // A natural 20 on both dice (D202): gold on the player's, red on the fish's.
    const inks = await page.evaluate(() => {
      const canvas = /** @type {HTMLCanvasElement} */ (document.querySelector('figure.dice canvas'));
      const data = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d')).getImageData(0, 0, canvas.width, canvas.height).data;
      let gold = 0, red = 0;
      for (let i = 0; i < data.length; i += 4) {
        if (data[i] === 0xff && data[i + 1] === 0xd3 && data[i + 2] === 0x6b) gold++;
        if (data[i] === 0xc4 && data[i + 1] === 0x24 && data[i + 2] === 0x1b) red++;
      }
      return { gold, red };
    });
    report("art sheet: a natural 20 is gold on the player's die and red on the fish's", inks.gold > 0 && inks.red > 0, JSON.stringify(inks));
    await page.locator('figure.dice').first().screenshot({ path: 'dist/verify/dice-natural-20.png' });
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'dist/verify/art.png', fullPage: true });
    // Save as PNG gives the owner the scene at its real size, to draw over: the open water's (D282: the
    // painted spots are no longer on the sheet).
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.click('details[data-section="the-open-water-the-default-scene"] button.save'),
    ]);
    await download.saveAs('dist/verify/art-scene.png');
    const png = decodePng(await readFile('dist/verify/art-scene.png'));
    // Painted, not blank: the top left pixel is opaque.
    const opaque = png.rgba[3] === 255;
    report(
      // The open water is drawn with the strips either side (D93): 320 wide, 256 high.
      'art sheet: Save as PNG gives the scene at its real size, 320×256',
      png.width === 320 && png.height === 256 && opaque,
      `${download.suggestedFilename()}, ${png.width}×${png.height}`,
    );
  } catch (e) {
    report('art sheet', false, e.message.split('\n')[0]);
  }
  report('art sheet: no page errors', errors.length === 0, errors.join(' | '));
  await context.close();
}

// The stew's pot testbed (8.37, D258): by hand and a new game's suppers, each a picture.
await check("art sheet: the stew's pot testbed (8.37)", DESKTOP, null, async (page) => {
  await page.goto(BASE + 'art.html');
  await page.waitForSelector('body[data-ready="true"]', { timeout: 20000 });
  await page.click('summary:has-text("The stew’s pot")');
  const section = 'details[data-section="the-stew-s-pot"]';
  await page.waitForSelector(`${section} canvas`, { timeout: 20000 });
  const counts = await page.evaluate((sel) => ({ canvases: document.querySelectorAll(`${sel} canvas`).length, sliders: document.querySelectorAll(`${sel} input[type="range"]`).length, boxes: document.querySelectorAll(`${sel} input[type="checkbox"]`).length }), section);
  report("art sheet: the stew's pot by hand and at six suppers", counts.canvases === 9 && counts.sliders === 2 && counts.boxes > 40, JSON.stringify(counts));
  await page.locator(section).screenshot({ path: 'dist/verify/art-stew-pot.png' });
});

// The water devil's testbed (14.3): its scene starts on its button, and plays.
await check('art sheet: the water devil testbed plays (14.3)', DESKTOP, null, async (page) => {
  await page.goto(BASE + 'art.html');
  await page.waitForSelector('body[data-ready="true"]', { timeout: 20000 });
  await page.click('summary:has-text("The water devil")');
  const section = 'details[data-section="the-water-devil-fish-bombs"]';
  await page.click(`${section} button:has-text("Start the testbed")`);
  await page.waitForSelector(`${section} canvas`, { timeout: 20000 });
  const status = () => page.textContent(`${section} figcaption`);
  report('art sheet: the testbed waits for a tap', ((await status()) ?? '').includes('Tap to start'), (await status()) ?? '');
  await page.click(`${section} canvas`);
  // Played on: the clock past a second, waited for rather than slept on, so a run that never moves fails.
  const played = await page
    .waitForFunction((sel) => Number(/([\d.]+) s played/.exec(document.querySelector(sel)?.textContent ?? '')?.[1] ?? 0) >= 1, `${section} figcaption`, { timeout: 10000 })
    .then(() => true, () => false);
  report('art sheet: a tap starts it, and it plays', played, (await status()) ?? '');
  report('art sheet: its sliders are there', (await page.locator(`${section} input[type="range"]`).count()) > 10);
  await page.locator(section).screenshot({ path: 'dist/verify/art-fish-bombs.png' });
});

// The fish race's testbed (14.4): it starts on its button, a press starts the countdown, held it races.
await check('art sheet: the fish race testbed plays (14.4)', DESKTOP, null, async (page) => {
  await page.goto(BASE + 'art.html');
  await page.waitForSelector('body[data-ready="true"]', { timeout: 20000 });
  await page.click('summary:has-text("The fish race")');
  const section = 'details[data-section="the-fish-race-fish-race"]';
  await page.click(`${section} button:has-text("Start the testbed")`);
  await page.waitForSelector(`${section} canvas`, { timeout: 20000 });
  const status = () => page.textContent(`${section} figcaption`);
  report('art sheet: the race testbed waits for a press', ((await status()) ?? '').includes('Press to start'), (await status()) ?? '');
  await page.locator(`${section} canvas`).scrollIntoViewIfNeeded();
  const box = await page.locator(`${section} canvas`).boundingBox();
  if (!box) throw new Error('no canvas');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.up();
  await page.mouse.down();
  // Raced on, held down: the clock past a second after the countdown, waited for rather than slept on.
  const raced = await page
    .waitForFunction((sel) => Number(/^([\d.]+) s, /.exec(document.querySelector(sel)?.textContent ?? '')?.[1] ?? 0) >= 1, `${section} figcaption`, { timeout: 20000 })
    .then(() => true, () => false);
  await page.mouse.up();
  report('art sheet: a press starts the countdown, then it races', raced, (await status()) ?? '');
  report('art sheet: the race\'s menus and sliders are there', (await page.locator(`${section} select`).count()) >= 10 && (await page.locator(`${section} input[type="range"]`).count()) > 20);
  await page.locator(section).screenshot({ path: 'dist/verify/art-fish-race.png' });
});

// The colour sheet (D282): every palette, the icons' own colours among them, on a page of its own.
await check('colour sheet: every palette, the icon colours among them', DESKTOP, null, async (page) => {
  await page.goto(BASE + 'color-sheet.html');
  await page.waitForSelector('body[data-ready="true"]', { timeout: 20000 });
  const counts = await page.evaluate(() => ({
    palettes: document.querySelectorAll('section.palette').length,
    swatches: document.querySelectorAll('.swatch').length,
    junk: [...document.querySelectorAll('section.palette h3')].some((h) => h.textContent?.includes('item/bent-fork')),
  }));
  report('colour sheet: every palette, the icon colours among them', counts.palettes > 30 && counts.swatches > 200 && counts.junk, JSON.stringify(counts));
});

// The owner reads the art sheet on a phone too, away from the computer.
if (!ONLY || 'art sheet on a phone'.includes(ONLY)) {
  const context = await browser.newContext(PHONE);
  const page = await context.newPage();
  try {
    await page.goto(BASE + 'art.html#open=all');
    await page.waitForSelector('body[data-ready="true"]', { timeout: ART_SHEET_TIMEOUT });
    const m = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, width: innerWidth }));
    report('art sheet on a phone: no sideways scrolling', m.scroll <= m.width, `${m.scroll} of ${m.width}`);
    await page.screenshot({ path: 'dist/verify/art-phone.png' });
  } catch (e) {
    report('art sheet on a phone', false, e.message.split('\n')[0]);
  }
  await context.close();
}

await browser.close();
stopServer();
if (slow) console.log(`\n${slow} racy check(s) slow or skipped in laptop mode: rerun on the main PC to see them`);
console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
process.exit(failures ? 1 : 0);

/**
 * Stop the server and what it started. On Windows `server.kill()` stops only
 * the shell, and the server under it lived on: dozens piled up on the port and
 * later runs failed with connection refused (13.23's run, 2026-12-02).
 */
function stopServer() {
  if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(server.pid), '/T', '/F'], { stdio: 'ignore' });
  else server.kill();
}

async function waitForServer() {
  for (let i = 0; i < 50; i++) {
    try {
      if ((await fetch(BASE)).ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`No server on ${BASE}`);
}
