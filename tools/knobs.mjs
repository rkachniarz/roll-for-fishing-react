// The list of knobs (D202): docs/knobs.md, generated. Every number the game can be
// tuned by, with its value, what it does and where it lives, grouped by area as
// docs/areas.md is (D184): every key of content/rules/*.json, described by its
// schema, and every constant in src/ whose doc comment carries `@knob`. A test
// fails if docs/knobs.md is behind, or a knob has no description (`npm run knobs`
// rewrites it).
//
// Trap: a constant is a knob only while its doc comment holds `@knob`, and only
//   one declared as `const NAME = …` straight under that comment. An object's
//   keys are listed one by one, each with its own doc comment if it has one.
//
// Usage: node tools/knobs.mjs [--check]

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { AREAS, filesOf, repoFiles } from './areas.mjs';

const read = (/** @type {string} */ f) => readFileSync(f, 'utf8');

/** Keys of a rules file that say what it is rather than tune it. */
const NOT_KNOBS = new Set(['$schema', 'id', 'placeholder']);

/** A value longer than this is summed up rather than written out. */
const LONGEST = 100;

/**
 * @typedef {{ name: string, value: string, about: string, keys?: Knob[] }} Knob
 * @typedef {{ file: string, note?: string, knobs: Knob[] }} KnobFile
 */

/** A JSON value on one line, `{ a: 1 }` and `[1, 2]` as the code writes them. */
function inline(/** @type {unknown} */ v) {
  if (Array.isArray(v)) return `[${v.map(inline).join(', ')}]`;
  if (v && typeof v === 'object' && !Object.keys(v).length) return '{}';
  if (v && typeof v === 'object') return `{ ${Object.entries(v).map(([k, x]) => `${/^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k)}: ${inline(x)}`).join(', ')} }`;
  return JSON.stringify(v);
}

/** A rules value written out, or summed up when long. */
function shown(/** @type {unknown} */ v) {
  const text = inline(v);
  if (text.length <= LONGEST) return `\`${text}\``;
  if (Array.isArray(v)) return `a list of ${v.length}`;
  const keys = Object.keys(/** @type {object} */ (v));
  const named = keys.join(', ');
  return named.length <= LONGEST ? `by ${named}` : `${keys.length} entries`;
}

/** The knobs of one rules file: each key with its schema's description. */
export function rulesKnobs(/** @type {string} */ file) {
  const rules = JSON.parse(read(file));
  const id = file.split('/').pop()?.replace(/\.json$/, '') ?? '';
  const schemaFile = `schemas/${id}.schema.json`;
  const schema = existsSync(schemaFile) ? JSON.parse(read(schemaFile)) : {};
  /** @type {Knob[]} */
  const knobs = Object.entries(rules)
    .filter(([k]) => !NOT_KNOBS.has(k))
    .map(([k, v]) => ({ name: k, value: shown(v), about: oneLine(schema.properties?.[k]?.description ?? '') }));
  return { file, note: `described in \`${schemaFile}\`${rules.placeholder === true ? '; placeholder numbers' : ''}`, knobs };
}

const oneLine = (/** @type {string} */ s) => s.replace(/\s+/g, ' ').trim();

/** A doc comment's text, its tags (`@knob`, `@type …`) left out. */
function commentText(/** @type {string} */ c) {
  return oneLine(
    c
      .replace(/^\/\*\*|\*\/$/g, '')
      .split('\n')
      .map((l) => l.replace(/^\s*\*?\s?/, ''))
      .filter((l) => !/^@(?!knob\b)/.test(l.trim()))
      .join(' ')
      .replace(/@knob\b/g, ''),
  );
}

/**
 * From `i`, the index of the first `stop` character outside brackets, strings
 * and comments (or the text's end).
 */
function scan(/** @type {string} */ src, /** @type {number} */ i, /** @type {string} */ stop) {
  let depth = 0;
  for (; i < src.length; i++) {
    const c = src[i];
    if (c === '/' && src[i + 1] === '/') i = src.indexOf('\n', i) === -1 ? src.length : src.indexOf('\n', i);
    else if (c === '/' && src[i + 1] === '*') i = src.indexOf('*/', i + 2) + 1;
    else if (c === '"' || c === "'" || c === '`') {
      for (i++; i < src.length && src[i] !== c; i++) if (src[i] === '\\') i++;
    } else if ('([{'.includes(c)) depth++;
    else if (')]}'.includes(c)) depth--;
    else if (depth === 0 && stop.includes(c)) return i;
  }
  return src.length;
}

/** Code on one line, its comments taken out. */
function code(/** @type {string} */ s) {
  return oneLine(s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, ''))
    .replace(/,\s*([\]}])/g, ' $1')
    .replace(/\[\s+/g, '[')
    .replace(/\s+\]/g, ']');
}

/** An object literal's keys, each with its value and its own doc comment; null if it isn't a plain one. */
function objectKeys(/** @type {string} */ body) {
  /** @type {Knob[]} */
  const keys = [];
  for (let i = 0; i < body.length; ) {
    const end = scan(body, i, ',');
    const piece = body.slice(i, end);
    i = end + 1;
    if (!piece.trim()) continue;
    const comments = [...piece.matchAll(/\/\*\*[\s\S]*?\*\/|\/\/.*$/gm)];
    const rest = piece.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '').trim();
    const m = rest.match(/^(['"]?)([\w-]+)\1\s*:\s*([\s\S]+)$/);
    if (!m) return null;
    const about = commentText(comments.map((c) => (c[0].startsWith('//') ? c[0].slice(2) : c[0])).join(' '));
    keys.push({ name: m[2], value: `\`${code(m[3])}\``, about });
  }
  return keys;
}

/** The knobs of one source file (its text read, or given): its constants whose doc comment holds `@knob`. */
export function codeKnobs(/** @type {string} */ file, src = read(file)) {
  /** @type {Knob[]} */
  const knobs = [];
  for (const m of src.matchAll(/(\/\*\*(?:(?!\*\/)[\s\S])*?\*\/)[ \t]*\r?\n[ \t]*(?:export )?const ([A-Z][A-Z0-9_]*)\s*=/g)) {
    if (!/@knob\b/.test(m[1])) continue;
    const start = /** @type {number} */ (m.index) + m[0].length;
    const rhs = src.slice(start, scan(src, start, ';\n')).trim();
    // `/** @type {…} */ ({ … })`: the cast and its brackets aren't the value.
    const bare = rhs.replace(/^\/\*\*[\s\S]*?\*\/\s*/, '').replace(/^\(([\s\S]*)\)$/, '$1').trim();
    const keys = bare.startsWith('{') && bare.endsWith('}') ? objectKeys(bare.slice(1, -1)) : null;
    knobs.push(keys ? { name: m[2], value: '', about: commentText(m[1]), keys } : { name: m[2], value: `\`${code(rhs)}\``, about: commentText(m[1]) });
  }
  return { file, knobs };
}

/** Every knob, by area: the rules files and the source files with knobs, each listed once, under its first area. */
export function knobsByArea() {
  const files = repoFiles();
  const seen = new Set();
  return AREAS.map((area) => {
    /** @type {KnobFile[]} */
    const own = [];
    for (const f of filesOf(area, files)) {
      if (seen.has(f)) continue;
      seen.add(f);
      if (/^content\/rules\/[^/]+\.json$/.test(f)) own.push(rulesKnobs(f));
      else if (/^src\/.+\.js$/.test(f) && !f.startsWith('src/generated/')) {
        const k = codeKnobs(f);
        if (k.knobs.length) own.push(k);
      }
    }
    return { area, files: own };
  }).filter((a) => a.files.length);
}

/** Knobs with nothing said about what they do, as `file: NAME` (an object's comment covers its keys). */
export function undescribed() {
  return knobsByArea().flatMap(({ files }) => files.flatMap((f) => f.knobs.filter((k) => !k.about).map((k) => `${f.file}: ${k.name}`)));
}

export function knobsMarkdown() {
  const areas = knobsByArea();
  const count = areas.reduce((n, a) => n + a.files.reduce((m, f) => m + f.knobs.reduce((k, x) => k + (x.keys?.length ?? 1), 0), 0), 0);
  const out = [
    '# The knobs',
    '',
    'Generated by `npm run knobs` (`tools/knobs.mjs`, D202); never edit by hand. Every number the game can be tuned by,',
    'with its value, what it does and where it lives, grouped by area as `docs/areas.md` is: every key of',
    "`content/rules/*.json`, described by its schema, and every constant in `src/` whose doc comment carries `@knob`.",
    `${count} knobs. A long value is summed up; the file has it in full.`,
    '',
    '**Not here:** why a number is what it is (beside it in the code or content, and `docs/sources.md`), the game values',
    'the `?dev` bench can change (`src/engine/values.js`), the content itself (fish, items, events: `content/`).',
    '',
  ];
  for (const { area, files } of areas) {
    out.push(`## ${area.name}`, '');
    for (const f of files) {
      out.push(`**\`${f.file}\`**${f.note ? ` (${f.note})` : ''}:`, '');
      for (const k of f.knobs) {
        out.push(`- \`${k.name}\`${k.value ? ` = ${k.value}` : ''}: ${k.about || '_(no description)_'}`);
        for (const x of k.keys ?? []) out.push(`  - \`${x.name}\` = ${x.value}${x.about ? `: ${x.about}` : ''}`);
      }
      out.push('');
    }
  }
  return out.join('\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const md = knobsMarkdown();
  if (process.argv.includes('--check')) {
    const same = existsSync('docs/knobs.md') && read('docs/knobs.md') === md;
    console.log(same ? 'docs/knobs.md is up to date.' : 'docs/knobs.md is behind: run npm run knobs.');
    process.exit(same ? 0 : 1);
  }
  writeFileSync('docs/knobs.md', md);
  const missing = undescribed();
  console.log(`Written: docs/knobs.md (${md.match(/^\d+ knobs/m)?.[0] ?? '?'}).`);
  if (missing.length) console.log(`No description yet:\n  ${missing.join('\n  ')}`);
}
