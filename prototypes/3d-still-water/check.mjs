// Plays the 3D still water prototype in headless Chromium: every rod's view on a phone (427 CSS px,
// devicePixelRatio 2.625) and a desktop, a cast each, struck on the bobber, until a fish is
// caught or gets away; collects page errors and takes screenshots into ./shots/.
//
//   node prototypes/3d-still-water/check.mjs        (from the repo root; serves it on :8421)
//   PROTO_PORT=8422 node prototypes/3d-still-water/check.mjs

import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const SHOTS = fileURLToPath(new URL('./shots/', import.meta.url));
const PORT = Number(process.env.PROTO_PORT ?? 8421);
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
const RODS = ['click-scatter', 'tap-release', 'drag-throw'];
const results = [];
let failures = 0;

for (const [device, opts] of Object.entries(DEVICES)) {
  for (const rod of RODS) {
    const context = await browser.newContext(opts);
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    const shot = (name) => page.screenshot({ path: join(SHOTS, `${device}-${rod}-${name}.png`) });
    await page.goto(`http://localhost:${PORT}/prototypes/3d-still-water/?rod=${rod}&wait=2600&seed=7${device === 'phone' ? '&channel' : ''}`);
    await page.waitForSelector('body[data-ready]', { timeout: 30000, state: 'attached' }).catch(() => { console.log(device, rod, 'not ready:', errors.join(' // ')); throw new Error('not ready'); });
    await page.waitForTimeout(1200);
    await shot('idle');
    if (process.env.PEEK) {
      results.push({ device, rod, casts: 0, result: 'peek', errors, lastLog: [] });
      await context.close();
      continue;
    }
    const outcome = { device, rod, casts: 0, result: null, strayTapIgnored: null, bobber: null, errors };
    const phase = () => page.evaluate(() => window.proto.cast.phase);
    const waitPhase = async (want, ms = 12000) => {
      const t0 = Date.now();
      while (Date.now() - t0 < ms) {
        const p = await phase();
        if (want.includes(p)) return p;
        await page.waitForTimeout(40);
      }
      return phase();
    };
    for (let i = 0; i < 6 && !outcome.result; i++) {
      outcome.casts++;
      // The cast, each rod its own way.
      const aim = await page.evaluate(([x, y]) => window.proto.engineClient(x, y), [120 + i * 9, 150 + (i % 3) * 8]);
      if (rod === 'click-scatter') {
        await page.mouse.click(aim.x, aim.y);
      } else if (rod === 'tap-release') {
        await page.mouse.move(aim.x, aim.y);
        await page.mouse.down();
        await page.waitForTimeout(560);
        if (i === 0) await shot('swing');
        await page.waitForTimeout(140);
        await page.mouse.up();
      } else {
        const vp = opts.viewport;
        const x0 = vp.width / 2;
        const y0 = vp.height * 0.55;
        await page.mouse.move(x0, y0);
        await page.mouse.down();
        await page.mouse.move(x0 - 15 + i * 6, y0 + vp.height * (0.12 + 0.03 * i), { steps: 6 });
        if (i === 0) await shot('pull');
        await page.mouse.up();
      }
      const p = await waitPhase(['waiting', 'bite', 'done', 'fight'], 3000);
      if (p === 'idle') {
        outcome.note = 'the cast did not go out';
        break;
      }
      // A tap away from the bobber while the line is out does nothing (D270).
      if (i === 0) {
        await page.waitForTimeout(400);
        const away = await page.evaluate(() => window.proto.engineClient(60, 135));
        const before = await phase();
        if (away) await page.mouse.click(away.x, away.y);
        outcome.strayTapIgnored = before === (await phase());
        await page.waitForTimeout(900);
        // The phone runs with WoW's "Fishing" channel bar (?channel): shown, part drained, while waiting.
        if (device === 'phone') outcome.channelWaiting = await page.evaluate(() => window.proto.aim.channel);
        await shot(device === 'phone' ? 'waiting-channel' : 'waiting');
      }
      const bit = await waitPhase(['bite', 'done', 'idle'], 12000);
      if (bit === 'bite') {
        await page.waitForTimeout(120);
        if (i === 0) {
          await shot('bite');
          if (device === 'phone') outcome.channelBite = await page.evaluate(() => window.proto.aim.channel);
        }
        const b = await page.evaluate(() => window.proto.bobberClient());
        outcome.bobber = b && { w: Math.round(b.w), h: Math.round(b.h), hit: Math.round(b.hit), row: await page.evaluate(() => window.proto.cast.landing?.y) };
        await page.mouse.click(b.x, b.y);
        // A fish's manoeuvre: strike again when it comes.
        for (let k = 0; k < 40 && (await phase()) === 'fight'; k++) {
          const fightAt = await page.evaluate(() => window.proto.cast.fightAt);
          const now = await page.evaluate(() => performance.now());
          if (now >= fightAt + 120) {
            const bb = await page.evaluate(() => window.proto.bobberClient());
            await page.mouse.click(bb.x, bb.y);
          }
          await page.waitForTimeout(60);
        }
        await page.waitForTimeout(250);
        const log = await page.evaluate(() => window.proto.log.slice(-4).join(' | '));
        if (/Caught|got away/.test(log)) {
          outcome.result = log;
          await shot('outcome');
        }
      }
      await waitPhase(['idle'], 8000);
    }
    outcome.lastLog = await page.evaluate(() => window.proto.log.slice(-6));
    outcome.fish = await page.evaluate(() => window.proto.fishShown());
    outcome.scale = await page.evaluate(() => window.proto.pixelScale());
    if (device === 'phone' && outcome.channelWaiting !== undefined && !(outcome.channelWaiting > 0 && outcome.channelWaiting < 1)) outcome.note = `the channel bar is not draining while waiting (${outcome.channelWaiting})`;
    if (device === 'phone' && outcome.channelBite !== undefined && outcome.channelBite >= 0) outcome.note = 'the channel bar still shows on the bite';
    if (errors.length || !outcome.result || /channel/.test(outcome.note ?? '')) failures++;
    results.push(outcome);
    await context.close();
  }
}

await browser.close();
server.close();
for (const r of results) {
  console.log(`${r.device} ${r.rod}: ${r.result ? 'OK' : 'NO FISH OUTCOME'} after ${r.casts} cast(s); bobber ${r.bobber ? `${r.bobber.w}x${r.bobber.h} CSS px at row ${r.bobber.row}, hit square ${r.bobber.hit}` : '-'}; stray tap ignored: ${r.strayTapIgnored}; ${r.channelWaiting !== undefined ? `channel bar ${r.channelWaiting.toFixed(2)} waiting, ${r.channelBite ?? '-'} on the bite; ` : ''}fish shown ${r.fish}; scale ${r.scale}${r.note ? '; ' + r.note : ''}`);
  if (r.result) console.log('   ' + r.result);
  else console.log('   ' + r.lastLog.join(' | '));
  for (const e of r.errors) console.log('   ERROR ' + e);
}
process.exit(failures ? 1 : 0);
