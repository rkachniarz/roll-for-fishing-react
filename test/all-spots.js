// @ts-check
// Every spot back on for one test (D228). The tests of the engine's mechanics
// go to the river and the rocky shore whatever the demo has switched off
// (`content/rules/demo.json`); the demo itself is tested in demo.test.js.

import { content } from '../src/generated/content.js';

/**
 * Runs `body` with no spot out of the demo, then puts the demo back.
 * @template T
 * @param {() => T} body
 * @returns {T}
 */
export function withAllSpots(body) {
  const demo = content.rules.demo;
  content.rules.demo = { ...demo, disabled: {} };
  /** @param {unknown} out */
  const restore = (out) => {
    content.rules.demo = demo;
    return out;
  };
  try {
    const out = body();
    // An async body: the demo comes back once it has run.
    if (out instanceof Promise) return /** @type {T} */ (out.finally(() => restore(undefined)));
    return /** @type {T} */ (restore(out));
  } catch (e) {
    content.rules.demo = demo;
    throw e;
  }
}
