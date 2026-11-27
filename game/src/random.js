// A small seeded generator (mulberry32): the same seed always deals the same run,
// which is what makes the ?shot= screenshots reproducible.
export function createSeededRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick one entry from a weighted table of [value, weight] pairs. */
export function pickWeighted(random, table) {
  let total = 0;
  for (const entry of table) total += entry[1];
  let roll = random() * total;
  for (const entry of table) {
    roll -= entry[1];
    if (roll <= 0) return entry[0];
  }
  return table[table.length - 1][0];
}
