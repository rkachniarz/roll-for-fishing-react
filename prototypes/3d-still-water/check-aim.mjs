// Plays the three rods' aiming as a newcomer would, in headless Chromium, on a phone (427 CSS px,
// devicePixelRatio 2.625, real touch through CDP) and a desktop (a mouse, and the keyboard):
// the first-time card, aiming, a cancelled cast, a cast that misses the sweet spot (an early
// swing, an overpull), the feedback on release, the wait, the splash with the bobber bracketed,
// the strike on the bobber, and a clean swing. Fails on any page error or a step that doesn't do
// what it should. Screenshots into ./shots/, named for the moment they show.
//
//   PROTO_PORT=8423 node prototypes/3d-still-water/check-aim.mjs   (from the repo root)
//   ONLY=phone  or  ONLY=drag-throw   to run part of it

import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const SHOTS = fileURLToPath(new URL('./shots/', import.meta.url));
const PORT = Number(process.env.PROTO_PORT ?? 8423);
const ONLY = process.env.ONLY ?? '';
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
const problems = [];
const notes = [];

/** A finger (CDP touch events, so the page sees pointerType touch) or the mouse. */
function pointerFor(page, cdp, touch) {
  if (!touch) {
    return {
      down: async (x, y) => {
        await page.mouse.move(x, y);
        await page.mouse.down();
      },
      move: (x, y, steps = 6) => page.mouse.move(x, y, { steps }),
      up: () => page.mouse.up(),
      tap: (x, y) => page.mouse.click(x, y),
    };
  }
  let at = { x: 0, y: 0 };
  const send = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  return {
    down: async (x, y) => {
      at = { x, y };
      await send('touchStart', [{ x, y, id: 1 }]);
    },
    move: async (x, y, steps = 6) => {
      for (let i = 1; i <= steps; i++) {
        const p = { x: at.x + ((x - at.x) * i) / steps, y: at.y + ((y - at.y) * i) / steps };
        await send('touchMove', [{ ...p, id: 1 }]);
      }
      at = { x, y };
    },
    up: () => send('touchEnd', []),
    tap: async (x, y) => {
      await send('touchStart', [{ x, y, id: 1 }]);
      await send('touchEnd', []);
    },
  };
}

for (const [device, opts] of Object.entries(DEVICES)) {
  if (DEVICES[ONLY] && ONLY !== device) continue;
  for (const rod of RODS) {
    if (ONLY && RODS.includes(ONLY) && ONLY !== rod) continue;
    const context = await browser.newContext(opts);
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    const tag = `${device} ${rod}`;
    const bad = (what) => problems.push(`${tag}: ${what}`);
    const shot = (name) => page.screenshot({ path: join(SHOTS, `${device}-${rod}-${name}.png`) });
    // The swing's needle slowed to 3 s a pass, so the checks can hit (or miss) the green on a slow
    // headless machine: what is measured is the grading, not a reflex.
    const SWING = 3000;
    await page.goto(`http://localhost:${PORT}/prototypes/3d-still-water/?rod=${rod}&wait=5000&seed=11&swing=${SWING}`);
    await page.waitForSelector('body[data-ready]', { timeout: 30000, state: 'attached' }).catch((e) => {
      console.log(tag, 'not ready:', errors.join(' // '));
      throw e;
    });
    await page.waitForTimeout(1300);
    const P = pointerFor(page, cdp, device === 'phone');
    const proto = (fn, arg) => page.evaluate(fn, arg);
    const phase = () => proto(() => window.proto.cast.phase);
    const aim = () => proto(() => window.proto.aim);
    const waitPhase = async (want, ms = 12000) => {
      const t0 = Date.now();
      while (Date.now() - t0 < ms) {
        const p = await phase();
        if (want.includes(p)) return p;
        await page.waitForTimeout(40);
      }
      return phase();
    };
    const water = (x, y) => proto(([x, y]) => window.proto.engineClient(x, y), [x, y]);
    /** Where to put a finger to aim at a water point: tap & release on touch aims above the thumb (AIM_LIFT). */
    const lift = device === 'phone' && rod === 'tap-release' ? 72 : 0;
    const press = async (x, y) => {
      const p = await water(x, y);
      return { x: p.x, y: p.y + lift };
    };
    /**
     * Lets the swing go when the needle, moving right, reaches `pos`: timed in the page, since the
     * round trip from here is too slow and uneven in headless Chromium to hit a band. The page's
     * own pointerup for the press in progress; the real finger lifts after (and is ignored).
     */
    const releaseSwingAt = (pos) =>
      proto(
        ([pos, ms]) =>
          new Promise((done) => {
            const s = window.proto.aim.swing;
            if (!s) return done(null);
            const k = s.rightward ? s.pos : 2 - s.pos;
            const wait = (((pos - k + 2) % 2) * ms) | 0;
            setTimeout(() => {
              const id = window.proto.aim.hold.id;
              document.getElementById('hud').dispatchEvent(new PointerEvent('pointerup', { pointerId: id, bubbles: true }));
              done(window.proto.aim.hold);
            }, wait);
          }),
        [pos, SWING],
      );
    const vp = opts.viewport;

    // The first time with a rod: its card shows.
    if ((await aim()).coach !== rod) bad('no first-time card');
    await shot('first-time');

    // A mouse hovers: the aim shows before any click.
    if (device === 'desktop' && rod !== 'drag-throw') {
      const at = await water(128, 160);
      await page.mouse.move(at.x, at.y, { steps: 4 });
      await page.waitForTimeout(200);
      await shot('hover');
    }

    // ---- A cancelled cast: aim, then take it back. ----
    {
      const at = await press(128, 160);
      if (rod === 'drag-throw') {
        const x0 = vp.width / 2;
        const y0 = vp.height * 0.4;
        await P.down(x0, y0);
        await P.move(x0 + 10, y0 + vp.height * 0.18);
        await page.waitForTimeout(150);
        await P.move(x0 + 3, y0 + 4);
      } else {
        await P.down(at.x, at.y);
        await page.waitForTimeout(200);
        // Off the water: up to the hill and the sky.
        await P.move(at.x, vp.height * 0.12);
      }
      await page.waitForTimeout(150);
      const a = await aim();
      if (!a.hold?.cancel) bad(`the aid doesn't show a cancel (${JSON.stringify(a.hold)})`);
      if (!/cancel/i.test(a.status)) bad(`the status doesn't say cancel: "${a.status}"`);
      await shot('cancel');
      await P.up();
      await page.waitForTimeout(250);
      if ((await phase()) !== 'idle') bad('a cancelled cast went out');
      await page.waitForTimeout(500);
    }

    // ---- Aiming, then a cast that misses the sweet spot (or the engine's own scatter). ----
    {
      const at = await press(120, 158);
      if (rod === 'click-scatter') {
        // Held: on the phone the aim lifts AIM_LIFT (72 CSS px) above the finger once held past
        // CLICK_LIFT_MS; a mouse aims under the pointer.
        await P.down(at.x, at.y);
        await page.waitForTimeout(450);
        const h = (await aim()).hold;
        const want = device === 'phone' ? 72 : 0;
        if (!h || h.lifted !== (device === 'phone')) bad(`a held press ${device === 'phone' ? "doesn't lift" : 'lifts'} the aim (${JSON.stringify(h)})`);
        else if (Math.abs(h.finger.y - h.aim.y - want) > 3 || Math.abs(h.finger.x - h.aim.x) > 3) bad(`the held aim isn't ${want} px above the finger (${JSON.stringify(h)})`);
        await shot('aiming');
        if (device === 'phone') await shot('held-lift');
        await P.up();
        await page.waitForTimeout(60);
        const la = (await aim()).lastAim;
        if (!la || la.lifted !== (device === 'phone')) bad(`the held cast wasn't aimed as shown (${JSON.stringify(la)})`);
      } else if (rod === 'tap-release') {
        await P.down(at.x, at.y);
        await page.waitForTimeout(500);
        await shot('aiming');
        // Too early: the needle a sixth of the way across.
        await releaseSwingAt(0.16);
        await P.up();
      } else {
        const x0 = vp.width / 2;
        const y0 = vp.height * 0.4;
        await P.down(x0, y0);
        await P.move(x0 - 30, y0 + vp.height * 0.21);
        await page.waitForTimeout(150);
        await shot('aiming');
        // Then too far: past the full pull.
        await P.move(x0 - 50, y0 + vp.height * 0.42);
        await page.waitForTimeout(150);
        const a = await aim();
        if (!/too far/i.test(a.status)) bad(`an overpull doesn't say so: "${a.status}"`);
        await shot('overpull');
        await P.up();
      }
      await page.waitForTimeout(120);
      await shot('release-feedback');
      const p = await waitPhase(['waiting', 'bite', 'fight', 'done'], 3000);
      if (p === 'idle') bad('the cast did not go out');
      const log = await proto(() => window.proto.log.slice(-4).join(' | '));
      if (rod === 'tap-release' && !/early|late/i.test(log)) bad(`an off-centre swing isn't called early or late: ${log}`);
      if (rod === 'drag-throw' && !/Overthrown/.test(log)) bad(`an overpull isn't called: ${log}`);
      if ((await aim()).coach) bad('the first-time card is still up after a cast');
      notes.push(`${tag}: miss → ${log}`);
    }

    // ---- The wait: a stray tap does nothing but show the bobber. Then the splash, the strike. ----
    {
      await page.waitForTimeout(900);
      // Away from the bobber: the other side of the water.
      const landing = await proto(() => window.proto.cast.landing);
      const away = await water(landing.x < 128 ? 196 : 60, landing.y < 156 ? 175 : 138);
      const before = await phase();
      await P.tap(away.x, away.y);
      const after = await phase();
      if (after !== before && !(before === 'waiting' && after === 'bite')) bad(`a stray tap changed the cast (${before} to ${after})`);
      await page.waitForTimeout(100);
      await shot('waiting');
      const s = (await aim()).status;
      if (!/bobber/i.test(s)) bad(`the wait doesn't say what to do: "${s}"`);
      const bit = await waitPhase(['bite', 'done', 'idle'], 12000);
      if (bit === 'bite') {
        await page.waitForTimeout(170);
        const st = (await aim()).status;
        if (!/(tap|click) the bobber/i.test(st)) bad(`the splash doesn't say tap the bobber: "${st}"`);
        await shot('bite');
        const b = await proto(() => window.proto.bobberClient());
        await P.tap(b.x, b.y);
        for (let k = 0; k < 40 && (await phase()) === 'fight'; k++) {
          const ready = await proto(() => performance.now() >= window.proto.cast.fightAt + 120);
          if (ready) {
            const bb = await proto(() => window.proto.bobberClient());
            if (bb) await P.tap(bb.x, bb.y);
          }
          await page.waitForTimeout(60);
        }
        await page.waitForTimeout(250);
        await shot('outcome');
      } else bad(`no splash came (${bit})`);
      await waitPhase(['idle'], 8000);
    }

    // ---- A good cast: a clean swing; a full pull; another tap. ----
    {
      await page.waitForTimeout(300);
      const at = await press(140, 150);
      if (rod === 'tap-release') {
        await P.down(at.x, at.y);
        await page.waitForTimeout(300);
        await releaseSwingAt(0.5);
        await P.up();
        await page.waitForTimeout(150);
        await shot('clean');
        const log = await proto(() => window.proto.log.slice(-3).join(' | '));
        if (!/Clean cast/.test(log)) bad(`a swing let go in the middle isn't clean: ${log}`);
      } else if (rod === 'drag-throw') {
        const x0 = vp.width / 2;
        const y0 = vp.height * 0.35;
        await P.down(x0, y0);
        await P.move(x0 + 20, y0 + vp.height * 0.29);
        await P.up();
        await page.waitForTimeout(150);
        await shot('clean');
      } else {
        // A quick tap lands where it touched: no lift, the aim under the finger.
        await P.tap(at.x, at.y);
        await page.waitForTimeout(60);
        const la = (await aim()).lastAim;
        if (!la || la.lifted || Math.abs(la.x - at.x) > 3 || Math.abs(la.y - at.y) > 3) bad(`a quick tap wasn't aimed under the finger (${JSON.stringify(la)} vs ${JSON.stringify(at)})`);
        else notes.push(`${tag}: a quick tap aimed at ${Math.round(la.x)},${Math.round(la.y)} for a tap at ${Math.round(at.x)},${Math.round(at.y)}`);
        await shot('tap');
      }
      if ((await waitPhase(['waiting', 'bite', 'done'], 3000)) === 'idle') bad('the second cast did not go out');
      // Escape (desktop) gives the line up.
      if (device === 'desktop') {
        await page.keyboard.press('Escape');
        await waitPhase(['idle'], 4000);
        // The keyboard: Space casts (click & scatter) or swings while held (tap & release).
        if (rod === 'tap-release') {
          await page.waitForTimeout(1200);
          await page.keyboard.down('Space');
          await page.waitForTimeout(300);
          if ((await aim()).hold?.kind !== 'swing') bad('Space held does not swing');
          await shot('keyboard-swing');
          await page.keyboard.up('Space');
          if ((await waitPhase(['waiting', 'bite', 'done'], 3000)) === 'idle') bad('Space let go did not cast');
        }
      }
    }

    if (errors.length) for (const e of errors) bad(`page error: ${e}`);
    await context.close();
  }
}

await browser.close();
server.close();
for (const n of notes) console.log(n);
if (problems.length) {
  console.log('\nPROBLEMS');
  for (const p of problems) console.log('  ' + p);
} else console.log('\nall aiming checks passed');
process.exit(problems.length ? 1 : 0);
