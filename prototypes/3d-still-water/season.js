// Summer at the still water, for the prototype only. A new game starts on a random day of the
// year, even odds of the season outside (startTime, src/engine/time.js), so the page moves the
// new game's clock to the same day of the summer at noon (a high sun), and rolls the summer's
// weather for it from the state's own `weather` stream (weatherAt, src/engine/weather.js), as
// newGame does for its first day. Nothing else of the state is touched: the inn's day, the moon
// and the jobs stay as newGame rolled them (none of them shows at the still water).
//
// `?weather=N` picks the summer's weather cell (content/weather/summer.json, 0 to 18) instead of
// the new game's start cell, to see wind and rain: 8 is a storm (wind 4, clouds 4, rain 4), 2
// windy (wind 3), 7 steady rain under black-ish cloud, 14 clear and calm.
// `?season=autumn` keeps the autumn the prototype first had.

import { diceFrom } from '../../src/engine/state.js';
import { clock, TIME } from '../../src/engine/time.js';
import { seasons, weatherAt } from '../../src/engine/weather.js';
import { content } from '../../src/generated/content.js';

const DAY = 24 * 60;
/** The hour the prototype's summer day is set to: noon, the sun high. */
const HOUR = 12;

/**
 * @param {any} state  A new game's state.
 * @param {string} season  The season wanted.
 * @param {number | null} cell  A weather cell of that season, or null for the new game's own.
 */
export function moveToSeason(state, season, cell = null) {
  const order = seasons().map((s) => s.id);
  const now = clock(state.time);
  const index = order.indexOf(season);
  if (index < 0) return state;
  const dayIndex = ((now.year - 1) * order.length + index) * TIME.seasonDays + (now.day - 1);
  const time = dayIndex * DAY + HOUR * 60;
  const cells = content.weather[season].weathers;
  const want = cell !== null && cells[cell] ? cell : cells[state.weather.cell] ? state.weather.cell : 0;
  if (now.season === season && want === state.weather.cell) return { ...state, time };
  const { dice, commit } = diceFrom(state);
  const weather = weatherAt(season, want, dice.weather);
  return { ...state, time, weather, streams: commit() };
}
