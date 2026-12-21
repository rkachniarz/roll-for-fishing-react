// @ts-check
// The colour sheet (color-sheet.html, D282): every colour the art uses, palette by palette, on a page of
// its own. It was the art sheet's last section until the art sheet had to load faster; a list of swatches
// needs nothing of the art sheet's scenes. Nothing here is part of the game.
//
// A new colour gets a name in its palette before it is used (docs/art.md, "Style rules"); a new palette
// gets a line below.

import { POND, POND_SUMMER, POND_WINTER } from './scene/pond.js';
import { REEDY, REEDY_AUTUMN, REEDY_SPRING, REEDY_WINTER } from './scene/reedy.js';
import { SKY_DAY, SKY_LAYER, SKY_LOW } from './scene/sky-layer.js';
import { SWAMP, SWAMP_AUTUMN, SWAMP_SUMMER, SWAMP_WINTER } from './scene/swamp-pixels.js';
import { SWAMP_UNDER } from './scene/swamp-under.js';
import { POND_UNDER } from './scene/pond-under.js';
import { REEDY_UNDER } from './scene/reedy-under.js';
import { RIVER, RIVER_SEASONS } from './scene/river-pixels.js';
import { RIVER_UNDER } from './scene/river-under.js';
import { PALETTE, bobberKeys } from './scene/sprites.js';
import { KEYS as ICON_KEYS, OWN_KEYS } from './scene/icons.js';
import { CLOTHES, EYES, HAIR, SKIN } from './engine/looks.js';
import { content } from './generated/content.js';

/** @param {string} tag @param {Record<string, string>} [attrs] @param {(Node | string)[]} [children] */
function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  node.append(...children);
  return node;
}

/** @param {string} title @param {Record<string, string>} colours */
function palette(title, colours) {
  const list = el('div', { class: 'swatches' });
  for (const [name, hex] of Object.entries(colours)) {
    list.append(el('div', { class: 'swatch' }, [el('span', { class: 'chip', style: `background:${hex}` }), el('code', {}, [name]), ` ${hex}`]));
  }
  return el('section', { class: 'palette' }, [el('h3', {}, [title]), list]);
}

const sky = content.rules.sky.seasons;

/** @type {[string, [string, Record<string, string>][]][]} Palettes by what they paint. */
const GROUPS = [
  ['The scene', [
    ['Scene (PALETTE in src/scene/sprites.js)', PALETTE],
    ['Scene sprite keys', bobberKeys(null)],
  ]],
  ['The painted spots', [
    ['Still water, the pond (POND in src/scene/pond.js)', POND],
    ['Still water in summer (POND_SUMMER in src/scene/pond.js)', POND_SUMMER],
    ['Still water in winter (POND_WINTER in src/scene/pond.js)', POND_WINTER],
    ['Under the still water (POND_UNDER in src/scene/pond-under.js)', POND_UNDER],
    ['The reedy shore in spring (REEDY_SPRING in src/scene/reedy.js)', REEDY_SPRING],
    ['The reedy shore in summer (REEDY in src/scene/reedy.js)', REEDY],
    ['The reedy shore in autumn (REEDY_AUTUMN in src/scene/reedy.js)', REEDY_AUTUMN],
    ['The reedy shore in winter (REEDY_WINTER in src/scene/reedy.js)', REEDY_WINTER],
    ['Under the reedy shore (REEDY_UNDER in src/scene/reedy-under.js)', REEDY_UNDER],
    ['The river mouth in summer (RIVER in src/scene/river-pixels.js)', RIVER],
    ['The river mouth in autumn', RIVER_SEASONS.autumn.palette],
    ['The river mouth in winter', RIVER_SEASONS.winter.palette],
    ['Under the river mouth (RIVER_UNDER in src/scene/river-under.js)', RIVER_UNDER],
    ['The swamp in spring (SWAMP in src/scene/swamp-pixels.js)', SWAMP],
    ['The swamp in summer (SWAMP_SUMMER)', SWAMP_SUMMER],
    ['The swamp in autumn (SWAMP_AUTUMN)', SWAMP_AUTUMN],
    ['The swamp in winter (SWAMP_WINTER)', SWAMP_WINTER],
    ['Under the swamp (SWAMP_UNDER in src/scene/swamp-under.js)', SWAMP_UNDER],
  ]],
  ['The sky', [
    ['The sky by day, spring (SKY_DAY in src/scene/sky-layer.js)', SKY_DAY.spring],
    ['The sky by day, summer', SKY_DAY.summer],
    ['The sky by day, autumn', SKY_DAY.autumn],
    ['The sky by day, winter', SKY_DAY.winter],
    ['The sky, golden (SKY_LOW)', SKY_LOW.golden],
    ['The sky, twilight', SKY_LOW.twilight],
    ['The sky, night', SKY_LOW.night],
    ['The sun, the moon, the stars, the glitter (SKY_LAYER)', SKY_LAYER],
    ['Clouds, spring (content/rules/sky.json, D170)', sky.spring.palette],
    ['Clouds, summer', sky.summer.palette],
    ['Clouds, autumn', sky.autumn.palette],
    ['Clouds, winter', sky.winter.palette],
  ]],
  ['People', [
    ['Skin (SKIN in src/engine/looks.js, D188)', SKIN],
    ['Hair (HAIR)', HAIR],
    ['Eyes (EYES)', EYES],
    ['Clothes and hats (CLOTHES)', CLOTHES],
  ]],
  ['Icons', [
    ['Icon keys (KEYS in src/scene/icons.js)', ICON_KEYS],
    ...Object.entries(OWN_KEYS).map(([name, keys]) => /** @type {[string, Record<string, string>]} */ ([`The ${name} icon's own colours (OWN_KEYS)`, keys])),
  ]],
];

const sheet = /** @type {HTMLElement} */ (document.getElementById('sheet'));
for (const [group, palettes] of GROUPS) sheet.append(el('h2', {}, [group]), ...palettes.map(([title, colours]) => palette(title, colours)));
document.body.dataset.ready = 'true';
