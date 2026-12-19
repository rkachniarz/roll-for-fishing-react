// Screenshots of the 3D models, the fishing animations and the summer weather, at set moments
// of a cast (headless Chromium, the owner's phone: 427 CSS px at devicePixelRatio 2.625, and a
// desktop), into ./shots/: <device>-summer-*.png. Not a check: check.mjs is.
//
//   node prototypes/3d-still-water/shots.mjs     (from the repo root; serves it on :8422, PROTO_PORT to change)
//   ONLY=phone node ...                           (one device)

import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const SHOTS = fileURLToPath(new URL('./shots/', import.meta.url));
const PORT = Number(process.env.PROTO_PORT ?? 8422);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.css': 'text/css' };

const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^[/\\]+/, '');
  let file = join(ROOT, path);
  if (file.endsWith('\\') || file.endsWith('/')) file = join(file, 'index.html');
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
await new Promise((ok) => server.listen(PORT, ok));
await mkdir(SHOTS, { recursive: true });

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const DEVICES = {
  phone: { viewport: { width: 427, height: 900 }, deviceScaleFactor: 2.625, hasTouch: true, isMobile: true },
  desktop: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 },
};
const errors = [];

async function open(device, query) {
  const context = await browser.newContext(DEVICES[device]);
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(`${device} ${query}: ${e}`));
  page.on('console', (m) => m.type() === 'error' && errors.push(`${device} ${query}: ${m.text()}`));
  await page.goto(`http://localhost:${PORT}/prototypes/3d-still-water/?${query}`);
  await page.waitForSelector('body[data-ready]', { timeout: 30000, state: 'attached' });
  // The first-time card of the aiming (aim.js), if any, out of the way.
  await page.evaluate(() => document.querySelectorAll('.card, #card, [data-card]').forEach((e) => (e.style.display = 'none')));
  await page.waitForTimeout(1500);
  return { context, page };
}

const until = async (page, fn, ms = 15000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if (await page.evaluate(fn)) return true;
    await page.waitForTimeout(25);
  }
  return false;
};

/** One whole cast in the close-up, shot at its moments. */
async function castShots(device, query, tag) {
  const { context, page } = await open(device, query);
  const taken = new Set();
  /** A moment's shot, once each: a screenshot takes long enough to slow a strike. */
  const shot = async (name) => {
    if (taken.has(name)) return;
    taken.add(name);
    await page.screenshot({ path: join(SHOTS, `${device}-${tag}-${name}.png`) });
  };
  await shot('idle');
  for (let i = 0; i < 12 && !taken.has('caught-lift'); i++) {
    const at = await page.evaluate(([x, y]) => window.proto.engineClient(x, y), [120 + (i % 6) * 9, 150 + (i % 3) * 8]);
    await page.mouse.click(at.x, at.y);
    if (!(await until(page, () => window.proto.cast.phase === 'waiting', 3000))) continue;
    const fishLine = await page.evaluate(() => window.proto.cast.line?.kind === 'fish');
    await page.waitForTimeout(900);
    await shot('waiting');
    if (fishLine) {
      await until(page, () => performance.now() >= window.proto.cast.biteAt - 450);
      await shot('nibble');
    }
    if (!(await until(page, () => window.proto.cast.phase === 'bite'))) continue;
    if (fishLine) {
      await page.waitForTimeout(100);
      await shot('bite');
    }
    const b = await page.evaluate(() => window.proto.bobberClient());
    if (b) await page.mouse.click(b.x, b.y);
    await page.waitForTimeout(60);
    if ((await page.evaluate(() => window.proto.cast.phase)) === 'fight') {
      if (!taken.has('fight-run') && (await page.evaluate(() => window.proto.cast.fightAt - performance.now())) > 900) {
        await page.waitForTimeout(200);
        await shot('fight-run');
      }
      await until(page, () => performance.now() >= window.proto.cast.fightAt + 120);
      await shot('fight-manoeuvre');
      const bb = await page.evaluate(() => window.proto.bobberClient());
      if (bb) await page.mouse.click(bb.x, bb.y);
    }
    await page.waitForTimeout(40);
    const result = await page.evaluate(() => window.proto.cast.outcome?.result);
    console.log(device, tag, 'cast', i, result, await page.evaluate(() => window.proto.log.slice(-2).join(' | ')));
    if (result === 'caught') {
      await page.waitForTimeout(60);
      await shot('caught-thrash');
      await shot('caught-lift');
    } else if (result === 'escaped') {
      await page.waitForTimeout(250);
      await shot('escaped');
    }
    await until(page, () => window.proto.cast.phase === 'idle', 6000);
  }
  await context.close();
}

/** The weather, idle, in each view. */
async function viewShots(device, query, tag) {
  const { context, page } = await open(device, query);
  for (const rod of ['click-scatter', 'tap-release', 'drag-throw']) {
    await page.evaluate((r) => window.proto.setRod(r), rod);
    await page.waitForTimeout(1500);
    await page.screenshot({ path: join(SHOTS, `${device}-${tag}-${rod}.png`) });
  }
  const stats = await page.evaluate(() => JSON.stringify(window.protoStats));
  console.log(device, tag, 'frame', stats);
  const level = await page.evaluate(() => JSON.stringify(window.proto.state.weather));
  console.log(device, tag, level);
  await context.close();
}

for (const device of Object.keys(DEVICES)) {
  if (process.env.ONLY && process.env.ONLY !== device) continue;
  await castShots(device, 'seed=7&wait=2600', 'summer');
  if (device === 'phone') {
    await viewShots(device, 'seed=7&weather=14', 'clear');
    await viewShots(device, 'seed=7&weather=5', 'scattered');
    await viewShots(device, 'seed=7&weather=10', 'windy');
    await viewShots(device, 'seed=7&weather=8', 'storm');
  }
}

await browser.close();
server.close();
for (const e of errors) console.log('ERROR ' + e);
console.log(errors.length ? `${errors.length} page error(s)` : 'no page errors');
process.exit(errors.length ? 1 : 0);
