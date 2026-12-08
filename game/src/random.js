// Seeded random (xoshiro128**) for deterministic replays
export function createRandom(seed) {
  let s0 = seed >>> 0;
  let s1 = (seed * 0x9e3779b9) >>> 0;
  let s2 = (s1 * 0x9e3779b9) >>> 0;
  let s3 = (s2 * 0x9e3779b9) >>> 0;

  function next() {
    const t = s1 << 11;
    const r = (s0 + s3) >>> 0;
    s2 ^= s0;
    s3 ^= s1;
    s1 ^= s2;
    s0 ^= s3;
    s2 ^= t;
    s3 = (s3 << 11) | (s3 >>> 21);
    return r;
  }

  return {
    next,
    float: () => next() / 0x100000000,
    int: (min, max) => min + Math.floor(next() / 0x100000000 * (max - min + 1)),
    pick: (arr) => arr[Math.floor(next() / 0x100000000 * arr.length)],
    bool: (p = 0.5) => next() / 0x100000000 < p,
  };
}