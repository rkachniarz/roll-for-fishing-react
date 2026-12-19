// Quests checked (8.31, D235, D238): every flag, counter and timer the content
// names, who sets it and who reads it. Run by `npm run content` after the
// events, chatter, spots, hotspots and vendors are parsed (tools/content.mjs).
//
//   - read but never set: an error, since a typo reads as never set and a
//     `no-flag` or `no-timer` is then always met;
//   - set but never read: a warning, unless the event that sets it says
//     `kept: <name>` in its front matter, a hook for a quest still to come;
//   - and docs/quests.md, each chain of events linked through the names they
//     share, as a map and a table.
//
// Retired events (D44) never start, so they count for neither side.
//
// Trap: A word that sets or reads a name (docs/events.md, tools/event-text.mjs) must be walked here too, or its
//   names read as never set or never read. The code's own reads and writes are ENGINE_WRITES and ENGINE_READS.

/**
 * Counters and timers the engine writes itself, which events may read: the
 * Guild's man (`GUILD`, src/engine/events.js, D208), the Conservationist's
 * count (`CONSERVED`, src/engine/barter.js), and the trades counted per vendor
 * (`trades-<vendor>`, R18.4). Kept here, not imported, since those modules read
 * the content this tool generates; test/events.test.js checks they agree.
 */
export const ENGINE_WRITES = { names: ['guild-wait', 'guild-call', 'guild-trips', 'endangered-released'], prefixes: ['trades-'] };

/**
 * Timers and counters the engine reads itself, which events may set: the
 * Guild's man's wait, call and trips (`GUILD`, src/engine/events.js, D208).
 * test/events.test.js checks they agree.
 */
export const ENGINE_READS = { names: ['guild-wait', 'guild-call', 'guild-trips'], prefixes: [] };

/**
 * @typedef {'flag' | 'counter' | 'timer'} Kind
 * @typedef {{ by: string, event?: string, kind: Kind, how: string, picked?: boolean }} Use
 *   Who sets or reads a name: `by` an event's id or another reader's label, `how` the word.
 * @typedef {{ name: string, kinds: Set<Kind>, set: Use[], read: Use[], cleared: Use[], kept: string[] }} Name
 */

/**
 * Every name the content sets, reads or clears.
 * @param {Record<string, Record<string, any>>} all  The parsed content, after tools/content.mjs's checks.
 * @returns {Map<string, Name>}
 */
export function questNames(all) {
  /** @type {Map<string, Name>} */
  const names = new Map();
  const get = (/** @type {string} */ name) => {
    let n = names.get(name);
    if (!n) names.set(name, (n = { name, kinds: new Set(), set: [], read: [], cleared: [], kept: [] }));
    return n;
  };
  /** @param {'set' | 'read' | 'cleared'} side @param {string} name @param {Use} use */
  const add = (side, name, use) => {
    const n = get(name);
    n.kinds.add(use.kind);
    n[side].push(use);
  };

  /** A requirement that reads a name. @param {string} by @param {string | undefined} event @param {any} need */
  const need = (by, event, need) => {
    if (need.kind === 'flag' || need.kind === 'no-flag') add('read', need.name, { by, event, kind: 'flag', how: need.kind });
    if (need.kind === 'timer' || need.kind === 'timer-done' || need.kind === 'no-timer') add('read', need.name, { by, event, kind: 'timer', how: need.kind });
    if (need.kind === 'count') {
      add('read', need.name, { by, event, kind: 'counter', how: 'count' });
      if (need.than) add('read', need.than, { by, event, kind: 'counter', how: 'count' });
    }
  };
  /** Text: its conditions' needs, and `{#counter}` shown in it. @param {string} by @param {string} event @param {any[]} parts */
  const text = (by, event, parts) => {
    for (const part of parts ?? []) {
      if (typeof part !== 'string') for (const n of part.needs) need(by, event, n);
      const strings = typeof part === 'string' ? [part] : [part.text, part.otherwise ?? ''];
      for (const s of strings) for (const m of s.matchAll(/\{#([a-z0-9-]+)\}/g)) add('read', m[1], { by, event, kind: 'counter', how: '{#}' });
    }
  };

  for (const ev of Object.values(all.events)) {
    if (ev.retired) continue;
    const by = ev.id;
    for (const n of ev.needs) need(by, by, n);
    text(by, by, ev.title);
    for (const name of ev.kept ?? []) get(name).kept.push(by);
    for (const slide of Object.values(/** @type {Record<string, any>} */ (ev.slides))) {
      text(by, by, slide.text);
      for (const choice of slide.choices) {
        text(by, by, choice.text);
        for (const n of choice.needs) need(by, by, n);
        for (const e of choice.effects) {
          if (e.kind === 'flag' && e.set) add('set', e.name, { by, event: by, kind: 'flag', how: 'set' });
          if (e.kind === 'flag' && !e.set) get(e.name).cleared.push({ by, event: by, kind: 'flag', how: 'clear' });
          if (e.kind === 'count') add('set', e.name, { by, event: by, kind: 'counter', how: 'add' });
          if (e.kind === 'timer') add('set', e.name, { by, event: by, kind: 'timer', how: 'timer' });
          if (e.kind === 'pick') {
            add('set', e.name, { by, event: by, kind: 'counter', how: 'pick' });
            // Each one picked is a flag for any event to read (13.22), so none is missed while unread.
            for (let k = 1; k <= e.of; k++) add('set', `${e.name}-${k}`, { by, event: by, kind: 'flag', how: 'pick', picked: true });
          }
          if (e.tally) {
            add('set', e.tally.name, { by, event: by, kind: 'counter', how: 'tally' });
            if (typeof e.tally.to === 'string') add('read', e.tally.to, { by, event: by, kind: 'counter', how: 'tally' });
          }
        }
      }
    }
  }

  // Readers that aren't events: chatter lines, spots that come and go, hotspots, vendors' offers.
  for (const chatter of Object.values(all.chatter ?? {})) {
    if (chatter.retired) continue;
    for (const line of chatter.lines) if (!line.retired) for (const n of line.needs ?? []) need(`chatter ${chatter.id}`, undefined, n);
  }
  for (const loc of Object.values(all.locations)) {
    for (const h of loc.hotspots ?? []) for (const n of h.needs ?? []) need(`hotspot ${loc.id}/${h.id}`, undefined, n);
    for (const spot of loc.spots ?? []) {
      for (const n of spot.needs ?? []) need(`spot ${loc.id}/${spot.id}`, undefined, n);
      for (const h of spot.hotspots ?? []) for (const n of h.needs ?? []) need(`hotspot ${loc.id}/${spot.id}/${h.id}`, undefined, n);
    }
  }
  for (const vendor of Object.values(all.vendors ?? {})) {
    for (const offer of vendor.offers ?? []) for (const n of offer.needs ?? []) need(`vendor ${vendor.id}`, undefined, n);
  }
  return names;
}

const inList = (/** @type {{ names: string[], prefixes: string[] }} */ list, /** @type {string} */ name) =>
  list.names.includes(name) || list.prefixes.some((p) => name.startsWith(p));

/**
 * Read but never set is an error; set but never read a warning, unless kept.
 * @param {Map<string, Name>} names
 * @param {string[]} errors
 * @param {string[]} warnings
 */
export function checkQuests(names, errors, warnings) {
  for (const n of names.values()) {
    const engineSets = inList(ENGINE_WRITES, n.name);
    const engineReads = inList(ENGINE_READS, n.name);
    if (n.read.length && !engineSets) {
      // Flags and counters share the state's flags, timers have their own (state.timers): a read is met only by a
      // set in its own store.
      for (const r of n.read) {
        if (n.set.some((s) => store(s) === store(r))) continue;
        errors.push(n.set.length
          ? `${where(r)}: the ${r.kind} "${n.name}" is only ever set as a ${n.set[0].kind}, so this read never sees it`
          : `${where(r)}: nothing sets the ${r.kind} "${n.name}"`);
      }
    }
    const unread = !n.read.length && !engineReads;
    const bySetter = [...new Set(n.set.filter((s) => !s.picked).map((s) => s.by))];
    if (unread && bySetter.length && !n.kept.length) {
      warnings.push(`${bySetter.map((by) => `content/events/${by}.md`).join(', ')}: nothing reads the ${n.set[0].kind} "${n.name}" (say "kept: ${n.name}" if it waits for a quest to come)`);
    }
    for (const by of n.kept) {
      const at = `content/events/${by}.md`;
      if (!n.set.some((s) => s.event === by)) errors.push(`${at}: "kept: ${n.name}", but this event doesn't set it`);
      else if (!unread) warnings.push(`${at}: "kept: ${n.name}" is read now (${readers(n).join(', ')}); the mark can go`);
    }
  }
}

/** Which part of the state a name lives in: timers apart, flags and counters together. @param {Use} u */
const store = (u) => (u.kind === 'timer' ? 'timers' : 'flags');
/** @param {Use} u */
const where = (u) => (u.event ? `content/events/${u.event}.md` : u.by);
/** @param {Name} n */
const readers = (n) => [...new Set(n.read.map((r) => r.by))];

/**
 * docs/quests.md: the events linked through the names they share, chain by chain.
 * @param {Map<string, Name>} names
 * @param {Record<string, Record<string, any>>} all
 * @returns {string}
 */
export function questsMarkdown(names, all) {
  // The flags a pick sets (junk-tale-1…) are left out until something reads one; the pick's counter stands for them.
  const shown = [...names.values()].filter((n) => !(n.set.length && n.set.every((s) => s.picked) && !n.read.length));
  // Chains: who sets or reads a name, joined through the names (union-find over the users' labels).
  /** @type {Map<string, string>} */
  const parent = new Map();
  const find = (/** @type {string} */ x) => {
    while (parent.get(x) !== x) x = /** @type {string} */ (parent.get(x));
    return x;
  };
  const join = (/** @type {string} */ a, /** @type {string} */ b) => {
    for (const x of [a, b]) if (!parent.has(x)) parent.set(x, x);
    parent.set(find(a), find(b));
  };
  const users = (/** @type {Name} */ n) => {
    // The engine isn't one: through it, the Guild and the trades would be one chain with everything they touch.
    return [...new Set([...n.set, ...n.read, ...n.cleared].map((u) => u.by))];
  };
  for (const n of shown) for (const u of users(n)) join(`name:${n.name}`, u);
  /** @type {Map<string, Name[]>} */
  const chains = new Map();
  for (const n of shown) {
    const root = find(`name:${n.name}`);
    chains.set(root, [...(chains.get(root) ?? []), n]);
  }

  const title = (/** @type {string} */ id) =>
    (all.events[id]?.title ?? []).map((/** @type {any} */ p) => (typeof p === 'string' ? p : p.text)).join('').trim() || id;
  const label = (/** @type {Name[]} */ chain) => {
    const events = [...new Set(chain.flatMap((n) => [...n.set, ...n.read, ...n.cleared].map((u) => u.event).filter(Boolean)))].sort();
    const inChain = new Set(chain.map((n) => n.name));
    // A chain is named after where it starts: an event that reads none of its names but to guard against them
    // (`no-flag`, `no-timer`), as a quest's first step does against coming twice.
    const guard = (/** @type {Use} */ r) => r.how === 'no-flag' || r.how === 'no-timer';
    const start = events.find((e) => !chain.some((n) => inChain.has(n.name) && n.read.some((r) => r.event === e && !guard(r)))) ?? events[0];
    return { start, events };
  };
  const sorted = [...chains.values()].map((chain) => ({ chain, ...label(chain) })).sort((a, b) => String(a.start ?? '').localeCompare(String(b.start ?? '')));

  const node = (/** @type {string} */ by) => 'u_' + by.replace(/[^a-z0-9]/gi, '_');
  const flag = (/** @type {string} */ name) => 'n_' + name.replace(/[^a-z0-9]/gi, '_');
  const cell = (/** @type {Use[]} */ uses) =>
    [...new Set(uses.map((u) => (u.event ? `[${u.event}](../content/events/${u.event}.md)` : u.by) + ` (${u.how})`))].join(', ') || '';

  const out = [
    '# Quests: who sets and reads each flag, counter and timer',
    '',
    'Generated by `npm run content` (8.31, D238) from `content/`; edit the events, not this file. Each chain is the',
    'events (and chatter, spots, hotspots and vendors) linked through the flags, counters and timers they share: an arrow',
    'into a name sets it (`set:`, `add:`, `timer:`, `pick:`, a `tally`), an arrow out of it reads it (`needs:`, conditional',
    'text, `{#name}`), a dotted one clears it. `npm run content` warns of a name set and never read, unless the event',
    'says `kept:` (a hook for a quest to come, marked *kept* here), and refuses one read and never set. Retired events',
    'are left out. A kind marked *the player\'s* is kept in the player record beside the save slots, shared by every',
    'character (D262, `content/rules/player.json`). The words are in [events.md](events.md).',
    '',
    '**Not here:** anything written by hand; this file is rebuilt from `content/`. How to write a quest\'s words is',
    '[events.md](events.md); the quests still to write, [DEV_PLAN.md](../DEV_PLAN.md) and [ideas.md](ideas.md).',
    '',
  ];
  // The player's (D262, content/rules/player.json): kept in the player record beside the slots, shared by them all.
  const players = new Set(all.rules?.player?.flags ?? []);
  const kinds = (/** @type {Name} */ n) => [...n.kinds].sort().join(', ') + (players.has(n.name) ? ", the player's" : '');
  for (const { chain, start } of sorted) {
    out.push(`## ${start ? `${title(start)} (\`${start}\`)` : chain[0].name}`, '');
    out.push('```mermaid', 'flowchart LR');
    /** @type {Set<string>} */
    const declared = new Set();
    const declare = (/** @type {string} */ by) => {
      if (declared.has(by)) return;
      declared.add(by);
      out.push(all.events[by] ? `  ${node(by)}(["${by}"])` : `  ${node(by)}[/"${by}"/]`);
    };
    for (const n of chain) {
      out.push(`  ${flag(n.name)}["${n.name}${n.kept.length ? ' (kept)' : ''}"]`);
      for (const by of new Set(n.set.map((s) => s.by))) (declare(by), out.push(`  ${node(by)} --> ${flag(n.name)}`));
      if (inList(ENGINE_WRITES, n.name)) (declare('the engine'), out.push(`  ${node('the engine')} --> ${flag(n.name)}`));
      for (const by of new Set(n.read.map((r) => r.by))) (declare(by), out.push(`  ${flag(n.name)} --> ${node(by)}`));
      if (inList(ENGINE_READS, n.name)) (declare('the engine'), out.push(`  ${flag(n.name)} --> ${node('the engine')}`));
      for (const by of new Set(n.cleared.map((c) => c.by))) (declare(by), out.push(`  ${node(by)} -.-> ${flag(n.name)}`));
    }
    out.push('```', '');
    out.push('| Name | Kind | Set by | Read by | Cleared by |', '|---|---|---|---|---|');
    for (const n of [...chain].sort((a, b) => a.name.localeCompare(b.name))) {
      const engine = (/** @type {{ names: string[], prefixes: string[] }} */ list) => (inList(list, n.name) ? ['the engine'] : []);
      const setBy = [cell(n.set), ...engine(ENGINE_WRITES)].filter(Boolean).join(', ');
      const readBy = [cell(n.read), ...engine(ENGINE_READS)].filter(Boolean).join(', ') || (n.kept.length ? '*kept*' : '**nothing**');
      out.push(`| \`${n.name}\` | ${kinds(n)} | ${setBy} | ${readBy} | ${cell(n.cleared)} |`);
    }
    out.push('');
  }
  return out.join('\n');
}
