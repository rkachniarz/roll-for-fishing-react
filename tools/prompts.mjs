// How many prompts the owner has given Claude Code on this project, per
// session, kept in docs/prompts.json. Claude Code deletes old transcripts
// after a while (30 days by default), so each run adds what's on this
// machine now to what was recorded before, and never drops a session.
//
//   npm run prompts
//
// The creative project on claude.ai leaves no transcript here: it keeps its
// own tally per day in docs/prompts-creative.json and overwrites it in its
// PRs; this adds it to the total but never writes that file.
//
// Counts only what the owner typed: not slash commands, tool results,
// interruptions or the summaries that continue a session. Stores counts and
// dates only, never the prompts themselves.

import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const LOG = 'docs/prompts.json';
const CREATIVE = 'docs/prompts-creative.json';
/**
 * Claude Code's folders for this project, one per config folder: the work
 * account's ~/.claude, the personal one's ~/.claude-personal, and whatever
 * CLAUDE_CONFIG_DIR names. In each, the project's path with every : \ / as a dash.
 */
const slug = process.cwd().replace(/[:\\/]/g, '-');
const folders = [
  ...new Set(
    [process.env.CLAUDE_CONFIG_DIR, join(homedir(), '.claude'), join(homedir(), '.claude-personal')]
      .filter(Boolean)
      .map((dir) => join(/** @type {string} */ (dir), 'projects', slug)),
  ),
];

/**
 * @typedef {{ first: string, last: string, prompts: number }} Session
 * @type {{ sessions: Record<string, Session> }}
 */
const log = existsSync(LOG) ? JSON.parse(readFileSync(LOG, 'utf8')) : { sessions: {} };

/** @param {string} text */
const isPrompt = (text) =>
  text.trim() !== '' &&
  !/^<(command-|local-command|system-reminder|task-notification)/.test(text.trim()) &&
  !/^\[Request interrupted/.test(text) &&
  !/^This session is being continued/.test(text);

let read = 0;
for (const transcripts of folders.filter((dir) => existsSync(dir))) {
  for (const file of readdirSync(transcripts).filter((f) => f.endsWith('.jsonl'))) {
    const id = file.replace(/\.jsonl$/, '');
    /** @type {Session} */
    const session = { first: '', last: '', prompts: 0 };
    for (const line of readFileSync(join(transcripts, file), 'utf8').split('\n')) {
      if (!line) continue;
      let entry;
      try {
        entry = JSON.parse(line);
      } catch {
        continue;
      }
      if (entry.type !== 'user' || entry.isMeta || entry.isSidechain) continue;
      const content = entry.message?.content;
      if (Array.isArray(content) && content.some((p) => p.type === 'tool_result')) continue;
      const text = typeof content === 'string' ? content : Array.isArray(content) ? content.filter((p) => p.type === 'text').map((p) => p.text).join('') : '';
      if (!isPrompt(text)) continue;
      session.prompts++;
      const at = entry.timestamp ?? '';
      if (at && (!session.first || at < session.first)) session.first = at;
      if (at && at > session.last) session.last = at;
    }
    if (!session.prompts) continue;
    read++;
    // A session still going has grown since it was last recorded; one whose
    // transcript was cut short keeps the bigger count.
    const before = log.sessions[id];
    if (!before || session.prompts >= before.prompts) log.sessions[id] = session;
  }
}

log.sessions = Object.fromEntries(Object.entries(log.sessions).sort(([, a], [, b]) => a.first.localeCompare(b.first)));
writeFileSync(LOG, JSON.stringify(log, null, 2) + '\n');

const day = (/** @type {string} */ at) => at.slice(0, 10);
/** @param {Session[]} list @param {string} what */
const line = (list, what) => {
  const n = list.reduce((sum, s) => sum + s.prompts, 0);
  const firsts = list.map((s) => s.first).filter(Boolean).sort();
  const lasts = list.map((s) => s.last).filter(Boolean).sort();
  console.log(`${n} prompts in ${list.length} ${what}, ${day(firsts[0] ?? '')} to ${day(lasts.at(-1) ?? '')}.`);
  return n;
};

const code = Object.values(log.sessions);
const inCode = line(code, 'Claude Code sessions');
console.log(`(${read} transcripts on this machine; the rest are kept in ${LOG}.)`);
if (existsSync(CREATIVE)) {
  /** @type {{ asOf: string, buttons?: number, days: Record<string, { chat: number, threads: number }> }} */
  const creative = JSON.parse(readFileSync(CREATIVE, 'utf8'));
  const days = Object.values(creative.days);
  const chat = days.reduce((n, d) => n + d.chat, 0);
  const threads = days.reduce((n, d) => n + d.threads, 0);
  console.log(`${chat + threads} prompts on the creative side (${chat} chat, ${threads} threads), to ${creative.asOf}; ${creative.buttons ?? 0} button presses not counted.`);
  console.log(`${inCode + chat + threads} prompts in all.`);
}
